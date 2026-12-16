import { buildServer } from "../src/server.js";
import { headersValidos, itemBoletoIniciada } from "./helpers.js";
import { calcularPadraoCentavos } from "../src/domain/calculo.js";
import { createHash, verify } from "node:crypto";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { PINNED_SPEC_SHA256, SpecGateError, verificarSpec } from "../src/spec/gate.js";
import { carregarSpec } from "../src/spec/load.js";
import { paraRotaFastify } from "../src/spec/routes.js";

const SPEC_EMBARCADO = fileURLToPath(
  new URL("../data/spec/openapi-v1_1_1.json", import.meta.url),
);

describe("trava de hash do spec (C2)", () => {
  it("aceita a copia embarcada intacta", () => {
    expect(() => verificarSpec(readFileSync(SPEC_EMBARCADO))).not.toThrow();
  });

  it("recusa bytes adulterados", () => {
    const bytes = readFileSync(SPEC_EMBARCADO);
    const adulterado = Buffer.from(bytes);
    adulterado[100] = adulterado[100]! ^ 0xff;
    expect(() => verificarSpec(adulterado)).toThrow(SpecGateError);
  });

  it("carregarSpec recusa arquivo adulterado (boot barrado)", () => {
    const dir = mkdtempSync(join(tmpdir(), "splitbr-mock-"));
    const alterado = join(dir, "spec.json");
    const doc = JSON.parse(readFileSync(SPEC_EMBARCADO, "utf8"));
    doc.info.title = "adulterado";
    writeFileSync(alterado, JSON.stringify(doc));
    expect(() => carregarSpec(alterado)).toThrow(SpecGateError);
  });

  it("copia embarcada e vendor/ nao driftam (hash da copia == pinado do MANIFEST)", () => {
    const manifest = readFileSync(
      fileURLToPath(new URL("../../../vendor/MANIFEST.md", import.meta.url)),
      "utf8",
    );
    const row = manifest
      .split("\n")
      .find((l) => l.includes("swagger/openapi-v1_1_1.json"));
    expect(row).toBeDefined();
    const pinado = row!.match(/\b([0-9a-f]{64})\b/)?.[1];
    expect(pinado).toBe(PINNED_SPEC_SHA256);
    const local = createHash("sha256")
      .update(readFileSync(SPEC_EMBARCADO))
      .digest("hex");
    expect(local).toBe(PINNED_SPEC_SHA256);
  });
});

describe("carregamento e compilacao (C3)", () => {
  const registro = carregarSpec();

  it("assina os bytes retornados nas 43 operações, inclusive em erros e 204", async () => {
    const app = buildServer({ exigirAssinatura: true, streamTimeoutMs: 0 });
    try {
      expect(registro.operacoes).toHaveLength(43);
      for (const { method, path, temBody } of registro.operacoes) {
        const url = path.replace("{cnpjRaizPspRecDir}", "12345678")
          .replace("{token}", "desconhecido")
          .replace("{idInfSegr}", "1234567887654321BOL202612161930001");
        const res = await app.inject({
          method, url, headers: headersValidos(temBody ? {} : undefined),
          ...(temBody ? { payload: {} } : {}),
        });
        const rota = method + " " + url;
        expect([204, 400, 422], rota).toContain(res.statusCode);
        const jws = String(res.headers["x-jws-signature"]);
        const [prefixo, corpo, assinatura] = jws.split(".");
        expect(corpo, rota).toBe("");
        const entrada = Buffer.concat([Buffer.from(prefixo + "."), res.rawPayload]);
        expect(verify("RSA-SHA256", entrada, app.chavePublicaResposta!,
          Buffer.from(assinatura!, "base64url")), rota).toBe(true);
      }
    } finally {
      await app.close();
    }
  });

  it("registra 35/35 paths do contrato", () => {
    expect(registro.totalPaths).toBe(35);
  });

  it("toda operacao com requestBody tem validador compilado", () => {
    const comBody = registro.operacoes.filter((o) => o.temBody);
    expect(comBody.length).toBeGreaterThan(0);
    for (const op of comBody) expect(op.validarBody).toBeTypeOf("function");
  });

  it("validador real rejeita corpo vazio onde o schema exige campos", () => {
    const comBody = registro.operacoes.filter((o) => o.temBody && o.validarBody);
    const rejeitou = comBody.some((op) => op.validarBody!({}) === false);
    expect(rejeitou).toBe(true);
  });
});

describe("multipleOf 0.01 sem bug de float (regressao review-hard M2)", () => {
  it("aceita valores monetarios validos hostis a float (10.02, 19.99, 1234.56...)", () => {
    const registro = carregarSpec();
    const op = registro.operacoes.find(
      (o) => o.method === "post" && o.path === "/api/v1/boleto/informe-preliminar-pagamento",
    )!;
    const hostis = [10.02, 19.99, 1234.56, 0.07, 999999.99, 617977.13];
    for (const valor of hostis) {
      const body = {
        infRequisicao: { dtHrMsg: "2026-07-20T10:00:00-03:00" },
        transacoes: [
          {
            index: 1,
            idDda: "DDA1",
            numCtrlOrig: "C1",
            numPgto: 1,
            numIdentcBaixa: "1",
            vlPago: valor,
            vlCbsSegr: valor,
            vlIbsSegr: valor,
            indPgtoIntegral: "1",
            cnpjRaizPspRecDir: "12345678",
            cnpjRaizPspPag: "87654321",
            cnpjRec: "12345678000199",
            dtHrPgto: "2026-07-20T10:00:00-03:00",
          },
        ],
      };
      const ok = op.validarBody!(body);
      if (!ok) throw new Error(`valor valido ${valor} rejeitado: ${JSON.stringify(op.validarBody!.errors)}`);
    }
  });
});

describe("mapeamento de rota", () => {
  it("converte template OAS para sintaxe Fastify", () => {
    expect(paraRotaFastify("/api/v1/{arranjo}/segregacao/{idInfSegr}/lotes")).toBe(
      "/api/v1/:arranjo/segregacao/:idInfSegr/lotes",
    );
  });
});

it("aplica a escala monetária exata, inclusive perto do limite seguro", () => {
  const op = carregarSpec().operacoes.find(o => o.path === "/api/v1/boleto" && o.method === "post")!;
  for (const [valor, esperado] of [[10.02, true], [35184372088832.02, true],
    [10.00001, false], [2 ** 46, false], [1e-7, false]] as const) {
    const body = { infRequisicao: { dtHrMsg: "2026-12-16T10:00:00-03:00" },
      transacoes: [{ ...itemBoletoIniciada(1), vlInf: valor }] };
    expect(op.validarBody!(body)).toBe(esperado);
  }
  expect(calcularPadraoCentavos({ vlPago: 35184372088832.02, tributoInformado: 35184372088832.02 }))
    .toBe(3518437208883202);
});
