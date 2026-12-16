import type { FastifyInstance, FastifyReply } from "fastify";
import { carregarMatriz, type Arranjo } from "../domain/matrices.js";
import { ErroSegregacao } from "../domain/segregacao-fsm.js";
import { sendProblem } from "../plugins/problem.js";
import type { ContextoRotas } from "./transacao.js";
import { acharOperacao, matrizErroParaItem, validarEntrada } from "./util.js";

const ARRANJOS: Arranjo[] = ["boleto", "pix-automatico", "pix-dinamico", "pix-estatico", "ted", "tef"];

function raizPsp(body: Record<string, unknown>): string {
  return (body["infRequisicao"] as { cnpjRaizPspRecDir: string }).cnpjRaizPspRecDir;
}

function responderErroSegregacao(reply: FastifyReply, e: ErroSegregacao): FastifyReply {
  return sendProblem(reply, {
    status: e.status,
    title: e.titulo,
    detail: e.message,
    extensions: e.extensoes,
  });
}

/** Fluxo 3.6 do Manual: os 3 passos do Informe de Segregacao. */
export function registrarRotasSegregacao(app: FastifyInstance, ctx: ContextoRotas): void {
  app.post("/api/v1/segregacao", async (request, reply) => {
    const matriz = carregarMatriz("segregacao-remessa");
    const body = request.body as Record<string, unknown>;
    const dados = (body?.["dadosInfoSeg"] ?? {}) as Record<string, unknown>;
    const arrj = dados["arrj"];
    const arranjo = typeof arrj === "string" ? codigoParaArranjo(arrj) : undefined;
    const entrada = validarEntrada(
      request,
      reply,
      acharOperacao(ctx.registro, "post", "/api/v1/segregacao"),
      matriz,
      arranjo ?? "boleto",
    );
    if (!entrada) return;
    try {
      const remessa = ctx.store.segregacao.iniciarRemessa(
        {
          idRepasse: String(dados["idRepasse"] ?? ""),
          arrj: String(arrj ?? ""),
          idInfSegr: String(dados["idInfSegr"] ?? ""),
          cnpjRaizPspRecDir: raizPsp(entrada.body),
        },
      );
      return reply.status(201).send({
        title: "PP Recebido",
        status: 201,
        detail: "Informe de segregação iniciado com sucesso",
        resourceId: ctx.store.proximoResourceId(),
        idInfSegr: remessa.idInfSegr,
      });
    } catch (e) {
      if (e instanceof ErroSegregacao) return responderErroSegregacao(reply, e);
      throw e;
    }
  });

  for (const arranjo of ARRANJOS) {
    app.post(`/api/v1/${arranjo}/segregacao/:idInfSegr/lotes`, async (request, reply) => {
      const matriz = carregarMatriz("segregacao-lote");
      // idInfSegr chega como path param neste endpoint; a matriz do manual o
      // lista como campo do informe, entao entra no objeto antes da validacao.
      const bodyLote = request.body as Record<string, unknown> | null;
      if (bodyLote && typeof bodyLote === "object" && bodyLote["idInfSegr"] === undefined) {
        bodyLote["idInfSegr"] = (request.params as { idInfSegr: string }).idInfSegr;
      }
      const entrada = validarEntrada(
        request,
        reply,
        acharOperacao(ctx.registro, "post", `/api/v1/${arranjo}/segregacao/{idInfSegr}/lotes`),
        matriz,
        arranjo,
      );
      if (!entrada) return;
      const idInfSegr = (request.params as { idInfSegr: string }).idInfSegr;
      const dadosLote = (entrada.body["dadosLoteSeg"] ?? {}) as Record<string, unknown>;
      const transacoes =
        (entrada.body["transacoes"] as Array<Record<string, unknown>> | undefined) ?? [];
      try {
        const idLote = String(dadosLote["idLote"] ?? "");
        const { atualizado } = ctx.store.segregacao.receberLote(
          arranjo,
          idInfSegr,
          idLote,
          transacoes,
          entrada.errosItem.map(matrizErroParaItem),
          raizPsp(entrada.body),
        );
        const status = atualizado ? 200 : 201;
        return reply.status(status).send({
          title: "PP Recebido",
          status,
          detail: atualizado ? "Lote atualizado com sucesso" : "Lote criado com sucesso",
          resourceId: ctx.store.proximoResourceId(),
        });
      } catch (e) {
        if (e instanceof ErroSegregacao) return responderErroSegregacao(reply, e);
        throw e;
      }
    });
  }

  app.post("/api/v1/segregacao/finalizacao", async (request, reply) => {
    const matriz = carregarMatriz("segregacao-finalizacao");
    const body = request.body as Record<string, unknown>;
    const dados = (body?.["dadosFinalSeg"] ?? {}) as Record<string, unknown>;
    const idInfSegr = String(dados["idInfSegr"] ?? "");
    const remessaExistente = ctx.store.segregacao.obter(idInfSegr);
    const entrada = validarEntrada(
      request,
      reply,
      acharOperacao(ctx.registro, "post", "/api/v1/segregacao/finalizacao"),
      matriz,
      remessaExistente?.arranjo ?? "boleto",
    );
    if (!entrada) return;
    try {
      const remessa = ctx.store.segregacao.finalizar(
        {
          idInfSegr,
          totalTrans: Number(dados["totalTrans"]),
          vlTotalCbs: Number(dados["vlTotalCbs"]),
          vlTotalIbs: Number(dados["vlTotalIbs"]),
        },
        raizPsp(entrada.body),
      );
      return reply.status(201).send({
        title: "PP Recebido",
        status: 201,
        detail: "Informe de segregação finalizado com sucesso",
        resourceId: ctx.store.proximoResourceId(),
        idInfSegr: remessa.idInfSegr,
        totalTrans: remessa.totalTrans,
      });
    } catch (e) {
      if (e instanceof ErroSegregacao) return responderErroSegregacao(reply, e);
      throw e;
    }
  });
}

function codigoParaArranjo(codigo: string): Arranjo | undefined {
  const mapa: Record<string, Arranjo> = {
    BOL: "boleto",
    PXA: "pix-automatico",
    PXD: "pix-dinamico",
    PXE: "pix-estatico",
    TED: "ted",
    TEF: "tef",
  };
  return mapa[codigo];
}
