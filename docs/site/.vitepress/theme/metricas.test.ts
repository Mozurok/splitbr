import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Vars = { path: string; title?: string; event?: boolean };

// O modulo guarda estado (fila, ultima pagina): cada teste carrega uma copia nova.
async function carregar(host: string, pathname = "/splitbr/") {
  vi.resetModules();
  vi.stubGlobal("location", { host, pathname, search: "" });
  return import("./metricas.js");
}

function instalarGoatCounter() {
  const enviados: Vars[] = [];
  vi.stubGlobal("goatcounter", { count: (v: Vars) => enviados.push(v) });
  return enviados;
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("metricas", () => {
  it("conta a página no site publicado", async () => {
    const enviados = instalarGoatCounter();
    const m = await carregar("mozurok.github.io", "/splitbr/tutorial");
    m.contarPagina();
    expect(enviados).toEqual([{ path: "/splitbr/tutorial" }]);
  });

  it("não conta fora do site publicado (preview, ngrok, testes)", async () => {
    const enviados = instalarGoatCounter();
    for (const host of ["localhost:4179", "abc.ngrok-free.app"]) {
      const m = await carregar(host);
      m.contarPagina();
      m.contarEvento("copiou-npx-mock");
    }
    expect(enviados).toEqual([]);
  });

  it("não conta a mesma página duas vezes seguidas", async () => {
    const enviados = instalarGoatCounter();
    const m = await carregar("mozurok.github.io", "/splitbr/");
    m.contarPagina();
    m.contarPagina();
    (location as { pathname: string }).pathname = "/splitbr/novidades";
    m.contarPagina();
    expect(enviados.map((v) => v.path)).toEqual(["/splitbr/", "/splitbr/novidades"]);
  });

  it("junta /pagina e /pagina.html numa linha só", async () => {
    const m = await carregar("mozurok.github.io");
    expect(m.caminhoDaPagina("/splitbr/tutorial.html")).toBe("/splitbr/tutorial");
    expect(m.caminhoDaPagina("/splitbr/tutorial")).toBe("/splitbr/tutorial");
    expect(m.caminhoDaPagina("/splitbr/index.html")).toBe("/splitbr/");
    expect(m.caminhoDaPagina("/splitbr/referencia/index.html")).toBe("/splitbr/referencia/");
    expect(m.caminhoDaPagina("/splitbr/")).toBe("/splitbr/");
  });

  it("evento vai com event: true e nome sem barra", async () => {
    const enviados = instalarGoatCounter();
    const m = await carregar("mozurok.github.io");
    m.contarEvento("copiou-npx-mock", "Copiou o npx @splitbr/mock");
    expect(enviados).toEqual([{ path: "copiou-npx-mock", title: "Copiou o npx @splitbr/mock", event: true }]);
    expect(enviados[0].path.startsWith("/")).toBe(false);
  });

  it("guarda o que chega antes do script e envia quando ele carrega", async () => {
    const m = await carregar("mozurok.github.io");
    m.contarPagina();
    m.contarEvento("demo-ate-o-fim");
    vi.advanceTimersByTime(300);
    const enviados = instalarGoatCounter();
    vi.advanceTimersByTime(100);
    expect(enviados.map((v) => v.path)).toEqual(["/splitbr/", "demo-ate-o-fim"]);
  });

  it("desiste em silêncio se o script nunca carregar (bloqueador)", async () => {
    const m = await carregar("mozurok.github.io");
    m.contarPagina();
    vi.advanceTimersByTime(10_100);
    const enviados = instalarGoatCounter();
    vi.advanceTimersByTime(1_000);
    expect(enviados).toEqual([]);
  });
});
