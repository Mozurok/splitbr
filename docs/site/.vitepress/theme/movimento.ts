/**
 * Movimento do tema "pregao".
 *
 * Referencias: os paineis de cotacao de placas (Solari), que giram cada
 * caractere ate parar no valor; a contagem em sequencia do Balatro, em que
 * cada parcela soma na hora em que entra; e o splitter do Factorio, uma
 * esteira que se divide em faixas. Tudo aqui e opcional: a pagina nasce com
 * os valores finais no HTML e o movimento so roda no navegador, sem
 * prefers-reduced-motion.
 */

export const movimentoReduzido = (): boolean =>
  typeof window === "undefined" || (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true);

const DIGITOS = "0123456789";
const MAIUSCULAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const MINUSCULAS = MAIUSCULAS.toLowerCase();

/**
 * Quadros de uma placa: as `voltas` placas anteriores ao caractere final, na
 * ordem do tambor, e por ultimo o proprio caractere. Pontuacao nao gira.
 * Digito gira entre digitos e letra entre letras, para a largura nao pular.
 */
export function quadrosDaPlaca(final: string, voltas: number): string[] {
  const tambor = DIGITOS.includes(final)
    ? DIGITOS
    : MAIUSCULAS.includes(final)
      ? MAIUSCULAS
      : MINUSCULAS.includes(final)
        ? MINUSCULAS
        : "";
  if (!tambor || voltas <= 0) return [final];
  const fim = tambor.indexOf(final);
  const quadros: string[] = [];
  for (let k = voltas; k >= 1; k--) quadros.push(tambor[(fim - k + tambor.length * 8) % tambor.length]);
  quadros.push(final);
  return quadros;
}

/** Desaceleracao das chegadas (a mesma curva de --ease-out). */
export const desacelerar = (p: number): number => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3);

/** Valor de uma contagem no instante `t` (ms), com atraso e duracao. Inteiro, em centavos. */
export function valorNaContagem(de: number, ate: number, t: number, atraso: number, duracao: number): number {
  return Math.round(de + (ate - de) * desacelerar((t - atraso) / duracao));
}

/**
 * Chama `entrou` uma vez, quando o elemento aparece na tela. Devolve false
 * se o elemento ja esta visivel (ou nao ha IntersectionObserver), para quem
 * chama decidir nao armar a animacao.
 */
export function aoEntrarNaTela(el: Element, entrou: () => void, limiar = 0.35): (() => void) | false {
  if (typeof IntersectionObserver === "undefined") return false;
  const caixa = el.getBoundingClientRect();
  if (caixa.top < window.innerHeight * 0.9 && caixa.bottom > 0) return false;
  const obs = new IntersectionObserver(
    (entradas) => {
      if (entradas.some((e) => e.isIntersecting)) {
        obs.disconnect();
        entrou();
      }
    },
    { threshold: limiar },
  );
  obs.observe(el);
  return () => obs.disconnect();
}
