// Abaixo de 2^46 reais o espaçamento entre números ainda é menor que um
// centavo. A representação decimal canônica evita o arredondamento de x * 100.
const LIMITE_REAIS = 2 ** 46;
export const LIMITE_CENTAVOS = BigInt(LIMITE_REAIS) * 100n;

export function valorMonetarioValido(valor: number): boolean {
  return valor >= 0 && valor < LIMITE_REAIS && /^\d+(?:\.\d{1,2})?$/.test(String(valor));
}

export function paraCentavos(valor: number): bigint {
  if (!valorMonetarioValido(valor)) {
    throw new RangeError("Valor fora da faixa ou com fração de centavo");
  }
  const [inteiro, fracao = ""] = String(valor).split(".");
  return BigInt(inteiro + fracao.padEnd(2, "0"));
}

export function emReais(centavos: bigint): number {
  const valor = Number(centavos) / 100;
  if (paraCentavos(valor) !== centavos) throw new RangeError("Perda de precisão monetária");
  return valor;
}
