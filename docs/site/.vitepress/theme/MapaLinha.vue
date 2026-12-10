<script setup lang="ts">
/**
 * O mapa do hero (tema "linha", 2026-12-09): um boleto desce o tronco como um
 * trem, se divide na baldeacao Liquidacao e chega a tres terminais, que contam
 * o valor quando o trem encosta. Cada linha se enche de cor atras do trem.
 * Depois da viagem, trens pequenos circulam (SMIL), com botao para pausar e
 * pausa automatica fora da tela. "Passar outro boleto" refaz a viagem com
 * outro valor e conta quantos boletos passaram nesta visita. Com os trens
 * pausados, ele mostra o boleto novo ja liquidado, sem viagem; pausar no meio
 * de uma viagem a termina na hora.
 *
 * Sem JS ou com prefers-reduced-motion, o mapa nasce no estado final: linhas
 * cheias, valores certos e nenhum trem. Os valores saem de boleto.ts (o mesmo
 * da nota da Liquidacao). Geometria em mapa.ts.
 */
import { computed, onBeforeUnmount, onMounted, reactive, ref } from "vue";
import { liquidarBoleto2026 } from "./boleto.js";
import { formatarBRL } from "./demo/engine.js";
import { BOLETOS_DE_EXEMPLO, COMPACTO, LARGO, VIAGEM, fracaoDaEstacao, quadroDaViagem, type Desenho, type Ramo } from "./mapa.js";
import { movimentoReduzido, valorNaContagem } from "./movimento.js";

const RAMOS: readonly Ramo[] = ["cbs", "ibs", "voce"];
const desenhos = [
  { id: "largo", d: LARGO },
  { id: "compacto", d: COMPACTO },
] as const;

const valor = ref<number>(BOLETOS_DE_EXEMPLO[0]);
const passados = ref(1);
const split = computed(() => liquidarBoleto2026(valor.value));
const alvo = computed<Record<Ramo, number>>(() => ({
  cbs: split.value.cbsCentavos,
  ibs: split.value.ibsCentavos,
  voce: split.value.sobrouParaEmpresaCentavos,
}));
const brl = (c: number) => formatarBRL(c).replace(" ", " ");

/** Valores na tela; durante a viagem, contam a partir de zero. */
const exib = reactive<Record<Ramo, number>>({ ...alvo.value });
const viajando = ref(false);
const chegou = reactive<Record<Ramo, boolean>>({ cbs: true, ibs: true, voce: true });
const passou = ref(new Set<string>());

const terminal: Record<Ramo, { destino: string; imposto?: string }> = {
  cbs: { destino: "União", imposto: "CBS" },
  ibs: { destino: "Estados e municípios", imposto: "IBS" },
  voce: { destino: "Você recebe" },
};

const resumo = computed(
  () =>
    `Um boleto de ${brl(valor.value)} pago pelo cliente se divide na Liquidação: ${brl(alvo.value.cbs)} de CBS vão para a União, ${brl(alvo.value.ibs)} de IBS para estados e municípios e ${brl(alvo.value.voce)} para você.`,
);

// Viagem
const raiz = ref<HTMLElement>();
let quadro = 0;
function svgVisivel(): SVGSVGElement | undefined {
  return [...(raiz.value?.querySelectorAll<SVGSVGElement>("svg.pg-mapa-svg") ?? [])].find(
    (s) => s.getBoundingClientRect().width > 0,
  );
}
function posicionar(svg: SVGSVGElement, nome: string, p: number, visivel: boolean) {
  const trilho = svg.querySelector<SVGPathElement>(`[data-cheio="${nome}"]`);
  const trem = svg.querySelector<SVGGElement>(`[data-trem="${nome}"]`);
  if (!trilho || !trem) return;
  trilho.style.strokeDashoffset = String(1 - p);
  trem.style.opacity = visivel ? "1" : "0";
  if (!visivel) return;
  const total = trilho.getTotalLength();
  const a = trilho.getPointAtLength(Math.max(0, p * total - 1));
  const b = trilho.getPointAtLength(Math.min(total, p * total + 1));
  const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  trem.setAttribute("transform", `translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2})`);
  trem.querySelector(".corpo")?.setAttribute("transform", `rotate(${ang})`);
}
function limparTrilhos() {
  raiz.value?.querySelectorAll<SVGPathElement>("[data-cheio]").forEach((p) => (p.style.strokeDashoffset = ""));
}

/** Termina a viagem em curso na hora (pausa no meio dela). */
let terminarViagem: (() => void) | undefined;

function partir() {
  cancelAnimationFrame(quadro);
  terminarViagem = undefined;
  const svg = svgVisivel();
  if (movimentoReduzido() || !svg) {
    Object.assign(exib, alvo.value);
    return;
  }
  const d = svg.dataset.desenho === "compacto" ? COMPACTO : LARGO;
  const fracoes = d.estacoes.map((e) => ({ nome: e.nome, f: fracaoDaEstacao(d, e.y) }));
  const saida = VIAGEM.tronco + VIAGEM.pausa;
  const ultimo = saida + Math.max(...RAMOS.map((r) => VIAGEM.ramo[r])) + VIAGEM.conta;
  const alvos = { ...alvo.value };
  const terminar = () => {
    cancelAnimationFrame(quadro);
    terminarViagem = undefined;
    Object.assign(exib, alvos);
    RAMOS.forEach((r) => (chegou[r] = true));
    passou.value = new Set([...fracoes.map((e) => e.nome), "Liquidação"]);
    svg.querySelectorAll<SVGGElement>("[data-trem]").forEach((t) => (t.style.opacity = "0"));
    viajando.value = false;
    limparTrilhos();
    circular();
  };
  if (pausado.value) {
    terminar();
    return;
  }
  // Os trens pequenos somem durante a viagem: as linhas estao vazias.
  circulando.value = false;
  terminarViagem = terminar;
  viajando.value = true;
  passou.value = new Set();
  RAMOS.forEach((r) => ((chegou[r] = false), (exib[r] = 0)));
  const t0 = performance.now();
  const passo = (agora: number) => {
    const t = agora - t0;
    const q = quadroDaViagem(t);
    posicionar(svg, "tronco", q.tronco, q.tronco < 1);
    for (const r of RAMOS) {
      posicionar(svg, r, q.ramos[r], t > saida && !q.chegou[r]);
      chegou[r] = q.chegou[r];
      exib[r] = valorNaContagem(0, alvos[r], t, saida + VIAGEM.ramo[r], VIAGEM.conta);
    }
    const novas = fracoes.filter((e) => q.tronco >= e.f).map((e) => e.nome);
    if (q.tronco >= 1) novas.push("Liquidação");
    if (novas.length !== passou.value.size) passou.value = new Set(novas);
    if (t < ultimo) quadro = requestAnimationFrame(passo);
    else terminar();
  };
  quadro = requestAnimationFrame(passo);
}

let indice = 0;
function outroBoleto() {
  indice = (indice + 1) % BOLETOS_DE_EXEMPLO.length;
  valor.value = BOLETOS_DE_EXEMPLO[indice];
  passados.value += 1;
  partir();
}

// Circulacao: trens pequenos depois da viagem, pausaveis.
const circulando = ref(false);
const pausado = ref(false);
let naTela = true;
function aplicarPausa() {
  raiz.value?.querySelectorAll<SVGSVGElement>("svg.pg-mapa-svg").forEach((s) => {
    if (pausado.value || !naTela) s.pauseAnimations();
    else s.unpauseAnimations();
  });
}
function circular() {
  if (movimentoReduzido()) return;
  circulando.value = true;
  requestAnimationFrame(aplicarPausa);
}
function alternarPausa() {
  pausado.value = !pausado.value;
  if (pausado.value) terminarViagem?.();
  aplicarPausa();
}

const comScript = ref(false);
let obs: IntersectionObserver | undefined;
onMounted(() => {
  comScript.value = true;
  if (movimentoReduzido()) return;
  partir();
  if (typeof IntersectionObserver !== "undefined" && raiz.value) {
    obs = new IntersectionObserver(([e]) => {
      naTela = e.isIntersecting;
      aplicarPausa();
    });
    obs.observe(raiz.value);
  }
});
onBeforeUnmount(() => {
  cancelAnimationFrame(quadro);
  obs?.disconnect();
});

/** Circulacao: quantos trens por linha e quanto dura uma volta (ms por unidade de comprimento). */
const circuito = (d: Desenho) => [
  { linha: "tronco", trens: 2, dur: d === LARGO ? 7 : 6 },
  { linha: "cbs", trens: 2, dur: d === LARGO ? 9 : 7 },
  { linha: "ibs", trens: 2, dur: d === LARGO ? 10 : 7.5 },
  { linha: "voce", trens: 1, dur: d === LARGO ? 4 : 3.5 },
];
const caminho = (d: Desenho, linha: string) => (linha === "tronco" ? d.tronco : d.ramos[linha as Ramo]);

/** O valor que cada trem leva: o boleto inteiro no tronco, a parcela em cada ramo. */
const valorDoTrem = (linha: string) => (linha === "tronco" ? valor.value : alvo.value[linha as Ramo]);
/** A etiqueta do trem: ao lado nas linhas verticais, por cima nas que correm para a direita. */
function etiqueta(d: Desenho, linha: string) {
  const fonte = d.traco * 1.25;
  const h = fonte * 1.9;
  const w = brl(valorDoTrem(linha)).length * fonte * 0.62 + fonte * 1.4;
  const vertical = linha === "tronco" || linha === "voce";
  const x = vertical ? d.traco * 1.6 : -w / 2;
  const y = vertical ? -h / 2 : -d.traco * 1.3 - h;
  return { x, y, w, h, fonte, tx: x + w / 2, ty: y + h / 2 };
}
</script>

<template>
  <div ref="raiz" class="pg-mapa" :data-js="comScript || null" :class="{ viajando }">
    <div class="pg-cartucho">
      <slot />
    </div>

    <p class="visually-hidden" aria-live="polite">{{ resumo }}</p>

    <svg
      v-for="{ id, d } in desenhos"
      :key="id"
      class="pg-mapa-svg"
      :class="`pg-mapa-${id}`"
      :data-desenho="id"
      :viewBox="`0 0 ${d.w} ${d.h}`"
      aria-hidden="true"
      focusable="false"
    >
      <g class="trilhos" :style="{ '--traco': d.traco }">
        <template v-for="linha in ['tronco', 'cbs', 'ibs', 'voce']" :key="linha">
          <path :id="`pg-${id}-${linha}`" class="trilho" :class="linha" :d="caminho(d, linha)" />
          <path class="cheio" :class="linha" :data-cheio="linha" :d="caminho(d, linha)" pathLength="1" />
        </template>
      </g>

      <g v-if="circulando" class="circulacao">
        <template v-for="c in circuito(d)" :key="c.linha">
          <g v-for="n in c.trens" :key="n" class="vagao" :class="c.linha">
            <rect :x="-d.traco * 1.1" :y="-d.traco * 0.5" :width="d.traco * 2.2" :height="d.traco" :rx="d.traco / 2" />
            <animateMotion
              :dur="`${c.dur}s`"
              :begin="`${(-c.dur * (n - 1)) / c.trens}s`"
              repeatCount="indefinite"
              rotate="auto"
            >
              <mpath :href="`#pg-${id}-${c.linha}`" />
            </animateMotion>
          </g>
        </template>
      </g>

      <g class="trens">
        <g v-for="linha in ['tronco', 'cbs', 'ibs', 'voce']" :key="linha" class="trem" :class="linha" :data-trem="linha">
          <rect class="corpo" :x="-d.traco * 2.2" :y="-d.traco * 0.85" :width="d.traco * 4.4" :height="d.traco * 1.7" :rx="d.traco * 0.85" />
          <g v-for="e in [etiqueta(d, linha)]" :key="linha" class="etiqueta">
            <rect :x="e.x" :y="e.y" :width="e.w" :height="e.h" :rx="e.h / 2" />
            <text :x="e.tx" :y="e.ty" dy="0.35em" text-anchor="middle" :style="{ fontSize: `${e.fonte}px` }">
              {{ brl(valorDoTrem(linha)) }}
            </text>
          </g>
        </g>
      </g>

      <g class="estacoes">
        <g class="estacao origem">
          <circle :cx="d.eixoX" :cy="d.origem.y + d.origem.h / 2" :r="d.traco * 0.8" />
        </g>
        <g v-for="e in d.estacoes" :key="e.nome" class="estacao" :class="{ passou: passou.has(e.nome) }">
          <circle :cx="d.eixoX" :cy="e.y" :r="d.traco * 0.8" />
          <text :x="d.eixoX + d.traco * 2" :y="e.y" dy="0.35em">{{ e.nome }}</text>
        </g>
        <g class="estacao baldeacao" :class="{ passou: passou.has('Liquidação') }">
          <rect :x="d.baldeacao.x" :y="d.baldeacao.y" :width="d.baldeacao.w" :height="d.baldeacao.h" :rx="d.baldeacao.w / 2" />
          <text class="forte" :x="d.eixoX + d.traco * 2" :y="d.baldeacao.rotuloY">Liquidação</text>
        </g>
      </g>

      <g class="pilulas">
        <g class="pilula origem" :transform="`translate(${d.origem.x} ${d.origem.y})`">
          <rect :width="d.origem.w" :height="d.origem.h" :rx="d.origem.h / 2" />
          <text class="nome" :x="d.origem.h * 0.42" :y="d.origem.h * 0.4">Boleto de exemplo</text>
          <text class="valor" :x="d.origem.h * 0.42" :y="d.origem.h * 0.8">{{ brl(valor) }}</text>
        </g>
        <g
          v-for="r in RAMOS"
          :key="r"
          class="pilula"
          :class="[r, { aguardando: viajando && !chegou[r], chegou: viajando && chegou[r] }]"
          :transform="`translate(${d.terminais[r].x} ${d.terminais[r].y})`"
        >
          <text v-if="r !== 'voce'" class="destino" :x="d.terminais[r].h * 0.42" y="-10">{{ terminal[r].destino }}</text>
          <rect :width="d.terminais[r].w" :height="d.terminais[r].h" :rx="d.terminais[r].h / 2" />
          <text class="nome" :x="d.terminais[r].h * 0.42" :y="d.terminais[r].h * 0.4">
            {{ terminal[r].imposto ?? terminal[r].destino }}
          </text>
          <text class="valor" :x="d.terminais[r].h * 0.42" :y="d.terminais[r].h * 0.8">{{ brl(exib[r]) }}</text>
        </g>
      </g>
    </svg>

    <div v-if="comScript" class="pg-mapa-controles">
      <button type="button" class="pg-botao-mapa" @click="outroBoleto">Passar outro boleto</button>
      <button
        v-if="circulando || viajando"
        type="button"
        class="pg-botao-mapa discreto"
        :aria-pressed="pausado"
        @click="alternarPausa"
      >
        Pausar os trens
      </button>
      <span class="pg-placar" aria-live="polite">
        {{ passados }} {{ passados === 1 ? "boleto liquidado" : "boletos liquidados" }} nesta visita
      </span>
    </div>
  </div>
</template>
