import { describe, expect, it } from "vitest";
import { lerValorEmCentavos, liquidarBoleto2026 } from "./boleto.js";
import { BOLETOS_DE_EXEMPLO } from "./mapa.js";

describe("lerValorEmCentavos", () => {
  it.each([
    ["1.000,00", 100_000],
    ["R$ 1.000,00", 100_000],
    ["1000,5", 100_050],
    ["1.000", 100_000],
    ["1.000.000,00", 100_000_000],
    ["10.5", 1_050],
    ["10.50", 1_050],
    ["1000.50", 100_050],
    ["1.000.50", 100_050],
    ["0,01", 1],
    [" 87,35 ", 8_735],
  ])("%s vira %i centavos", (texto, centavos) => {
    expect(lerValorEmCentavos(texto)).toBe(centavos);
  });

  it.each(["", "0", "0,00", "abc", "1,000.50", "1.0000", "10,", "1.000.000,01", "-5"])("%s é inválido", (texto) => {
    expect(lerValorEmCentavos(texto)).toBeNull();
  });
});

describe("liquidarBoleto2026", () => {
  it("o boleto de R$ 1.000,00 sai 9,00 / 1,00 / 990,00", () => {
    expect(liquidarBoleto2026(100_000)).toMatchObject({
      cbsCentavos: 900,
      ibsCentavos: 100,
      sobrouParaEmpresaCentavos: 99_000,
    });
  });

  it("trunca ao centavo, como a legenda da nota diz", () => {
    expect(liquidarBoleto2026(24_990)).toMatchObject({ cbsCentavos: 224, ibsCentavos: 24 });
    expect(liquidarBoleto2026(8_735)).toMatchObject({ cbsCentavos: 78, ibsCentavos: 8 });
  });

  it.each(BOLETOS_DE_EXEMPLO)("as partes de %i somam o total", (c) => {
    const r = liquidarBoleto2026(c);
    expect(r.cbsCentavos + r.ibsCentavos + r.sobrouParaEmpresaCentavos).toBe(c);
  });
});
