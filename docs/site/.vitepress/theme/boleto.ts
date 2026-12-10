/**
 * O boleto de exemplo da pagina inicial, num lugar so: o mapa do hero
 * (MapaLinha.vue) e a nota da Liquidacao (Inicio.vue) usam as mesmas contas.
 *
 * CBS e IBS sao as aliquotas de teste de 2026 (0,9% e 0,1%), truncadas ao
 * centavo. A NT 2025.002 aceita diferenca de R$ 0,01 em vCBS e vIBS, entao o
 * truncamento e uma escolha valida, mas e escolha do site: quem calcula a
 * segregacao e a calcularSegregacao() publicada no @splitbr/client.
 */
import { calcularSplit, type ResultadoSplit } from "./demo/engine.js";

export const MAX_CENTAVOS = 100_000_000;

/** CBS e IBS informados para um boleto pago inteiro em 2026, ja segregados. */
export function liquidarBoleto2026(centavos: number): ResultadoSplit {
  return calcularSplit({
    valorNotaCentavos: centavos,
    valorPagoCentavos: centavos,
    cbsInformadoCentavos: Math.floor((centavos * 9) / 1000),
    ibsInformadoCentavos: Math.floor(centavos / 1000),
  });
}

/**
 * Le o valor digitado no campo do boleto. Aceita o formato brasileiro
 * ("1.000,50") e, sem virgula, um ponto seguido de 1 ou 2 digitos no fim como
 * separador decimal ("10.5", "1000.50"), que e o que o teclado numerico de um
 * celular em ingles oferece. Ponto seguido de 3 digitos e milhar ("1.000").
 * Devolve null para o que nao for um valor entre R$ 0,01 e R$ 1.000.000,00.
 */
export function lerValorEmCentavos(texto: string): number | null {
  let limpo = texto.trim().replace(/^R\$\s*/, "");
  if (!limpo.includes(",") && /\.\d{1,2}$/.test(limpo)) {
    const ponto = limpo.lastIndexOf(".");
    limpo = `${limpo.slice(0, ponto).replace(/\./g, "")},${limpo.slice(ponto + 1)}`;
  }
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(limpo)) return null;
  const [reais, cent = ""] = limpo.replace(/\./g, "").split(",");
  const c = Number(reais) * 100 + Number(cent.padEnd(2, "0"));
  return c >= 1 && c <= MAX_CENTAVOS ? c : null;
}
