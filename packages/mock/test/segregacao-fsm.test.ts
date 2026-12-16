import { describe, expect, it } from "vitest";
import { buildServer } from "../src/server.js";
import { gerarIdInfSegr, gerarIdLote, gerarIdRepasse } from "../src/domain/ids.js";
import { headersValidos } from "./helpers.js";

// C7 (rejeicao integral do lote), C8 (cross-validacao da finalizacao),
// C9 (passos fora de ordem nao mutam estado) do TEST_STRATEGY.

const TS = "2026-07-20T10:00:00-03:00";

function itemLoteBoleto(n: number, cbs = 9.0, ibs = 1.0): Record<string, unknown> {
  return {
    index: n,
    idDda: `DDA${n}`,
    numCtrlOrig: `CTRL${String(n).padStart(6, "0")}`,
    numPgto: n,
    numIdentcBaixa: String(n),
    vlPago: 1000.0,
    vlCbsSegr: cbs,
    vlIbsSegr: ibs,
    indPgtoIntegral: "1",
    cnpjRaizPspPag: "87654321",
    cnpjRec: "12345678000199",
    dtHrPgto: TS,
    dtHrLiq: TS,
    dtHrRepasse: TS,
  };
}

const inf = { cnpjRaizPspRecDir: "12345678", dtHrMsg: TS };

async function iniciarRemessa(app: ReturnType<typeof buildServer>, idInfSegr: string) {
  return app.inject({
    method: "POST",
    url: "/api/v1/segregacao",
    headers: headersValidos(),
    payload: {
      infRequisicao: inf,
      dadosInfoSeg: { idRepasse: gerarIdRepasse("boleto", 1), arrj: "BOL", idInfSegr },
    },
  });
}

async function enviarLote(
  app: ReturnType<typeof buildServer>,
  idInfSegr: string,
  sequencialDoLote: number,
  itens: Record<string, unknown>[],
) {
  return app.inject({
    method: "POST",
    url: `/api/v1/boleto/segregacao/${idInfSegr}/lotes`,
    headers: headersValidos(),
    // v1.1.0: idLote = idInfSegr + sequencial de 6 digitos (40 posicoes).
    payload: {
      infRequisicao: inf,
      dadosLoteSeg: { idLote: gerarIdLote(idInfSegr, sequencialDoLote) },
      transacoes: itens,
    },
  });
}

async function finalizar(
  app: ReturnType<typeof buildServer>,
  idInfSegr: string,
  totalTrans: number,
  cbs: number,
  ibs: number,
) {
  return app.inject({
    method: "POST",
    url: "/api/v1/segregacao/finalizacao",
    headers: headersValidos(),
    payload: {
      infRequisicao: inf,
      dadosFinalSeg: { idInfSegr, totalTrans, vlTotalCbs: cbs, vlTotalIbs: ibs },
    },
  });
}

describe("fluxo feliz dos 3 passos", () => {
  it("remessa -> 2 lotes -> finalizacao com totais exatos", async () => {
    const app = buildServer();
    const id = gerarIdInfSegr("boleto", 1);
    expect((await iniciarRemessa(app, id)).statusCode).toBe(201);
    expect((await enviarLote(app, id, 1, [itemLoteBoleto(1), itemLoteBoleto(2)])).statusCode).toBe(201);
    expect((await enviarLote(app, id, 2, [itemLoteBoleto(3)])).statusCode).toBe(201);
    const fim = await finalizar(app, id, 3, 27.0, 3.0);
    expect(fim.statusCode).toBe(201);
    expect(fim.json().totalTrans).toBe(3);
  });
});

describe("rejeicao integral do lote (C7)", () => {
  it("um item com campo N/E rejeita o lote inteiro e nada acumula", async () => {
    const app = buildServer();
    const id = gerarIdInfSegr("boleto", 2);
    await iniciarRemessa(app, id);
    const intruso = { ...itemLoteBoleto(2), txId: "intruso-no-boleto" };
    const res = await enviarLote(app, id, 1, [itemLoteBoleto(1), intruso]);
    expect(res.statusCode).toBe(422);
    expect(res.json().title).toContain("rejeitado integralmente");
    // Nada do lote (nem o item valido) entrou nos totais.
    expect(app.store.segregacao.obter(id)?.totalTrans).toBe(0);
    // Reenvio corrigido do lote fecha o fluxo (manual 3.5.2: corrigir e reenviar).
    expect((await enviarLote(app, id, 1, [itemLoteBoleto(1), itemLoteBoleto(2)])).statusCode).toBe(201);
    expect((await finalizar(app, id, 2, 18.0, 2.0)).statusCode).toBe(201);
  });

  it("substitui só o lote corrigido e mantém a versão aceita se a correção falhar", async () => {
    const app = buildServer();
    const id = gerarIdInfSegr("boleto", 3);
    await iniciarRemessa(app, id);
    await enviarLote(app, id, 1, [itemLoteBoleto(1), itemLoteBoleto(2)]);
    await enviarLote(app, id, 2, [itemLoteBoleto(3)]);
    const corrigido = await enviarLote(app, id, 1, [itemLoteBoleto(1, 8, 0.5)]);
    expect(corrigido.statusCode).toBe(200);
    expect(corrigido.json().detail).toContain("atualizado");
    const invalido = await enviarLote(app, id, 1, [{ ...itemLoteBoleto(1), txId: "x" }]);
    expect(invalido.statusCode).toBe(422);
    expect((await finalizar(app, id, 3, 27, 3)).statusCode).toBe(422);
    expect((await finalizar(app, id, 2, 17, 1.5)).statusCode).toBe(201);
    expect((await enviarLote(app, id, 1, [itemLoteBoleto(1, 8, 0.5)])).statusCode).toBe(422);
  });

  it("recusa PSP ou prefixo divergente sem alterar remessa", async () => {
    const app = buildServer();
    const id = gerarIdInfSegr("boleto", 12);
    await iniciarRemessa(app, id);
    const outro = { ...inf, cnpjRaizPspRecDir: "99999999" };
    for (const [raiz, prefixo] of [[outro, id], [inf, gerarIdInfSegr("boleto", 13)]] as const) {
      const res = await app.inject({
        method: "POST", url: `/api/v1/boleto/segregacao/${id}/lotes`,
        payload: { infRequisicao: raiz, dadosLoteSeg: { idLote: gerarIdLote(prefixo, 1) },
          transacoes: [itemLoteBoleto(1)] },
      });
      expect(res.statusCode).toBe(422);
      expect(app.store.segregacao.obter(id)?.totalTrans).toBe(0);
    }
    await enviarLote(app, id, 1, [itemLoteBoleto(1)]);
    const res = await app.inject({
      method: "POST", url: "/api/v1/segregacao/finalizacao",
      payload: { infRequisicao: outro, dadosFinalSeg: {
        idInfSegr: id, totalTrans: 1, vlTotalCbs: 9, vlTotalIbs: 1,
      } },
    });
    expect(res.statusCode).toBe(422);
    expect((await finalizar(app, id, 1, 9, 1)).statusCode).toBe(201);
  });

  it("reenvio idêntico de lote atualiza uma vez e gera novo resourceId", async () => {
    const app = buildServer();
    const id = gerarIdInfSegr("boleto", 30);
    await iniciarRemessa(app, id);
    const r1 = await enviarLote(app, id, 1, [itemLoteBoleto(1)]);
    expect(r1.statusCode).toBe(201);
    const r2 = await enviarLote(app, id, 1, [itemLoteBoleto(1)]);
    expect(r2.statusCode).toBe(200);
    expect(r2.json().detail).toContain("atualizado");
    expect(r2.json().resourceId).not.toBe(r1.json().resourceId);
    // replay nao re-acumula
    expect(app.store.segregacao.obter(id)?.totalTrans).toBe(1);
  });
});

describe("cross-validacao da finalizacao (C8)", () => {
  it("1 centavo de divergencia falha a finalizacao", async () => {
    const app = buildServer();
    const id = gerarIdInfSegr("boleto", 4);
    await iniciarRemessa(app, id);
    await enviarLote(app, id, 1, [itemLoteBoleto(1)]);
    const res = await finalizar(app, id, 1, 9.01, 1.0);
    expect(res.statusCode).toBe(422);
    expect(res.json().title).toContain("divergente");
    const ok = await finalizar(app, id, 1, 9.0, 1.0);
    expect(ok.statusCode).toBe(201);
  });

  it("totalTrans divergente falha", async () => {
    const app = buildServer();
    const id = gerarIdInfSegr("boleto", 5);
    await iniciarRemessa(app, id);
    await enviarLote(app, id, 1, [itemLoteBoleto(1), itemLoteBoleto(2)]);
    const res = await finalizar(app, id, 3, 18.0, 2.0);
    expect(res.statusCode).toBe(422);
  });

  it("recusa um total fora da faixa sem perder o lote já aceito", async () => {
    const app = buildServer();
    const id = gerarIdInfSegr("boleto", 7);
    await iniciarRemessa(app, id);
    const valor = 35184372088832.02;
    expect((await enviarLote(app, id, 1, [itemLoteBoleto(1, valor)])).statusCode).toBe(201);
    expect((await enviarLote(app, id, 2, [itemLoteBoleto(2, valor)])).statusCode).toBe(422);
    expect(app.store.segregacao.obter(id)?.totalCbsCentavos).toBe(3518437208883202n);
    expect((await finalizar(app, id, 1, valor, 1)).statusCode).toBe(201);
  });

  it("soma em centavos nao sofre contaminacao de float (0.1+0.2)", async () => {
    const app = buildServer();
    const id = gerarIdInfSegr("boleto", 6);
    await iniciarRemessa(app, id);
    await enviarLote(app, id, 1, [itemLoteBoleto(1, 0.1, 0.1), itemLoteBoleto(2, 0.2, 0.2)]);
    const ok = await finalizar(app, id, 2, 0.3, 0.3);
    expect(ok.statusCode).toBe(201);
  });
});

describe("passos fora de ordem (C9)", () => {
  it("lote sem remessa iniciada: 422 (idInfSegr nao encontrado)", async () => {
    const app = buildServer();
    const res = await enviarLote(app, gerarIdInfSegr("boleto", 7), 1, [itemLoteBoleto(1)]);
    expect(res.statusCode).toBe(422);
    expect(res.json().title).toContain("nao encontrado");
  });

  it("finalizacao replay identico: 422 sem mutar estado", async () => {
    const app = buildServer();
    const id = gerarIdInfSegr("boleto", 8);
    await iniciarRemessa(app, id);
    await enviarLote(app, id, 1, [itemLoteBoleto(1)]);
    const r1 = await finalizar(app, id, 1, 9.0, 1.0);
    expect(r1.statusCode).toBe(201);
    const replay = await finalizar(app, id, 1, 9.0, 1.0);
    expect(replay.statusCode).toBe(422);
    expect(replay.json().resourceId).not.toBe(r1.json().resourceId);
    expect(app.store.segregacao.obter(id)?.estado).toBe("finalizada");
  });

  it("finalizacao conflitante apos finalizada: 422", async () => {
    const app = buildServer();
    const id = gerarIdInfSegr("boleto", 28);
    await iniciarRemessa(app, id);
    await enviarLote(app, id, 1, [itemLoteBoleto(1)]);
    await finalizar(app, id, 1, 9.0, 1.0);
    const conflito = await finalizar(app, id, 1, 9.99, 1.0);
    expect(conflito.statusCode).toBe(422);
    expect(conflito.json().title).toContain("finalizada");
  });

  it("lote apos finalizacao: 422 e totais intactos", async () => {
    const app = buildServer();
    const id = gerarIdInfSegr("boleto", 9);
    await iniciarRemessa(app, id);
    await enviarLote(app, id, 1, [itemLoteBoleto(1)]);
    await finalizar(app, id, 1, 9.0, 1.0);
    const tardio = await enviarLote(app, id, 2, [itemLoteBoleto(2)]);
    expect(tardio.statusCode).toBe(422);
    expect(app.store.segregacao.obter(id)?.totalTrans).toBe(1);
  });

  it("remessa replay identico: 422; conflito: 422", async () => {
    const app = buildServer();
    const id = gerarIdInfSegr("boleto", 10);
    const r1 = await iniciarRemessa(app, id);
    expect(r1.statusCode).toBe(201);
    const replay = await iniciarRemessa(app, id);
    expect(replay.statusCode).toBe(422);
    expect(replay.json().resourceId).not.toBe(r1.json().resourceId);
    const conflito = await app.inject({
      method: "POST",
      url: "/api/v1/segregacao",
      headers: headersValidos(),
      payload: {
        infRequisicao: inf,
        dadosInfoSeg: { idRepasse: gerarIdRepasse("boleto", 2), arrj: "BOL", idInfSegr: id },
      },
    });
    expect(conflito.statusCode).toBe(422);
    expect(conflito.json().title).toContain("Conflito");
  });

  it("arranjo divergente entre remessa e lote: 422", async () => {
    const app = buildServer();
    const id = gerarIdInfSegr("boleto", 11);
    await iniciarRemessa(app, id);
    const res = await app.inject({
      method: "POST",
      url: `/api/v1/ted/segregacao/${id}/lotes`,
      headers: headersValidos(),
      payload: {
        infRequisicao: inf,
        dadosLoteSeg: { idLote: gerarIdLote(gerarIdInfSegr("boleto", 1), 1) },
        transacoes: [
          {
            index: 1,
            numCtrlTED: "TED1",
            vlPago: 100.0,
            vlCbsSegr: 0.9,
            vlIbsSegr: 0.1,
            docFiscal: "NFe1",
            cnpjRaizPspPag: "87654321",
            cnpjRec: "12345678000199",
            cnpjCpfPagEfet: "98765432000188",
            dtHrLiq: TS,
            dtHrRepasse: TS,
          },
        ],
      },
    });
    expect(res.statusCode).toBe(422);
    expect(res.json().title).toContain("divergente");
  });
});
