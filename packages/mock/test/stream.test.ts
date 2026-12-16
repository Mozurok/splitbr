import { describe, expect, it } from "vitest";
import { buildServer } from "../src/server.js";
import { headersValidos } from "./helpers.js";

// C10 do TEST_STRATEGY: long polling com token de posicao, 204 na janela
// vazia, ordem por NSU, retomada por cursor e teardown via DELETE.

function evento(n: number): Record<string, unknown> {
  return { codMsg: `RSUP10${n}`, idDda: `DDA${n}`, numCtrlOrig: `C${n}`, vlInf: 100.0 };
}

function servidor() {
  // Janela curta para testes: o timeout do long polling e configuravel
  return buildServer({ streamTimeoutMs: 40 });
}

async function poll(app: ReturnType<typeof buildServer>, url: string) {
  return app.inject({ method: "GET", url, headers: headersValidos() });
}

describe("stream out (Super Inteligente, 3.6)", () => {
  it("janela vazia: 204 com proximoToken e streamId nos headers", async () => {
    const app = servidor();
    const res = await poll(app, "/api/v1/out/boleto/PSP00001/transacoes/stream/start");
    expect(res.statusCode).toBe(204);
    expect(res.headers["proximotoken"]).toMatch(/^S/);
    expect(res.headers["streamid"]).toMatch(/^STREAM-/);
  });

  it("entrega em ordem de NSU e avanca o cursor pelo token", async () => {
    const app = servidor();
    app.store.eventos.publicar("boleto", "PSP00001", evento(1));
    app.store.eventos.publicar("boleto", "PSP00001", evento(2));
    const r1 = await poll(app, "/api/v1/out/boleto/PSP00001/transacoes/stream/start");
    expect(r1.statusCode).toBe(200);
    const corpo1 = r1.json();
    expect(corpo1.transacoes.map((t: { nsuId: string }) => t.nsuId)).toEqual(["1", "2"]);
    const token1 = r1.headers["proximotoken"] as string;

    app.store.eventos.publicar("boleto", "PSP00001", evento(3));
    const r2 = await poll(app, `/api/v1/out/boleto/PSP00001/transacoes/stream/${token1}`);
    expect(r2.statusCode).toBe(200);
    expect(r2.json().transacoes.map((t: { nsuId: string }) => t.nsuId)).toEqual(["3"]);
  });

  it("evento publicado DURANTE a janela resolve antes do timeout", async () => {
    const app = buildServer({ streamTimeoutMs: 2000 });
    const pendente = poll(app, "/api/v1/out/pix-dinamico/PSP00002/transacoes/stream/start");
    const inicio = Date.now();
    setTimeout(() => {
      app.store.eventos.publicar("pix-dinamico", "PSP00002", { codMsg: "RSUP201", txId: "t1", vlInf: 5.0 });
    }, 30);
    const res = await pendente;
    expect(res.statusCode).toBe(200);
    expect(Date.now() - inicio).toBeLessThan(1500);
  });

  it("retoma uma resposta perdida até a confirmação pelo próximo token", async () => {
    const app = servidor();
    const base = "/api/v1/out/boleto/PSP00001/transacoes/stream/";
    const token = (await poll(app, base + "start")).headers.proximotoken;
    app.store.eventos.publicar("boleto", "PSP00001", evento(1));
    const primeira = await poll(app, base + token);
    app.store.eventos.publicar("boleto", "PSP00001", evento(2));
    const repetida = await poll(app, base + token);
    expect(repetida.json()).toEqual(primeira.json());
    expect(repetida.headers.proximotoken).toBe(primeira.headers.proximotoken);
    const proxima = await poll(app, base + primeira.headers.proximotoken);
    expect(proxima.json().transacoes[0].nsuId).toBe("2");
    expect((await poll(app, base + token)).statusCode).toBe(422);
  });

  it("DELETE encerra o stream; poll seguinte responde 410", async () => {
    const app = servidor();
    const r1 = await poll(app, "/api/v1/out/boleto/PSP00001/transacoes/stream/start");
    const token = r1.headers["proximotoken"] as string;
    const del = await app.inject({
      method: "DELETE",
      url: `/api/v1/out/boleto/PSP00001/transacoes/stream/${token}`,
      headers: headersValidos(),
    });
    expect(del.statusCode).toBe(204);
    const depois = await poll(app, `/api/v1/out/boleto/PSP00001/transacoes/stream/${token}`);
    expect(depois.statusCode).toBe(410);
  });

  it("streams por arranjo/cnpjRaizPspRecDir sao independentes", async () => {
    const app = servidor();
    app.store.eventos.publicar("boleto", "PSPA0001", evento(1));
    const outro = await poll(app, "/api/v1/out/boleto/PSPB0002/transacoes/stream/start");
    expect(outro.statusCode).toBe(204);
  });
});

describe("modos retroativo com ledger de entregas (3.7, review-hard M3)", () => {
  async function entregarTudo(app: ReturnType<typeof buildServer>, qtde: number) {
    // publica e CONSOME via out-stream para alimentar o ledger de entregas
    for (let i = 1; i <= qtde; i++) app.store.eventos.publicar("boleto", "PSP00001", evento(i));
    const r = await poll(app, "/api/v1/out/boleto/PSP00001/transacoes/stream/start");
    return { streamId: r.headers["streamid"] as string, res: r };
  }

  it("modo 2 (nsuInicial+nsuFinal+streamId): so o que AQUELE stream entregou", async () => {
    const app = servidor();
    const { streamId } = await entregarTudo(app, 3);
    const res = await poll(
      app,
      `/api/v1/retroativo/boleto/PSP00001/transacoes/stream/start?nsuInicial=1&nsuFinal=2&streamId=${streamId}`,
    );
    expect(res.statusCode).toBe(200);
    expect(res.json().transacoes.map((t: { nsuId: string }) => t.nsuId)).toEqual(["1", "2"]);
  });

  it("modo 3 (stream encerrada): limitado ao entregue, nunca tail vivo", async () => {
    const app = servidor();
    const { streamId, res } = await entregarTudo(app, 2);
    const token = res.headers["proximotoken"] as string;
    await app.inject({
      method: "DELETE",
      url: `/api/v1/out/boleto/PSP00001/transacoes/stream/${token}`,
      headers: headersValidos(),
    });
    // eventos publicados DEPOIS do encerramento nao entram na consulta
    app.store.eventos.publicar("boleto", "PSP00001", evento(3));
    const retro = await poll(
      app,
      `/api/v1/retroativo/boleto/PSP00001/transacoes/stream/start?nsuInicial=1&streamId=${streamId}`,
    );
    expect(retro.statusCode).toBe(200);
    expect(retro.json().transacoes.map((t: { nsuId: string }) => t.nsuId)).toEqual(["1", "2"]);
  });

  it("streamId desconhecido: 422", async () => {
    const app = servidor();
    const res = await poll(
      app,
      "/api/v1/retroativo/boleto/PSP00001/transacoes/stream/start?nsuInicial=1&streamId=STREAM-999",
    );
    expect(res.statusCode).toBe(422);
  });

  it("sem streamId o teto e snapshot do entregue (nao inclui nao-entregues)", async () => {
    const app = servidor();
    await entregarTudo(app, 2);
    // 3o evento publicado mas NUNCA entregue por stream nenhum
    app.store.eventos.publicar("boleto", "PSP00001", evento(3));
    const res = await poll(
      app,
      "/api/v1/retroativo/boleto/PSP00001/transacoes/stream/start?nsuInicial=1",
    );
    expect(res.statusCode).toBe(200);
    expect(res.json().transacoes.map((t: { nsuId: string }) => t.nsuId)).toEqual(["1", "2"]);
  });

  it("nsuFinal nao numerico: 400", async () => {
    const app = servidor();
    const res = await poll(
      app,
      "/api/v1/retroativo/boleto/PSP00001/transacoes/stream/start?nsuInicial=1&nsuFinal=abc",
    );
    expect(res.statusCode).toBe(400);
  });

  it("reuso concorrente do mesmo token: exatamente um poll vence (claim atomico)", async () => {
    const app = servidor();
    app.store.eventos.publicar("boleto", "PSP00001", evento(1));
    const r1 = await poll(app, "/api/v1/out/boleto/PSP00001/transacoes/stream/start");
    const token = r1.headers["proximotoken"] as string;
    app.store.eventos.publicar("boleto", "PSP00001", evento(2));
    const [a, b] = await Promise.all([
      poll(app, `/api/v1/out/boleto/PSP00001/transacoes/stream/${token}`),
      poll(app, `/api/v1/out/boleto/PSP00001/transacoes/stream/${token}`),
    ]);
    const codes = [a.statusCode, b.statusCode].sort();
    expect(codes).toEqual([200, 422]);
  });

  it("DELETE durante poll em voo mata o stream (poll nao rotaciona)", async () => {
    const app = buildServer({ streamTimeoutMs: 400 });
    const r1 = await app.inject({
      method: "GET",
      url: "/api/v1/out/boleto/PSP00001/transacoes/stream/start",
      headers: headersValidos(),
    });
    const token = r1.headers["proximotoken"] as string;
    const emVoo = poll(app, `/api/v1/out/boleto/PSP00001/transacoes/stream/${token}`);
    await new Promise((r) => setTimeout(r, 50));
    const del = await app.inject({
      method: "DELETE",
      url: `/api/v1/out/boleto/PSP00001/transacoes/stream/${token}`,
      headers: headersValidos(),
    });
    expect(del.statusCode).toBe(204);
    const res = await emVoo;
    expect(res.statusCode).toBe(410);
  });

  it("streamId so vai no header do start do out-stream (spec)", async () => {
    const app = servidor();
    app.store.eventos.publicar("boleto", "PSP00001", evento(1));
    const r1 = await poll(app, "/api/v1/out/boleto/PSP00001/transacoes/stream/start");
    expect(r1.headers["streamid"]).toBeDefined();
    const token = r1.headers["proximotoken"] as string;
    app.store.eventos.publicar("boleto", "PSP00001", evento(2));
    const r2 = await poll(app, `/api/v1/out/boleto/PSP00001/transacoes/stream/${token}`);
    expect(r2.headers["streamid"]).toBeUndefined();
    const retro = await poll(app, "/api/v1/retroativo/boleto/PSP00001/transacoes/stream/start?nsuInicial=1");
    expect(retro.headers["streamid"]).toBeUndefined();
  });
});

describe("consulta retroativa (3.7)", () => {
  it("intervalo nsuInicial/nsuFinal entrega o recorte e depois 204 com token final", async () => {
    const app = servidor();
    for (let i = 1; i <= 4; i++) app.store.eventos.publicar("boleto", "PSP00001", evento(i));
    const semEntrega = await poll(app, "/api/v1/retroativo/boleto/PSP00001/transacoes/stream/start?nsuInicial=2&nsuFinal=3");
    expect(semEntrega.statusCode).toBe(204);
    await poll(app, "/api/v1/out/boleto/PSP00001/transacoes/stream/start");
    const r1 = await poll(
      app,
      "/api/v1/retroativo/boleto/PSP00001/transacoes/stream/start?nsuInicial=2&nsuFinal=3",
    );
    expect(r1.statusCode).toBe(200);
    expect(r1.json().transacoes.map((t: { nsuId: string }) => t.nsuId)).toEqual(["2", "3"]);
    const token = r1.headers["proximotoken"] as string;
    expect(token).toMatch(/^R/);

    const r2 = await poll(app, `/api/v1/retroativo/boleto/PSP00001/transacoes/stream/${token}`);
    expect(r2.statusCode).toBe(204);
    const tokenFinal = r2.headers["proximotoken"] as string;

    const del = await app.inject({
      method: "DELETE",
      url: `/api/v1/retroativo/boleto/PSP00001/transacoes/stream/${tokenFinal}`,
      headers: headersValidos(),
    });
    expect(del.statusCode).toBe(204);
    const depois = await poll(app, "/api/v1/retroativo/boleto/PSP00001/transacoes/stream/" + tokenFinal);
    expect(depois.statusCode).toBe(410);
  });

  it("nsuInicial ausente responde 400 (parametro obrigatorio do contrato)", async () => {
    const app = servidor();
    const res = await poll(app, "/api/v1/retroativo/boleto/PSP00001/transacoes/stream/start");
    expect(res.statusCode).toBe(400);
    expect(res.json().detail).toContain("nsuInicial");
  });

  it("retroativo nao espera a janela: 204 imediato sem eventos no recorte", async () => {
    const app = buildServer({ streamTimeoutMs: 5000 });
    const inicio = Date.now();
    const res = await poll(
      app,
      "/api/v1/retroativo/pix-dinamico/PSP00001/transacoes/stream/start?nsuInicial=1",
    );
    expect(res.statusCode).toBe(204);
    expect(Date.now() - inicio).toBeLessThan(1000);
  });
});

describe("isolamento, validade e retenção de streams", () => {
  const base = "/api/v1/out/boleto/12345678/transacoes/stream/";
  const retro = base.replace("/out/", "/retroativo/");

  it("impede GET e DELETE fora do escopo sem consumir o token", async () => {
    const app = buildServer({ streamTimeoutMs: 0 });
    const token = (await app.inject(base + "start")).headers.proximotoken;
    app.store.eventos.publicar("boleto", "12345678", evento(1));
    for (const url of [retro, base.replace("12345678", "87654321"), base.replace("boleto", "pix-dinamico")]) {
      for (const method of ["GET", "DELETE"] as const) {
        expect((await app.inject({ method, url: url + token })).statusCode).toBe(422);
      }
    }
    expect((await app.inject(base + token)).statusCode).toBe(200);
  });

  it("congela os NSUs da consulta e preserva dtHrDisp até 72h", async () => {
    let agora = 0;
    const app = buildServer({ streamTimeoutMs: 0, agoraMs: () => agora });
    const publicar = () => app.store.eventos.publicar("boleto", "12345678", evento(1));
    publicar();
    agora = 5000;
    const pagina = await app.inject(base + "start");
    const url = retro + "start?nsuInicial=1&nsuFinal=99";
    const snapshot = await app.inject(url);
    publicar();
    await app.inject(base + pagina.headers.proximotoken);
    expect((await app.inject(retro + snapshot.headers.proximotoken)).statusCode).toBe(204);
    agora = 72 * 3600_000 - 1;
    const antes = (await app.inject(url)).json().transacoes;
    expect(antes[0].dtHrDisp).toBe("1969-12-31T21:00:00-03:00");
    expect(antes).toHaveLength(2);
    agora++;
    expect((await app.inject(url)).json().transacoes[0].nsuId).toBe("2");
    agora += 5000;
    expect((await app.inject(url)).statusCode).toBe(204);
    expect(publicar().nsuId).toBe(3);
  });

  it("expira token e streamId após dois minutos de inatividade", async () => {
    let agora = 0;
    const app = buildServer({ streamTimeoutMs: 0, agoraMs: () => agora });
    const start = await app.inject(base + "start");
    const url = retro + "start?nsuInicial=1&streamId=" + start.headers.streamid;
    agora = 119_999;
    expect((await app.inject(url)).statusCode).toBe(204);
    const r = await app.inject(base + start.headers.proximotoken);
    expect(r.statusCode).toBe(204);
    agora += 120_000;
    expect((await app.inject(base + r.headers.proximotoken)).statusCode).toBe(410);
    expect((await app.inject(url)).statusCode).toBe(422);
    expect((await app.inject(base + "desconhecido")).statusCode).toBe(422);
  });

  it("valida raiz e NSUs como strings de até 19 dígitos", async () => {
    const app = buildServer({ streamTimeoutMs: 0 });
    expect((await app.inject(base.replace("12345678", "X") + "start")).statusCode).toBe(400);
    for (const url of [retro + "start", "/api/v1/moc/12345678/ocorrencias"]) {
      for (const valor of ["1e0", "1.0", "12345678901234567890", "1&nsuInicial=2"]) {
        expect((await app.inject(url + "?nsuInicial=" + valor)).statusCode).toBe(400);
      }
      expect((await app.inject(url + "?nsuInicial=9999999999999999999")).statusCode).toBe(204);
    }
    const intervalo = "?nsuInicial=9007199254740993&nsuFinal=9007199254740992";
    expect((await app.inject(retro + "start" + intervalo)).statusCode).toBe(400);
  });
});

it("limita a seis consultas out por PSP e libera as vagas ao responder", async () => {
  const app = servidor();
  const url = "/api/v1/out/boleto/PSP00001/transacoes/stream/start";
  const respostas = await Promise.all([
    ...Array.from({ length: 7 }, () => poll(app, url)),
    poll(app, url.replace("PSP00001", "PSP00002")),
  ]);
  expect(respostas.slice(0, 7).map(r => r.statusCode).sort()).toEqual([204, 204, 204, 204, 204, 204, 429]);
  expect(respostas[7]?.statusCode).toBe(204);
  expect((await poll(app, url)).statusCode).toBe(204);
  await app.close();
});
