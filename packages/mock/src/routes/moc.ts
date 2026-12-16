import { gerarTimestampSplit } from "@splitbr/client";
import { emReais, paraCentavos } from "../domain/dinheiro.js";
import type { FastifyInstance } from "fastify";
import { sendProblem } from "../plugins/problem.js";
import type { ContextoRotas } from "./transacao.js";
import { acharOperacao, lerNsu, responderEnvelope, validarEntrada } from "./util.js";

// Simulação determinística. Cada órgão decide sobre seu próprio tributo.
// A fração de 50% no aceite parcial é uma convenção de teste.
const PARECERES = ["01", "02", "03"] as const;
const DESCRICOES = { "01": "Aceita", "02": "Aceita parcialmente", "03": "Não aceita" };

function respostaSimulada(
  ocorrencia: Record<string, unknown>,
  nsuId: number,
  envio: string,
  resposta: string,
  tributo: "CBS" | "IBS",
): Record<string, unknown> {
  const solicitado = paraCentavos(ocorrencia[tributo === "CBS" ? "vlCbsEst" : "vlIbsEst"] as number);
  const codigo = PARECERES[(nsuId - 1) % 3]!;
  const parecer = solicitado === 0n ? "03" : codigo === "02" && solicitado === 1n ? "01" : codigo;
  const aprovado = parecer === "03" ? 0n : parecer === "02" ? solicitado / 2n : solicitado;
  const identificadores: Record<string, unknown> = {};
  for (const campo of ["idDda", "txId", "e2eId", "numCtrlTED", "numCtrlTEF", "numIdentcBaixa"]) {
    if (ocorrencia[campo] !== undefined) identificadores[campo] = ocorrencia[campo];
  }

  return {
    nsuId: String(nsuId),
    arrj: ocorrencia["arrj"],
    idOcor: ocorrencia["idOcor"],
    dtHrEnvOcor: envio,
    dtHrRespOcor: resposta,
    orgRespRes: tributo === "CBS" ? "RFB" : "CGIBS",
    codParecer: parecer,
    descParecer: DESCRICOES[parecer],
    tpTrib: tributo,
    vlTribEst: emReais(aprovado),
    ...(parecer !== "03" ? { idAprovEst: `APV${String(nsuId).padStart(17, "0")}` } : {}),
    ...identificadores,
  };
}

export function registrarRotasMoc(app: FastifyInstance, ctx: ContextoRotas): void {
  for (const tipo of ["solicitacao", "notificacao"] as const) {
    const rota = `/api/v1/moc/${tipo}`;
    app.post(rota, async (request, reply) => {
      const entrada = validarEntrada(request, reply, acharOperacao(ctx.registro, "post", rota));
      if (!entrada) return;

      const ocorrencias = (entrada.body["ocorrencias"] as Array<Record<string, unknown>>) ?? [];
      const inf = (entrada.body["infRequisicao"] as Record<string, unknown>) ?? {};
      const dtHrMsg = String(inf["dtHrMsg"] ?? "");

      if (tipo === "solicitacao") {
        const resposta = gerarTimestampSplit(new Date(ctx.store.agoraMs()));
        for (const ocorrencia of ocorrencias) {
          for (const tributo of ["CBS", "IBS"] as const) {
            const nsuId = ctx.store.moc.length + 1;
            ctx.store.moc.push({
              nsuId,
              cnpjRaizPspRecDir: String(ocorrencia["cnpjRaizPspRecDir"]),
              retorno: respostaSimulada(ocorrencia, nsuId, dtHrMsg, resposta, tributo),
            });
          }
        }
      }

      return responderEnvelope(reply, ctx.store.proximoResourceId(), ocorrencias.length, []);
    });
  }

  app.get("/api/v1/moc/:cnpjRaizPspRecDir/ocorrencias", async (request, reply) => {
    const { cnpjRaizPspRecDir } = request.params as { cnpjRaizPspRecDir: string };
    const query = request.query as { nsuInicial?: string; limite?: string };

    const nsuInicial = lerNsu(query.nsuInicial);
    if (nsuInicial === undefined) {
      return sendProblem(reply, {
        status: 400,
        title: "Parametro obrigatorio ausente ou invalido",
        detail: "nsuInicial e obrigatorio na consulta de ocorrencias e deve ser inteiro >= 1",
      });
    }
    // O spec limita a página a 1.000 itens; o default segue o teto.
    const limite = query.limite !== undefined ? lerNsu(query.limite) : 1000n;
    if (limite === undefined || limite > 1000n) {
      return sendProblem(reply, {
        status: 400,
        title: "Parametro invalido",
        detail: "limite, quando presente, deve ser inteiro entre 1 e 1000",
      });
    }

    const pagina = ctx.store.moc
      .filter((o) => o.cnpjRaizPspRecDir === cnpjRaizPspRecDir && o.nsuId >= nsuInicial)
      .slice(0, Number(limite))
      .map((o) => o.retorno);

    // 204 é o vazio legítimo aqui: não há ocorrência com resposta a partir
    // daquele NSU, o que é diferente de erro.
    if (pagina.length === 0) return reply.status(204).send();
    return reply.status(200).send({ ocorrencias: pagina });
  });
}
