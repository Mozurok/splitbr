import type { FastifyInstance, FastifyReply } from "fastify";
import { sendProblem } from "../plugins/problem.js";
import type { Escopo } from "../stream/queue.js";
import type { ContextoRotas } from "./transacao.js";
import { lerNsu } from "./util.js";

interface Parametros {
  cnpjRaizPspRecDir: string;
  token: string;
}

interface Consulta {
  nsuInicial?: string;
  nsuFinal?: string;
  streamId?: string;
}

export function registrarRotasStream(
  app: FastifyInstance,
  ctx: ContextoRotas,
  opcoes: { timeoutMs: number },
): void {
  const fila = ctx.store.eventos;
  const ativos = new Map<string, number>();

  async function consumir(reply: FastifyReply, escopo: Escopo, token: string, inicio = false) {
    const pagina = await fila.consumir(token, escopo, opcoes.timeoutMs);
    if (pagina === 410) return sendProblem(reply, { status: 410, title: "Stream encerrado" });
    if (pagina === 422) return sendProblem(reply, { status: 422, title: "Token de stream desconhecido" });
    if (inicio && !escopo.retroativo) reply.header("streamId", pagina.streamId);
    reply.header("proximoToken", pagina.proximoToken);
    if (!pagina.eventos.length) return reply.status(204).send();
    const transacoes = pagina.eventos.map(e => ({ ...e, nsuId: String(e.nsuId) }));
    return reply.status(200).send({ transacoes });
  }

  for (const arranjo of ["boleto", "pix-automatico", "pix-dinamico"] as const) {
    for (const fluxo of ["out", "retroativo"] as const) {
      const base = `/api/v1/${fluxo}/${arranjo}/:cnpjRaizPspRecDir/transacoes/stream`;
      const retroativo = fluxo === "retroativo";
      const escopo = (cnpjRaizPspRecDir: string) => ({ arranjo, cnpjRaizPspRecDir, retroativo });

      for (const inicio of [true, false]) {
        app.get(base + (inicio ? "/start" : "/:token"), async (request, reply) => {
          const { cnpjRaizPspRecDir: raiz, token } = request.params as Parametros;
          const alvo = escopo(raiz);
          const emUso = ativos.get(raiz) ?? 0;
          if (!retroativo && emUso >= 6) {
            return sendProblem(reply, { status: 429, title: "Limite de consultas simultâneas",
              headers: { "Retry-After": "60" } });
          }
          let cursor = token;
          if (inicio) {
            const query = request.query as Consulta;
            const de = retroativo ? lerNsu(query.nsuInicial) : 1n;
            const ate = retroativo ? lerNsu(query.nsuFinal) : undefined;
            if (de === undefined || (retroativo && (
              (query.nsuFinal !== undefined && (ate === undefined || ate < de))
              || (query.streamId !== undefined && typeof query.streamId !== "string")
            ))) {
              return sendProblem(reply, { status: 400, title: "Parâmetros inválidos",
                detail: "Verifique nsuInicial, nsuFinal e streamId" });
            }
            const novo = fila.abrir(alvo, de, ate, query.streamId);
            if (!novo) return sendProblem(reply, { status: 422, title: "streamId desconhecido" });
            cursor = novo;
          }
          if (retroativo) return consumir(reply, alvo, cursor, inicio);
          ativos.set(raiz, emUso + 1);
          try {
            return await consumir(reply, alvo, cursor, inicio);
          } finally {
            const restantes = ativos.get(raiz)! - 1;
            if (restantes) ativos.set(raiz, restantes);
            else ativos.delete(raiz);
          }
        });
      }

      app.delete(base + "/:token", async (request, reply) => {
        const { cnpjRaizPspRecDir, token } = request.params as Parametros;
        if (!fila.encerrar(token, escopo(cnpjRaizPspRecDir))) {
          return sendProblem(reply, { status: 422, title: "Token de stream desconhecido" });
        }
        return reply.status(204).send();
      });
    }
  }
}
