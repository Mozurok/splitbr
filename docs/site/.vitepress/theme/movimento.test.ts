import { describe, expect, it } from "vitest";
import { desacelerar, quadrosDaPlaca, valorNaContagem } from "./movimento.js";

describe("quadrosDaPlaca", () => {
  it("termina sempre no caractere final", () => {
    for (const c of "v1.1.1V0074") expect(quadrosDaPlaca(c, 5).at(-1)).toBe(c);
  });

  it("gira pelo tambor certo, na ordem", () => {
    expect(quadrosDaPlaca("3", 3)).toEqual(["0", "1", "2", "3"]);
    expect(quadrosDaPlaca("1", 3)).toEqual(["8", "9", "0", "1"]);
    expect(quadrosDaPlaca("V", 2)).toEqual(["T", "U", "V"]);
    expect(quadrosDaPlaca("v", 1)).toEqual(["u", "v"]);
  });

  it("nao gira pontuacao nem com zero voltas", () => {
    expect(quadrosDaPlaca(".", 6)).toEqual(["."]);
    expect(quadrosDaPlaca("7", 0)).toEqual(["7"]);
  });
});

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
