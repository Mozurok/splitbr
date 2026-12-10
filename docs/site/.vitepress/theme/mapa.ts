/**
 * Geometria e horarios do mapa da pagina inicial (tema "linha", 2026-12-09).
 *
 * O pagamento e uma linha de metro: desce pelo tronco (grafite), passa pelas
 * estacoes da venda e se divide em tres na baldeacao Liquidacao. A CBS segue
 * pela linha amarela ate a Uniao, o IBS pela azul ate estados e municipios, e
 * o resto continua reto pela verde, que vira o eixo da pagina. Referencias: o
 * diagrama do metro de Sao Paulo e o jogo Mini Metro (linhas grossas, angulos
 * de 45 e 90 graus, estacao branca de contorno escuro).
 *
 * Ha dois desenhos: o largo (a partir de 1024px, viewBox 1200x600) e o
 * compacto (viewBox 400x420). Os dois saem daqui para o componente e para os
 * testes, que conferem que nenhuma linha passa por cima do cartucho do titulo.
 */

export type Ramo = "cbs" | "ibs" | "voce";

export interface Pilula {
  /** Canto superior esquerdo e tamanho, em unidades do viewBox. */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Desenho {
  w: number;
  h: number;
  /** Espessura das linhas. */
  traco: number;
  /** Do topo ate o centro da baldeacao. */
  tronco: string;
  ramos: Record<Ramo, string>;
  /** Estacoes do tronco, com o rotulo a direita. Distancia ao longo do tronco = y + folga do topo. */
  estacoes: readonly { nome: string; y: number }[];
  eixoX: number;
  baldeacao: { x: number; y: number; w: number; h: number; rotuloY: number };
  origem: Pilula;
  terminais: Record<Ramo, Pilula>;
  /** Regiao livre para o titulo (so no largo, onde ele fica sobre o mapa). */
  cartucho?: { x: number; y: number; w: number; h: number };
}

const TOPO = -12;

export const LARGO: Desenho = {
  w: 1200,
  h: 600,
  traco: 12,
  eixoX: 48,
  tronco: `M48,${TOPO} V430`,
  ramos: {
    cbs: "M48,420 H860 L1000,280 H1016",
    ibs: "M48,440 H900 L960,380 H1016",
    voce: "M48,430 V600",
  },
  estacoes: [
    { nome: "Nota emitida", y: 200 },
    { nome: "Pagamento", y: 300 },
  ],
  baldeacao: { x: 28, y: 404, w: 40, h: 52, rotuloY: 392 },
  origem: { x: 72, y: 66, w: 172, h: 52 },
  terminais: {
    cbs: { x: 1028, y: 254, w: 172, h: 52 },
    ibs: { x: 1028, y: 354, w: 172, h: 52 },
    voce: { x: 72, y: 500, w: 196, h: 60 },
  },
  cartucho: { x: 260, y: 16, w: 580, h: 344 },
};

export const COMPACTO: Desenho = {
  w: 400,
  h: 420,
  traco: 10,
  eixoX: 28,
  tronco: `M28,${TOPO} V272`,
  ramos: {
    cbs: "M28,262 H110 L210,162 H218",
    ibs: "M28,282 H180 L216,246 H218",
    voce: "M28,272 V420",
  },
  estacoes: [
    { nome: "Nota emitida", y: 130 },
    { nome: "Pagamento", y: 196 },
  ],
  baldeacao: { x: 10, y: 246, w: 36, h: 52, rotuloY: 236 },
  origem: { x: 48, y: 30, w: 160, h: 48 },
  terminais: {
    cbs: { x: 230, y: 138, w: 158, h: 48 },
    ibs: { x: 230, y: 222, w: 158, h: 48 },
    voce: { x: 48, y: 330, w: 184, h: 54 },
  },
};

/** Fracao do tronco em que o trem passa pela estacao de altura `y`. */
export const fracaoDaEstacao = (d: Desenho, y: number): number => {
  const fim = Number(/V(-?\d+)/.exec(d.tronco)?.[1] ?? d.h);
  return (y - TOPO) / (fim - TOPO);
};

/** Pontos (x, y) por onde um caminho de segmentos retos passa, para testes. */
export function vertices(caminho: string): [number, number][] {
  const pts: [number, number][] = [];
  let x = 0;
  let y = 0;
  for (const [, cmd, args] of caminho.matchAll(/([MLHV])\s*([-\d.,\s]+)/g)) {
    const n = args.split(/[\s,]+/).filter(Boolean).map(Number);
    if (cmd === "M" || cmd === "L") [x, y] = n;
    else if (cmd === "H") x = n[0];
    else y = n[0];
    pts.push([x, y]);
  }
  return pts;
}

/** Horarios da viagem, em ms. */
export const VIAGEM = {
  /** Descida pelo tronco ate a baldeacao. */
  tronco: 1500,
  /** Parada na baldeacao, quando o trem se divide. */
  pausa: 280,
  /** Cada ramo ate o terminal. */
  ramo: { voce: 900, cbs: 1500, ibs: 1500 } as Record<Ramo, number>,
  /** Contagem do valor ao chegar. */
  conta: 420,
};

const limitar = (p: number) => Math.min(1, Math.max(0, p));
/** Arranca e freia, como um trem entre estacoes. */
export const arrancarEFrear = (p: number): number => {
  const q = limitar(p);
  return q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
};
const frear = (p: number) => 1 - Math.pow(1 - limitar(p), 3);

export interface Quadro {
  /** Progresso do trem no tronco, 0 a 1. Some quando chega. */
  tronco: number;
  /** Progresso de cada trem nos ramos, 0 a 1. */
  ramos: Record<Ramo, number>;
  /** Ramos cujo trem ja chegou ao terminal. */
  chegou: Record<Ramo, boolean>;
  fim: boolean;
}

/** Onde cada trem esta no instante `t` (ms desde a partida). */
export function quadroDaViagem(t: number): Quadro {
  const saida = VIAGEM.tronco + VIAGEM.pausa;
  const r = (ramo: Ramo) => frear((t - saida) / VIAGEM.ramo[ramo]);
  const ramos = { cbs: r("cbs"), ibs: r("ibs"), voce: r("voce") };
  const chegou = { cbs: ramos.cbs >= 1, ibs: ramos.ibs >= 1, voce: ramos.voce >= 1 };
  return {
    tronco: arrancarEFrear(t / VIAGEM.tronco),
    ramos,
    chegou,
    fim: chegou.cbs && chegou.ibs && chegou.voce,
  };
}

/** Valores de exemplo para "Passar outro boleto", em centavos; o primeiro e o da pagina. */
export const BOLETOS_DE_EXEMPLO = [100_000, 24_990, 1_250_000, 8_735, 432_150] as const;
