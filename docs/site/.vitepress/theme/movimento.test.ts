import { describe, expect, it } from "vitest";
import { desacelerar, valorNaContagem } from "./movimento.js";

describe("contagem", () => {
  it("desacelera de 0 a 1 e satura fora do intervalo", () => {
    expect(desacelerar(-1)).toBe(0);
    expect(desacelerar(0)).toBe(0);
    expect(desacelerar(1)).toBe(1);
    expect(desacelerar(2)).toBe(1);
    expect(desacelerar(0.5)).toBeGreaterThan(0.5);
  });

  it("respeita o atraso e chega exato ao alvo", () => {
    expect(valorNaContagem(0, 900, 50, 100, 400)).toBe(0);
    expect(valorNaContagem(0, 900, 500, 100, 400)).toBe(900);
    expect(valorNaContagem(1000, 0, 9999, 0, 400)).toBe(0);
  });
});
