import { createSign, generateKeyPairSync, type KeyObject } from "node:crypto";
import { assinarRequisicao } from "@splitbr/client";
import { CNPJ_RAIZ, ID_INF_SEGR } from "./domain/ids.js";
import { paraRotaFastify } from "./spec/routes.js";
import { sendProblem } from "./plugins/problem.js";
import Fastify, { type FastifyInstance } from "fastify";
import { ChaosFlags, chaosPlugin } from "./chaos/flags.js";
import { headersPlugin } from "./plugins/headers.js";
import { problemPlugin } from "./plugins/problem.js";
import { registrarRotasCenario } from "./scenario/engine.js";
import { registrarRotasMoc } from "./routes/moc.js";
import { registrarRotasPreliminar } from "./routes/informe-preliminar.js";
import { registrarRotasSegregacao } from "./routes/segregacao.js";
import { registrarRotasStream } from "./routes/stream.js";
import { registrarRotasTransacao } from "./routes/transacao.js";
import { carregarSpec } from "./spec/load.js";
import { MemoryStore } from "./store/memory.js";

export interface MockServerOptions {
  /** Seed dos cenarios deterministicos (D-3); default 1. */
  seed?: number;
  logger?: boolean;
  /** Caminho alternativo do spec (testes); default: copia embarcada pinada. */
  specPath?: string;
  /** Relógio do simulador em milissegundos desde a época Unix. */
  agoraMs?: () => number;
  /** Janela do long polling em ms. Padrão de 6 s (Integração §3.7). */
  streamTimeoutMs?: number;
  /**
   * Liga o stub da consulta por ResourceId (flag; o endpoint sera especificado
   * em versoes futuras do manual -- brief, secao 11). Default: desligado.
   */
  resourceIdConsulta?: boolean;
  /**
   * Exige presença e forma do JWS de entrada (400) e assina respostas da API.
   * Desligado por padrao para o `npx splitbr-mock` continuar utilizavel sem par
   * de chaves; quando o header vem, a forma dele e conferida de qualquer jeito.
   */
  exigirAssinatura?: boolean;
}

export interface MockServer extends FastifyInstance {
  /** Chave pública efêmera do modo exigirAssinatura, apenas para testes locais. */
  chavePublicaResposta?: KeyObject;
  store: MemoryStore;
  chaos: ChaosFlags;
}

export function buildServer(options: MockServerOptions = {}): MockServer {
  const app = Fastify({
    exposeHeadRoutes: false,
    logger: options.logger ?? false,
    ajv: {
      customOptions: {
        // OAS 3.1 usa o draft 2020-12; strict desligado para aceitar as
        // keywords do spec oficial sem retrabalho (D-2).
        strict: false,
        allErrors: false,
      },
    },
  }) as unknown as MockServer;

  // A trava de hash roda no boot: spec adulterado nunca sobe (D-2, C2).
  const registro = carregarSpec(options.specPath);
  const store = new MemoryStore(options.seed ?? 1, options.agoraMs);
  const chaos = new ChaosFlags();
  app.store = store;
  app.chaos = chaos;

  problemPlugin(app);
  // Chaos antes dos headers: na plataforma real, auth (401/403) e protecoes
  // de borda (429/503) precedem a validacao de payload.
  chaosPlugin(app, chaos);
  headersPlugin(app, { exigirAssinatura: options.exigirAssinatura ?? false });

  if (options.exigirAssinatura) {
    const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    app.chavePublicaResposta = publicKey;
    app.addHook("onSend", async (request, reply, payload) => {
      if (!request.url.startsWith("/api/")) return payload;
      const corpo = payload == null || reply.statusCode === 204 ? undefined : JSON.parse(String(payload));
      const assinatura = await assinarRequisicao(corpo, {
        kid: "splitbr-mock",
        agora: () => Math.floor(store.agoraMs() / 1000),
        assinar(bytes) {
          const signer = createSign("RSA-SHA256");
          signer.update(bytes);
          return signer.sign(privateKey);
        },
      });
      reply.header("X-JWS-Signature", assinatura.header);
      return corpo === undefined ? null : assinatura.corpoCanonicoTexto;
    });
  }

  app.addHook("preValidation", async (request, reply) => {
    const params = request.params as { cnpjRaizPspRecDir?: string; idInfSegr?: string };
    if ((params.cnpjRaizPspRecDir !== undefined && !CNPJ_RAIZ.test(params.cnpjRaizPspRecDir))
      || (params.idInfSegr !== undefined && !ID_INF_SEGR.test(params.idInfSegr))) {
      return sendProblem(reply, { status: 400, title: "Parâmetro de rota inválido" });
    }
  });

  // Confere somente as rotas oficiais durante o registro, antes das extensões locais.
  const faltantes = new Set(registro.operacoes.map(op => `${op.method.toUpperCase()} ${paraRotaFastify(op.path)}`));
  let registrandoContrato = true;
  app.addHook("onRoute", ({ method, url }) => {
    if (registrandoContrato && !faltantes.delete(`${method} ${url}`)) {
      throw new Error(`Operação fora do OpenAPI: ${method} ${url}`);
    }
  });
  registrarRotasTransacao(app, { store, registro });
  registrarRotasPreliminar(app, { store, registro });
  registrarRotasMoc(app, { store, registro });
  registrarRotasSegregacao(app, { store, registro });
  registrarRotasStream(app, { store, registro }, { timeoutMs: options.streamTimeoutMs ?? 6_000 });
  registrandoContrato = false;
  if (faltantes.size) throw new Error(`Operações ausentes: ${[...faltantes].join(", ")}`);
  registrarRotasCenario(app, store);

  if (options.resourceIdConsulta) {
    // Stub atras de flag: o ResourceId "possibilita consultar o recurso
    // incluido; a consulta sera especificada nas proximas versoes do manual".
    app.get("/api/v1/consulta/resource/:resourceId", async (request, reply) => {
      return reply
        .status(501)
        .type("application/problem+json")
        .send({
          type: "about:blank",
          title: "Consulta por ResourceId ainda nao especificada",
          status: 501,
          detail:
            "O manual v1.0 anuncia a consulta por ResourceId para versoes futuras; este stub existe para reservar o fluxo no mock",
          resourceId: (request.params as { resourceId: string }).resourceId,
        });
    });
  }

  app.get("/healthz", async () => ({ status: "ok", seed: store.seed }));

  return app;
}
