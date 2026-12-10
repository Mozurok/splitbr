import { describe, expect, it } from "vitest";
import { COMPACTO, LARGO, VIAGEM, fracaoDaEstacao, quadroDaViagem, vertices, type Desenho } from "./mapa.js";

/** Pontos a cada 4 unidades ao longo de um caminho de segmentos retos. */
function amostras(caminho: string): [number, number][] {
  const v = vertices(caminho);
  const pts: [number, number][] = [];
  for (let i = 1; i < v.length; i++) {
    const [x0, y0] = v[i - 1];
    const [x1, y1] = v[i];
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4));
    for (let k = 0; k <= n; k++) pts.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
  }
  return pts;
}

const dentro = (p: [number, number], c: { x: number; y: number; w: number; h: number }, folga: number) =>
  p[0] > c.x - folga && p[0] < c.x + c.w + folga && p[1] > c.y - folga && p[1] < c.y + c.h + folga;

function caminhos(d: Desenho) {
  return [d.tronco, ...Object.values(d.ramos)];
}

describe("desenho do mapa", () => {
  for (const [nome, d] of [
    ["largo", LARGO],
    ["compacto", COMPACTO],
  ] as const) {
    it(`${nome}: so usa angulos de 0, 45 e 90 graus`, () => {
      for (const c of caminhos(d)) {
        const v = vertices(c);
        for (let i = 1; i < v.length; i++) {
          const dx = Math.abs(v[i][0] - v[i - 1][0]);
          const dy = Math.abs(v[i][1] - v[i - 1][1]);
          expect(dx === 0 || dy === 0 || dx === dy, `${c} segmento ${i}`).toBe(true);
        }
      }
    });

    it(`${nome}: nenhuma linha passa por cima das pilulas`, () => {
      const pilulas = [d.origem, ...Object.values(d.terminais)];
      for (const c of caminhos(d))
        for (const p of amostras(c)) for (const pil of pilulas) expect(dentro(p, pil, d.traco / 2), `${c} em ${p}`).toBe(false);
    });

    it(`${nome}: nenhuma linha passa pelo nome dos terminais`, () => {
      for (const r of ["cbs", "ibs"] as const) {
        const t = d.terminais[r];
        const rotulo = { x: t.x + t.h * 0.42, y: t.y - 26, w: 140, h: 20 };
        for (const c of caminhos(d)) for (const p of amostras(c)) expect(dentro(p, rotulo, d.traco / 2), `${r}: ${c} em ${p}`).toBe(false);
      }
    });

    it(`${nome}: as estacoes ficam no tronco, em ordem`, () => {
      const f = d.estacoes.map((e) => fracaoDaEstacao(d, e.y));
      for (const x of f) expect(x).toBeGreaterThan(0), expect(x).toBeLessThan(1);
      expect([...f].sort()).toEqual(f);
    });
  }

  it("largo: nenhuma linha atravessa o cartucho do titulo", () => {
    for (const c of caminhos(LARGO))
      for (const p of amostras(c)) expect(dentro(p, LARGO.cartucho!, LARGO.traco / 2 + 8), `${c} em ${p}`).toBe(false);
  });
});

describe("viagem", () => {
  it("o trem desce o tronco e so depois se divide", () => {
    const meio = quadroDaViagem(VIAGEM.tronco / 2);
    expect(meio.tronco).toBeGreaterThan(0);
    expect(meio.tronco).toBeLessThan(1);
    expect(meio.ramos).toEqual({ cbs: 0, ibs: 0, voce: 0 });
  });

  it("cada ramo chega no seu tempo e a viagem termina com os tres", () => {
    const saida = VIAGEM.tronco + VIAGEM.pausa;
    const q = quadroDaViagem(saida + VIAGEM.ramo.voce);
    expect(q.chegou.voce).toBe(true);
    expect(q.chegou.cbs).toBe(false);
    expect(q.fim).toBe(false);
    expect(quadroDaViagem(saida + Math.max(...Object.values(VIAGEM.ramo))).fim).toBe(true);
  });

  it("o progresso nunca passa de 0 a 1", () => {
    for (let t = -500; t < 6000; t += 37) {
      const q = quadroDaViagem(t);
      for (const p of [q.tronco, ...Object.values(q.ramos)]) {
        expect(p).toBeGreaterThanOrEqual(0);
        expect(p).toBeLessThanOrEqual(1);
      }
    }
  });
});
