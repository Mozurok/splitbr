import createClient, { type Client } from "openapi-fetch";
import type { paths } from "./generated/platform.js";
import { assinaturaMiddleware, verificarRespostaMiddleware, type VerificadorResposta } from "./headers.js";
import type { AssinadorRs256 } from "./assinatura.js";

// O contrato bruto permanece intacto. Somente o header injetado é opcional na chamada.
type HeaderAssinado<H extends { "X-JWS-Signature": string }> =
  Omit<H, "X-JWS-Signature"> & { "X-JWS-Signature"?: string };

type ParametrosAssinados<P> = P extends { header: infer H extends { "X-JWS-Signature": string } }
  ? Omit<P, "header"> & ({} extends HeaderAssinado<H>
    ? { header?: HeaderAssinado<H> }
    : { header: HeaderAssinado<H> })
  : P;

type OperacaoAssinada<T> = T extends { parameters: infer P }
  ? Omit<T, "parameters"> & { parameters: ParametrosAssinados<P> }
  : T;

type RotasAssinadas = {
  [R in keyof paths]: { [M in keyof paths[R]]: OperacaoAssinada<paths[R][M]> };
};

export interface SplitClientOptions {
  /** Se informado, rejeita respostas sem assinatura ou com verificação negativa. */
  verificarResposta?: VerificadorResposta;
  /** Base URL da plataforma (ambiente do PSP). */
  baseUrl: string;
  /** Identificador da chave de assinatura; vai no `kid` do protected header. */
  kid: string;
  /**
   * A operação RS256 sobre os bytes que o client monta.
   *
   * Recebe a entrada de assinatura já pronta (protected header mais o payload
   * canonicalizado) e devolve a assinatura crua. A chave privada fica com você:
   * este pacote nunca a vê, e o callback é o ponto natural para um HSM, um KMS
   * ou o `node:crypto`.
   */
  assinar: AssinadorRs256;
  /** fetch customizado (testes, instrumentação). */
  fetch?: typeof globalThis.fetch;
  /** Relógio do `iat`, em segundos epoch. Injetável para teste. */
  agora?: () => number;
  /** Gerador do `jti`. Injetável para teste. */
  gerarJti?: () => string;
}

/**
 * Client tipado da Plataforma Pública do Split Payment, gerado do OpenAPI
 * v1.1.1, com a assinatura `X-JWS-Signature` aplicada a cada requisição.
 */
export function createSplitClient(options: SplitClientOptions): Client<RotasAssinadas> {
  const { baseUrl, fetch: customFetch, verificarResposta, ...assinatura } = options;
  const client = createClient<RotasAssinadas>(customFetch ? { baseUrl, fetch: customFetch } : { baseUrl });
  client.use(assinaturaMiddleware(assinatura));
  if (verificarResposta) client.use(verificarRespostaMiddleware(verificarResposta));
  return client;
}
