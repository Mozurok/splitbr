import { createSign, createVerify, generateKeyPairSync } from "node:crypto";
import { expect, it } from "vitest";
import { assinaturaMiddleware, assinarRequisicao, conferirFormaDoHeader, createSplitClient,
  ErroDeAssinatura, type paths } from "../src/index.js";

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const assinatura = {
  kid: "chave-ç",
  assinar(bytes: Uint8Array) {
    const s = createSign("RSA-SHA256");
    s.update(bytes);
    return s.sign(privateKey);
  },
};

for (const method of ["POST", "PATCH", "GET", "DELETE"]) {
  it("RS256 confere sobre o corpo efetivo de " + method, async () => {
    const init: RequestInit = { method };
    if (method === "POST" || method === "PATCH") init.body = '{"z":"á","a":2}';
    const request = new Request("https://teste.invalid/", init);
    const saida = await assinaturaMiddleware(assinatura).onRequest!({ request } as never) as Request;
    const header = saida.headers.get("X-JWS-Signature")!;
    expect(conferirFormaDoHeader(header).protegido?.kid).toBe("chave-ç");
    const [prefixo, , valor] = header.split(".");
    const v = createVerify("RSA-SHA256");
    v.update(prefixo + ".");
    v.update(new Uint8Array(await saida.arrayBuffer()));
    expect(v.verify(publicKey, Buffer.from(valor!, "base64url"))).toBe(true);
  });
}

it("distingue uma string JSON vazia de uma mensagem sem corpo", async () => {
  expect((await assinarRequisicao("", assinatura)).corpoCanonicoTexto).toBe('""');
  expect((await assinarRequisicao(undefined, assinatura)).corpoCanonico).toHaveLength(0);
});

it("rejeita respostas sem JWS, adulteradas ou de chave não confiável", async () => {
  const { header } = await assinarRequisicao({ ok: true }, assinatura);
  for (const valor of ["", "bnVsbA..AQ", header]) {
    const client = createSplitClient({
      ...assinatura, baseUrl: "https://teste.invalid",
      fetch: async () => new Response('{"ok":false}', { headers: { "X-JWS-Signature": valor } }),
      verificarResposta(entrada, bytes) {
        const v = createVerify("RSA-SHA256");
        v.update(entrada);
        return v.verify(publicKey, bytes);
      },
    });
    await expect(client.GET("/api/v1/out/boleto/{cnpjRaizPspRecDir}/transacoes/stream/start",
      { params: { path: { cnpjRaizPspRecDir: "12345678" } } })).rejects.toThrow(ErroDeAssinatura);
  }
});

// Casos de compilação. O contrato original continua obrigando o header no fio.
function conferirTipos(client: ReturnType<typeof createSplitClient>,
  body: paths["/api/v1/boleto"]["post"]["requestBody"]["content"]["application/json"]) {
  client.POST("/api/v1/boleto", { body });
  // @ts-expect-error O corpo ainda é obrigatório.
  client.POST("/api/v1/boleto", {});
  // @ts-expect-error A raiz do PSP ainda é obrigatória.
  client.GET("/api/v1/out/boleto/{cnpjRaizPspRecDir}/transacoes/stream/start", {});
  // @ts-expect-error A consulta ainda exige nsuInicial.
  client.GET("/api/v1/moc/{cnpjRaizPspRecDir}/ocorrencias", { params: { path: { cnpjRaizPspRecDir: "12345678" } } });
}
