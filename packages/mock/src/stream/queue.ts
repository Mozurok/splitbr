import { EventEmitter } from "node:events";
import { gerarTimestampSplit } from "@splitbr/client";
import type { Arranjo } from "../domain/matrices.js";

const VALIDADE = 120_000;
const RETENCAO = 72 * 60 * 60 * 1000;

export interface EventoTributo {
  nsuId: number;
  dtHrDisp: string;
  [campo: string]: unknown;
}

export interface Escopo {
  arranjo: Arranjo;
  cnpjRaizPspRecDir: string;
  retroativo: boolean;
}

interface Pagina {
  eventos: EventoTributo[];
  proximoToken: string;
  streamId: string;
}

interface Estado extends Escopo {
  streamId: string;
  pos: bigint;
  teto?: bigint;
  expira: number;
  encerrado: boolean;
  emVoo: boolean;
  cancelar?: () => void;
  anterior?: { token: string; pagina: Pagina };
}

interface Fila {
  itens: { evento: EventoTributo; instante: number }[];
  sequencia: number;
  entregue: bigint;
}

function corresponde(a: Escopo, b: Escopo): boolean {
  return a.arranjo === b.arranjo && a.cnpjRaizPspRecDir === b.cnpjRaizPspRecDir
    && a.retroativo === b.retroativo;
}

/** Integração §§3.7–3.8. Cada stream principal lê uma sequência contínua
 * desde o primeiro NSU disponível. O último NSU entregue delimita o histórico. */
export class FilaEventos {
  private readonly filas = new Map<string, Fila>();
  private readonly streams = new Map<string, Estado>();
  private readonly historico = new Map<string, Estado>();
  private readonly sinais = new EventEmitter();
  private contadorToken: number;
  private contadorStream: number;

  constructor(seed = 1, private readonly agora: () => number = Date.now) {
    this.contadorToken = seed * 100;
    this.contadorStream = seed * 10;
  }

  private fila(arranjo: Arranjo, raiz: string): Fila {
    const chave = arranjo + ":" + raiz;
    let fila = this.filas.get(chave);
    if (!fila) {
      fila = { itens: [], sequencia: 0, entregue: 0n };
      this.filas.set(chave, fila);
    }
    const corte = this.agora() - RETENCAO;
    let vencidos = 0;
    while (fila.itens[vencidos] && fila.itens[vencidos]!.instante <= corte) vencidos++;
    if (vencidos) fila.itens.splice(0, vencidos);
    return fila;
  }

  publicar(arranjo: Arranjo, raiz: string, dados: Record<string, unknown>): EventoTributo {
    const fila = this.fila(arranjo, raiz);
    const instante = this.agora();
    const evento = {
      ...dados, nsuId: ++fila.sequencia, dtHrDisp: gerarTimestampSplit(new Date(instante)),
      cnpjRaizPspRecDir: raiz,
    };
    fila.itens.push({ evento, instante });
    this.sinais.emit(arranjo + ":" + raiz);
    return evento;
  }

  private token(estado: Estado): string {
    const token = (estado.retroativo ? "R" : "S") + (++this.contadorToken).toString(36);
    this.streams.set(token, estado);
    return token;
  }

  abrir(escopo: Escopo, inicio = 1n, fim?: bigint, streamId?: string): string | null {
    const agora = this.agora();
    // Conservar a distinção entre encerrado (410) e desconhecido (422) por 72h.
    for (const [id, estado] of this.streams) {
      if (estado.emVoo || estado.expira > agora) continue;
      delete estado.anterior;
      if (estado.expira + RETENCAO <= agora) this.streams.delete(id);
    }
    for (const [id, estado] of this.historico) {
      if (estado.expira <= agora && !estado.emVoo) this.historico.delete(id);
    }
    const estado: Estado = {
      ...escopo, pos: inicio - 1n, streamId: "STREAM-" + ++this.contadorStream,
      expira: agora + VALIDADE, encerrado: false, emVoo: false,
    };
    if (escopo.retroativo) {
      let teto = this.fila(escopo.arranjo, escopo.cnpjRaizPspRecDir).entregue;
      if (streamId !== undefined) {
        const origem = this.historico.get(streamId);
        if (!origem || !corresponde(origem, { ...escopo, retroativo: false })) return null;
        teto = origem.pos;
      }
      estado.teto = fim !== undefined && fim < teto ? fim : teto;
    } else {
      this.historico.set(estado.streamId, estado);
    }
    return this.token(estado);
  }

  encerrar(token: string, escopo: Escopo): boolean {
    const estado = this.streams.get(token);
    if (!estado || !corresponde(estado, escopo) || estado.encerrado || estado.expira <= this.agora()) {
      return false;
    }
    estado.encerrado = true;
    estado.cancelar?.();
    delete estado.anterior;
    return true;
  }

  private disponiveis(estado: Estado): EventoTributo[] {
    const fila = this.fila(estado.arranjo, estado.cnpjRaizPspRecDir);
    const pagina: EventoTributo[] = [];
    for (const { evento } of fila.itens) {
      if (evento.nsuId <= estado.pos) continue;
      if (estado.teto !== undefined && evento.nsuId > estado.teto) break;
      pagina.push(evento);
      if (pagina.length === 1000) break;
    }
    return pagina;
  }

  private esperar(estado: Estado, timeoutMs: number): Promise<void> {
    const chave = estado.arranjo + ":" + estado.cnpjRaizPspRecDir;
    return new Promise(resolve => {
      const fim = () => {
        clearTimeout(timer);
        this.sinais.off(chave, fim);
        delete estado.cancelar;
        resolve();
      };
      const timer = setTimeout(fim, timeoutMs);
      estado.cancelar = fim;
      this.sinais.once(chave, fim);
    });
  }

  async consumir(token: string, escopo: Escopo, timeoutMs: number): Promise<Pagina | 410 | 422> {
    const estado = this.streams.get(token);
    if (!estado || !corresponde(estado, escopo)) return 422;
    if (estado.encerrado || estado.expira <= this.agora()) return 410;
    if (estado.emVoo) return 422;
    // Se a resposta se perdeu, o último token conhecido recupera a mesma
    // página até que a próxima requisição confirme o avanço do cursor.
    if (estado.anterior?.token === token) {
      const pagina = estado.anterior.pagina;
      const primeiro = this.fila(estado.arranjo, estado.cnpjRaizPspRecDir).itens[0];
      return pagina.eventos.length && (!primeiro || pagina.eventos[0]!.nsuId < primeiro.evento.nsuId)
        ? 410 : pagina;
    }
    estado.emVoo = true;
    try {
      // Mantenha o cursor reservado durante o lote de requisições já em espera,
      // mesmo quando a fila tem dados para entrega imediata.
      await new Promise<void>(resolve => setImmediate(resolve));
      if (estado.encerrado) return 410;
      let eventos = this.disponiveis(estado);
      if (!eventos.length && !estado.retroativo && timeoutMs > 0) {
        await this.esperar(estado, timeoutMs);
        if (estado.encerrado) return 410;
        eventos = this.disponiveis(estado);
      }
      const ultimo = eventos.at(-1);
      if (ultimo) {
        estado.pos = BigInt(ultimo.nsuId);
        const fila = this.fila(estado.arranjo, estado.cnpjRaizPspRecDir);
        if (!estado.retroativo && estado.pos > fila.entregue) fila.entregue = estado.pos;
      }
      estado.expira = this.agora() + VALIDADE;
      if (estado.anterior) this.streams.delete(estado.anterior.token);
      const pagina = { eventos, proximoToken: this.token(estado), streamId: estado.streamId };
      estado.anterior = { token, pagina };
      return pagina;
    } finally {
      estado.emVoo = false;
    }
  }
}
