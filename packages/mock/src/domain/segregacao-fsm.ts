import { LIMITE_CENTAVOS, paraCentavos } from "./dinheiro.js";
import type { Arranjo } from "./matrices.js";
import { CODIGO_ARRANJO, ID_INF_SEGR, ID_REPASSE, ID_LOTE } from "./ids.js";

/**
 * Maquina de estados do Informe de Segregacao (Manual secao 3.6, 3 passos):
 * remessa iniciada -> lote(s) de ate 1.000 transacoes -> finalizacao com
 * cross-validacao de totalTrans/vlTotalCbs/vlTotalIbs. Lote com item
 * invalido rejeita o LOTE INTEIRO; passo fora de ordem falha sem mutar estado.
 * Somas monetarias acumulam em centavos inteiros (nunca float).
 */
export type EstadoRemessa = "iniciada" | "finalizada";

export interface Remessa {
  idInfSegr: string;
  idRepasse: string;
  arranjo: Arranjo;
  estado: EstadoRemessa;
  cnpjRaizPspRecDir: string;
  lotes: Map<string, { quantidade: number; cbs: bigint; ibs: bigint }>;
  totalTrans: number;
  totalCbsCentavos: bigint;
  totalIbsCentavos: bigint;
}

export class ErroSegregacao extends Error {
  constructor(
    readonly status: 422,
    readonly titulo: string,
    detail: string,
    readonly extensoes: Record<string, unknown> = {},
  ) {
    super(detail);
    this.name = "ErroSegregacao";
  }
}

export class SegregacaoFsm {
  private readonly remessas = new Map<string, Remessa>();

  iniciarRemessa(
    dados: { idRepasse: string; arrj: string; idInfSegr: string; cnpjRaizPspRecDir: string },
  ): Remessa {
    if (!ID_REPASSE.test(dados.idRepasse)) {
      throw new ErroSegregacao(422, "idRepasse invalido", `idRepasse '${dados.idRepasse}' nao atende ao formato de 30 posicoes do manual`);
    }
    if (!ID_INF_SEGR.test(dados.idInfSegr)) {
      throw new ErroSegregacao(422, "idInfSegr invalido", `idInfSegr '${dados.idInfSegr}' nao atende ao formato de 34 posicoes do manual`);
    }
    const arranjo = (Object.entries(CODIGO_ARRANJO) as Array<[Arranjo, string]>).find(
      ([, cod]) => cod === dados.arrj,
    )?.[0];
    if (!arranjo) {
      throw new ErroSegregacao(422, "arrj invalido", `arrj '${dados.arrj}' fora do enum do contrato`);
    }
    if (this.remessas.has(dados.idInfSegr)) {
      throw new ErroSegregacao(422, "Conflito de remessa", "Remessa já iniciada para o idInfSegr informado");
    }
    const remessa: Remessa = {
      idInfSegr: dados.idInfSegr,
      idRepasse: dados.idRepasse,
      arranjo,
      estado: "iniciada",
      cnpjRaizPspRecDir: dados.cnpjRaizPspRecDir,
      lotes: new Map(),
      totalTrans: 0,
      totalCbsCentavos: 0n,
      totalIbsCentavos: 0n,
    };
    this.remessas.set(dados.idInfSegr, remessa);
    return remessa;
  }

  obter(idInfSegr: string): Remessa | undefined {
    return this.remessas.get(idInfSegr);
  }

  private exigirIniciada(idInfSegr: string, passo: string, raiz: string): Remessa {
    const remessa = this.remessas.get(idInfSegr);
    if (!remessa) {
      // Taxonomia do manual: idInfSegr nao encontrado e 422 de negocio.
      throw new ErroSegregacao(422, "idInfSegr nao encontrado", `Nao ha remessa de segregacao iniciada para '${idInfSegr}' (${passo} fora de ordem)`);
    }
    if (remessa.cnpjRaizPspRecDir !== raiz) {
      throw new ErroSegregacao(422, "PSP divergente", "cnpjRaizPspRecDir difere da remessa iniciada");
    }
    if (remessa.estado !== "iniciada") {
      throw new ErroSegregacao(422, "Remessa ja finalizada", `Remessa '${idInfSegr}' ja foi finalizada; ${passo} fora de ordem`);
    }
    return remessa;
  }

  /**
   * Passo 2. Valida ANTES de acumular: qualquer item invalido rejeita o lote
   * inteiro e nenhuma transacao do lote entra nos totais.
   */
  receberLote(
    arranjo: Arranjo,
    idInfSegr: string,
    idLote: string,
    transacoes: Array<Record<string, unknown>>,
    errosDosItens: Array<{ index: number; field: string; message: string }>,
    raiz: string,
  ): { atualizado: boolean } {
    const remessa = this.exigirIniciada(idInfSegr, "lote", raiz);
    if (remessa.arranjo !== arranjo) {
      throw new ErroSegregacao(422, "Arranjo divergente", `Remessa '${idInfSegr}' foi iniciada para '${remessa.arranjo}', lote chegou em '${arranjo}'`);
    }
    if (!ID_LOTE.test(idLote) || !idLote.startsWith(idInfSegr)) {
      throw new ErroSegregacao(422, "Lote divergente", "idLote deve começar pelo idInfSegr da rota");
    }
    if (transacoes.length === 0 || transacoes.length > 1000) {
      throw new ErroSegregacao(422, "Tamanho de lote invalido", `Lote deve ter entre 1 e 1000 transacoes; recebeu ${transacoes.length}`);
    }
    if (errosDosItens.length > 0) {
      throw new ErroSegregacao(
        422,
        "Lote rejeitado integralmente",
        `${new Set(errosDosItens.map(e => e.index)).size} item(ns) invalido(s); o lote inteiro foi rejeitado (manual 3.6.2)`,
      );
    }
    const anterior = remessa.lotes.get(idLote);
    const novo = { quantidade: transacoes.length, cbs: 0n, ibs: 0n };
    for (const t of transacoes) {
      novo.cbs += paraCentavos(t["vlCbsSegr"] as number);
      novo.ibs += paraCentavos(t["vlIbsSegr"] as number);
    }
    // Uma soma fora do domínio monetário impediria a finalização da remessa.
    const cbs = remessa.totalCbsCentavos + novo.cbs - (anterior?.cbs ?? 0n);
    const ibs = remessa.totalIbsCentavos + novo.ibs - (anterior?.ibs ?? 0n);
    if (cbs >= LIMITE_CENTAVOS || ibs >= LIMITE_CENTAVOS) {
      throw new ErroSegregacao(422, "Total fora da faixa", "Soma excede a precisão suportada pelo mock");
    }
    remessa.totalTrans += novo.quantidade - (anterior?.quantidade ?? 0);
    remessa.totalCbsCentavos = cbs;
    remessa.totalIbsCentavos = ibs;
    remessa.lotes.set(idLote, novo);
    return { atualizado: anterior !== undefined };
  }

  /** Passo 3. Totais devem bater exatamente (comparacao em centavos). */
  finalizar(
    dados: {
      idInfSegr: string;
      totalTrans: number;
      vlTotalCbs: number;
      vlTotalIbs: number;
    },
    raiz: string,
  ): Remessa {
    const remessa = this.exigirIniciada(dados.idInfSegr, "finalizacao", raiz);
    const cbs = paraCentavos(dados.vlTotalCbs);
    const ibs = paraCentavos(dados.vlTotalIbs);
    const divergencias: string[] = [];
    if (dados.totalTrans !== remessa.totalTrans) {
      divergencias.push(`totalTrans informado ${dados.totalTrans} != acumulado ${remessa.totalTrans}`);
    }
    if (cbs !== remessa.totalCbsCentavos) {
      divergencias.push(`vlTotalCbs informado ${cbs} centavos != acumulado ${remessa.totalCbsCentavos}`);
    }
    if (ibs !== remessa.totalIbsCentavos) {
      divergencias.push(`vlTotalIbs informado ${ibs} centavos != acumulado ${remessa.totalIbsCentavos}`);
    }
    if (divergencias.length > 0) {
      throw new ErroSegregacao(422, "Finalizacao divergente", divergencias.join("; "), { divergencias });
    }
    remessa.estado = "finalizada";
    return remessa;
  }
}
