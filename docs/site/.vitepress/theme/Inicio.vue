<script setup lang="ts">
/**
 * Pagina inicial do tema "linha" (2026-12-09).
 *
 * O pagamento e uma linha de metro (MapaLinha.vue): desce pelo tronco, se
 * divide em tres na baldeacao Liquidacao e a linha verde, o que sobra para
 * voce, vira o eixo da pagina. Cada secao e uma estacao nesse eixo e acende
 * quando chega; um trem segue a rolagem pelo trilho. Todo numero vem de
 * painel.ts (conferido contra o estado da regulacao por painel.test.ts) ou de
 * boleto.ts (aliquota de teste de 2026, segregada pela calcularSegregacao
 * publicada no @splitbr/client).
 *
 * A pagina nasce completa no HTML: sem JS, so os botoes e o campo de valor
 * deixam de reagir. Com prefers-reduced-motion, nada se move: os valores e as
 * linhas aparecem prontos.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { withBase } from "vitepress";
import DemoSplit from "./DemoSplit.vue";
import MapaLinha from "./MapaLinha.vue";
import { aoEntrarNaTela, movimentoReduzido, valorNaContagem } from "./movimento.js";
import { formatarBRL } from "./demo/engine.js";
import { lerValorEmCentavos, liquidarBoleto2026 } from "./boleto.js";
import { contarEvento } from "./metricas.js";
import { CHECAGEM_ANTERIOR, ULTIMA_CHECAGEM, cotacoes, historicoContrato, historicoPacotes } from "./painel.js";

const COMANDO = "npx @splitbr/mock";

/** "dd/mm/aaaa" para um numero comparavel aaaammdd. */
const chave = (d: string) => Number(d.split("/").reverse().join(""));
const linhas = cotacoes.map((c) => ({ ...c, nova: chave(c.data) > chave(CHECAGEM_ANTERIOR) }));

// Copiar o comando do hero.
const copia = ref<"pronto" | "copiado" | "erro">("pronto");
let timer: ReturnType<typeof setTimeout> | undefined;
async function copiar() {
  try {
    await navigator.clipboard.writeText(COMANDO);
    copia.value = "copiado";
    contarEvento("copiou-npx-mock", "Copiou o npx @splitbr/mock");
  } catch {
    copia.value = "erro";
  }
  clearTimeout(timer);
  timer = setTimeout(() => (copia.value = "pronto"), 2400);
}
const rotuloCopia = computed(
  () => ({ pronto: "Copiar", copiado: "Copiado", erro: "Copie à mão" })[copia.value],
);

// Liquidacao: um boleto pago, com a aliquota de teste de 2026.
const valorTexto = ref("1.000,00");
const centavos = computed(() => lerValorEmCentavos(valorTexto.value));
// Valor invalido no meio da digitacao nao zera a nota: ela segura o ultimo valido.
const ultimoValido = ref(100_000);
watch(centavos, (c) => {
  if (c !== null) ultimoValido.value = c;
});
const base = computed(() => centavos.value ?? ultimoValido.value);
const split = computed(() => liquidarBoleto2026(base.value));
const brl = (c: number) => formatarBRL(c).replace(" ", " ");
const pct = (c: number) => `${((c / base.value) * 100).toFixed(2)}%`;

// A nota liquida em sequencia: a CBS sai, depois o IBS, e o que voce recebe
// desce a cada parcela que sai (a contagem do Balatro, parcela por parcela).
const CONTA_MS = 420;
const IBS_ATRASO_MS = 160;
const cbsExib = ref(split.value.cbsCentavos);
const ibsExib = ref(split.value.ibsCentavos);
const contando = ref<"" | "cbs" | "ibs">("");
const notaArmada = ref(false);
const revelando = ref(false);
let quadro = 0;
function liquidar() {
  cancelAnimationFrame(quadro);
  const alvo = split.value;
  if (movimentoReduzido()) {
    cbsExib.value = alvo.cbsCentavos;
    ibsExib.value = alvo.ibsCentavos;
    contando.value = "";
    return;
  }
  const de = { cbs: cbsExib.value, ibs: ibsExib.value };
  const t0 = performance.now();
  const passo = (agora: number) => {
    const t = agora - t0;
    cbsExib.value = valorNaContagem(de.cbs, alvo.cbsCentavos, t, 0, CONTA_MS);
    ibsExib.value = valorNaContagem(de.ibs, alvo.ibsCentavos, t, IBS_ATRASO_MS, CONTA_MS);
    contando.value = t < CONTA_MS ? "cbs" : t < IBS_ATRASO_MS + CONTA_MS ? "ibs" : "";
    if (contando.value) quadro = requestAnimationFrame(passo);
    else revelando.value = false;
  };
  quadro = requestAnimationFrame(passo);
}
watch(split, liquidar);
const liquidoExib = computed(() =>
  contando.value || notaArmada.value ? base.value - cbsExib.value - ibsExib.value : split.value.sobrouParaEmpresaCentavos,
);
// Na primeira liquidacao a barra nasce inteira e cada faixa acende quando a
// sua parcela sai (o splitter do Factorio); depois ela so acompanha o valor.
const parcelaSaiu = (p: "cbs" | "ibs") => p === "cbs" || !revelando.value || contando.value !== "cbs";

// Grafico de degraus: versao do contrato x tempo.
const W = 960;
const H = 240;
const M = { esq: 84, dir: 24, topo: 20, base: 36 };
const ini = Date.parse("2026-06-01");
const fim = Date.parse("2026-12-15");
const hoje = ULTIMA_CHECAGEM.split("/").reverse().join("-");
const x = (iso: string) => M.esq + ((Date.parse(iso) - ini) / (fim - ini)) * (W - M.esq - M.dir);
const niveis = historicoContrato.map((h) => h.versao);
const y = (versao: string) => {
  const i = niveis.indexOf(versao as (typeof niveis)[number]);
  return H - M.base - (i / (niveis.length - 1)) * (H - M.topo - M.base - 20) - 10;
};
/** Degraus como no mapa: corre na horizontal e sobe em 45 graus, chegando na data. */
function degraus(pontos: readonly { data: string; nivel: string }[]): { d: string; vertices: { x: number; y: number }[] } {
  let d = "";
  const vertices: { x: number; y: number }[] = [];
  let ultY = 0;
  pontos.forEach((p, i) => {
    const px = x(p.data);
    const py = y(p.nivel);
    if (i === 0) d += `M${px},${py}`;
    else d += `H${px - Math.abs(ultY - py)}L${px},${py}`;
    vertices.push({ x: px, y: py });
    ultY = py;
  });
  return { d: d + `H${x(hoje)}`, vertices };
}
const linhaContrato = degraus(historicoContrato.map((h) => ({ data: h.data, nivel: h.versao })));
const linhaPacotes = degraus(historicoPacotes.map((p) => ({ data: p.data, nivel: p.segue })));
const meses = ["jun", "jul", "ago", "set", "out", "nov", "dez"].map((m, i) => ({
  m,
  px: x(`2026-${String(i + 6).padStart(2, "0")}-01`),
}));
const dias = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
const atrasos = historicoContrato.slice(1).map((c, i) => {
  const p = historicoPacotes[i + 1];
  return { de: x(c.data), ate: x(p.data), py: y(c.versao), dias: dias(c.data, p.data), pacote: p.versao };
});

// Entradas: so armam se o movimento esta liberado e o elemento ainda nao
// apareceu. Sem JS, ou ja visivel, tudo fica no estado final.
const nota = ref<HTMLElement>();
const graf = ref<HTMLElement>();
const versoes = ref<HTMLElement>();
const grafFase = ref<"" | "armado" | "vivo">("");
const versoesFase = ref<"" | "armado" | "vivo">("");
// Estacoes do eixo: acendem quando a secao chega na tela, e ficam acesas.
const estacoesArmadas = ref(false);
const chegadas = ref(new Set<string>());
const desligar: (() => void)[] = [];
function armar(el: HTMLElement | undefined, fase: typeof grafFase) {
  if (!el) return;
  const parar = aoEntrarNaTela(el, () => (fase.value = "vivo"));
  if (parar) {
    fase.value = "armado";
    desligar.push(parar);
  }
}
onMounted(() => {
  if (movimentoReduzido()) return;
  if (nota.value) {
    const parar = aoEntrarNaTela(nota.value, () => {
      notaArmada.value = false;
      revelando.value = true;
      cbsExib.value = 0;
      ibsExib.value = 0;
      liquidar();
    });
    if (parar) {
      notaArmada.value = true;
      desligar.push(parar);
    }
  }
  armar(graf.value, grafFase);
  armar(versoes.value, versoesFase);
  if (typeof IntersectionObserver !== "undefined") {
    estacoesArmadas.value = true;
    const obs = new IntersectionObserver(
      (entradas) => {
        const novas = entradas.filter((e) => e.isIntersecting).map((e) => (e.target as HTMLElement).id);
        if (novas.length) chegadas.value = new Set([...chegadas.value, ...novas]);
      },
      { rootMargin: "0px 0px -35% 0px" },
    );
    document.querySelectorAll(".pg-estacao").forEach((h) => obs.observe(h));
    desligar.push(() => obs.disconnect());
  }
});
onBeforeUnmount(() => {
  cancelAnimationFrame(quadro);
  desligar.forEach((f) => f());
});
const comScript = ref(false);
onMounted(() => (comScript.value = true));

// O grafico so vira parada de Tab quando rola de lado (telas estreitas). Sem JS
// ele fica focavel, que e o lado seguro.
const grafRolagem = ref<HTMLElement>();
const grafRola = ref(true);
onMounted(() => {
  const el = grafRolagem.value;
  if (!el) return;
  const medir = () => (grafRola.value = el.scrollWidth > el.clientWidth);
  medir();
  if (typeof ResizeObserver === "undefined") return;
  const ro = new ResizeObserver(medir);
  ro.observe(el);
  desligar.push(() => ro.disconnect());
});
const chegou = (id: string) => !estacoesArmadas.value || chegadas.value.has(id);
</script>

<template>
  <div class="pg" :class="{ 'estacoes-armadas': estacoesArmadas }" :data-js="comScript || null">
    <section class="pg-hero" aria-labelledby="pg-titulo">
      <div class="pg-wrap">
        <MapaLinha>
          <h1 id="pg-titulo">Contrato oficial v1.1.1, rodando na sua máquina.</h1>
          <p class="pg-lide">O mock simula a Plataforma do Split Payment sem homologação nem licença.</p>
          <div class="pg-acoes">
            <div class="pg-comando">
              <code>{{ COMANDO }}</code>
              <button type="button" class="pg-copiar" :data-estado="copia" @click="copiar">
                {{ rotuloCopia }}
              </button>
              <span class="visually-hidden" aria-live="polite">{{
                copia === "copiado" ? "Comando copiado" : copia === "erro" ? "Não deu para copiar" : ""
              }}</span>
            </div>
            <a class="pg-link" :href="withBase('/tutorial')">Rode em 10 minutos</a>
          </div>
        </MapaLinha>
      </div>
    </section>

    <div class="pg-linha">
      <div class="pg-wrap pg-trilho-caixa" aria-hidden="true">
        <div class="pg-trilho"><span class="pg-trem-guia" /></div>
      </div>

      <section class="pg-secao" aria-labelledby="pg-liq-titulo">
        <div class="pg-wrap">
          <div class="pg-corpo pg-liq">
            <div class="pg-liq-texto">
              <h2 id="pg-liq-titulo" class="pg-estacao" :class="{ chegou: chegou('pg-liq-titulo') }">
                Um boleto pago sai liquidado em três.
              </h2>
              <p>
                CBS para a União e IBS para estados e municípios saem antes de o dinheiro chegar a você. Em 2026 a
                alíquota é de teste: 0,9% e 0,1%, e o IBS vai todo para o estado (a parte do município é 0%).
              </p>
              <label class="pg-rotulo" for="pg-valor">Valor do boleto</label>
              <div class="pg-campo" :class="{ invalido: centavos === null }">
                <span aria-hidden="true">R$</span>
                <input
                  id="pg-valor"
                  v-model="valorTexto"
                  inputmode="decimal"
                  autocomplete="off"
                  spellcheck="false"
                  :aria-invalid="centavos === null"
                  aria-describedby="pg-valor-erro"
                />
              </div>
              <p id="pg-valor-erro" class="pg-erro" role="status">
                <template v-if="centavos === null">Use um valor entre R$ 0,01 e R$ 1.000.000,00, como 1.000,00.</template>
              </p>
            </div>

            <div ref="nota" class="pg-bilhete" :class="{ armada: notaArmada }">
              <table class="pg-nota-tabela">
                <caption class="visually-hidden">Liquidação do boleto</caption>
                <tbody>
                  <tr>
                    <th scope="row"><i class="pg-cor pagamento" aria-hidden="true" />Pago pelo cliente</th>
                    <td class="num">{{ brl(base) }}</td>
                  </tr>
                  <tr :class="{ contando: contando === 'cbs' }">
                    <th scope="row"><i class="pg-cor cbs" aria-hidden="true" />CBS para a União</th>
                    <td class="num">{{ brl(cbsExib) }}</td>
                  </tr>
                  <tr :class="{ contando: contando === 'ibs' }">
                    <th scope="row"><i class="pg-cor ibs" aria-hidden="true" />IBS para estados e municípios</th>
                    <td class="num">{{ brl(ibsExib) }}</td>
                  </tr>
                  <tr class="pg-liquido" :class="{ contando: !!contando }">
                    <th scope="row"><i class="pg-cor voce" aria-hidden="true" />Você recebe</th>
                    <td class="num">{{ brl(liquidoExib) }}</td>
                  </tr>
                </tbody>
              </table>
              <div class="pg-barra" aria-hidden="true">
                <span class="voce" :style="{ flexBasis: pct(split.sobrouParaEmpresaCentavos) }" />
                <span class="cbs" :class="{ apagada: !parcelaSaiu('cbs') }" :style="{ flexBasis: pct(split.cbsCentavos) }" />
                <span class="ibs" :class="{ apagada: !parcelaSaiu('ibs') }" :style="{ flexBasis: pct(split.ibsCentavos) }" />
              </div>
              <p class="pg-fonte">
                CBS e IBS são 0,9% e 0,1% do valor, truncados ao centavo. A segregação sai da
                <code>calcularSegregacao()</code> publicada no <code>@splitbr/client</code>, em centavos inteiros.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section class="pg-secao" aria-labelledby="pg-versoes-titulo">
        <div class="pg-wrap">
          <div class="pg-corpo">
            <h2 id="pg-versoes-titulo" class="pg-estacao" :class="{ chegou: chegou('pg-versoes-titulo') }">
              Versões oficiais que o splitbr acompanha.
            </h2>
            <p class="pg-sub">Checado em {{ ULTIMA_CHECAGEM }}.</p>
            <figure ref="versoes" class="pg-versoes" :class="versoesFase">
              <table class="pg-tabela">
                <thead>
                  <tr>
                    <th scope="col">Artefato</th>
                    <th scope="col">Anterior</th>
                    <th scope="col">Atual</th>
                    <th scope="col" class="num">Data</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="(l, i) in linhas"
                    :key="l.ativo"
                    :class="{ base: l.geraOsPacotes, nova: l.nova }"
                    :style="{ '--i': i }"
                  >
                    <th scope="row">
                      <span class="pg-ativo">{{ l.ativo }}</span>
                      <span class="pg-emissor">{{ l.geraOsPacotes ? "gera os pacotes" : l.emissor }}</span>
                    </th>
                    <td class="pg-de"><span class="pg-parada">{{ l.anterior }}</span></td>
                    <td class="pg-ate">
                      <span class="pg-parada">{{ l.atual }}</span>
                      <span v-if="l.nova" class="visually-hidden">, nova desde {{ CHECAGEM_ANTERIOR }}</span>
                    </td>
                    <td class="num pg-data">{{ l.data }}</td>
                  </tr>
                </tbody>
              </table>
              <figcaption class="pg-legenda">
                <span><i class="pg-marca nova" aria-hidden="true" />versão nova desde a checagem de {{ CHECAGEM_ANTERIOR }}</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section class="pg-secao" aria-labelledby="pg-papel-titulo">
        <div class="pg-wrap">
          <div class="pg-corpo">
            <h2 id="pg-papel-titulo" class="pg-estacao" :class="{ chegou: chegou('pg-papel-titulo') }">
              Escolha a sua posição.
            </h2>
            <ol class="pg-ramais">
              <li class="pg-ramal">
                <p class="pg-ramal-nome">Quer ver a plataforma funcionando, sem licença</p>
                <div class="pg-ramal-via">
                  <code class="pg-ramal-cmd">npx @splitbr/mock</code>
                  <a class="pg-ramal-fim" :href="withBase('/tutorial')">Rode em 10 minutos</a>
                </div>
              </li>
              <li class="pg-ramal">
                <p class="pg-ramal-nome">Integra como PSP homologado</p>
                <div class="pg-ramal-via">
                  <code class="pg-ramal-cmd">npm install @splitbr/client</code>
                  <a class="pg-ramal-fim" :href="withBase('/referencia/client')">Referência do client</a>
                </div>
              </li>
              <li class="pg-ramal">
                <p class="pg-ramal-nome">Tem empresa ou é contador</p>
                <div class="pg-ramal-via">
                  <span class="pg-ramal-nada">Nada para instalar</span>
                  <a class="pg-ramal-fim" :href="withBase('/split-payment')">Split payment em português claro</a>
                </div>
              </li>
              <li class="pg-ramal">
                <p class="pg-ramal-nome">Acompanha a regulação</p>
                <div class="pg-ramal-via">
                  <span class="pg-ramal-nada">Nada para instalar</span>
                  <a class="pg-ramal-fim" :href="withBase('/estado-regulacao')">Estado da regulação</a>
                </div>
              </li>
            </ol>
          </div>
        </div>
      </section>

      <section id="simulador" class="pg-secao" aria-labelledby="pg-sim-titulo">
        <div class="pg-wrap">
          <div class="pg-corpo">
            <h2 id="pg-sim-titulo" class="pg-estacao" :class="{ chegou: chegou('pg-sim-titulo') }">
              Siga uma venda da nota ao retorno do fisco.
            </h2>
            <p class="pg-sub">Cinco passos. Depois troque os valores e veja a conta mudar.</p>
            <DemoSplit />
          </div>
        </div>
      </section>

      <section class="pg-secao pg-faixa" aria-labelledby="pg-graf-titulo">
        <div class="pg-wrap">
          <div class="pg-corpo">
            <h2 id="pg-graf-titulo" class="pg-estacao" :class="{ chegou: chegou('pg-graf-titulo') }">
              O governo muda o contrato, os pacotes acompanham.
            </h2>
            <figure ref="graf" class="pg-graf" :class="grafFase">
              <div
                ref="grafRolagem"
                class="pg-graf-rolagem"
                :tabindex="grafRola ? 0 : undefined"
                role="group"
                aria-label="Gráfico do contrato e dos pacotes"
              >
                <svg :viewBox="`0 0 ${W} ${H}`" role="img" aria-labelledby="pg-graf-desc">
                  <desc id="pg-graf-desc">
                    O CGIBS publicou o OpenAPI v0.0.10 em 03/06/2026, o v1.1.0 em 24/08 e o v1.1.1 em 24/09. O splitbr
                    publicou a 0.1.0 em 21/07, a 0.2.0 em 04/09, 11 dias depois do v1.1.0, e a 0.3.0 em 22/10, 28 dias
                    depois do v1.1.1.
                  </desc>
                  <g class="grade">
                    <line v-for="n in niveis" :key="n" :x1="M.esq" :x2="W - M.dir" :y1="y(n)" :y2="y(n)" />
                  </g>
                  <g class="eixo-y">
                    <text v-for="n in niveis" :key="n" :x="M.esq - 16" :y="y(n) + 5" text-anchor="end">{{ n }}</text>
                  </g>
                  <g class="eixo-x">
                    <text v-for="m in meses" :key="m.m" :x="m.px" :y="H - 10" text-anchor="middle">{{ m.m }}</text>
                  </g>
                  <g v-for="a in atrasos" :key="a.pacote" class="atraso">
                    <line :x1="a.de" :x2="a.ate" :y1="a.py - 22" :y2="a.py - 22" />
                    <text :x="(a.de + a.ate) / 2" :y="a.py - 30" text-anchor="middle">{{ a.dias }} dias</text>
                  </g>
                  <path class="serie pacotes" :d="linhaPacotes.d" pathLength="1" />
                  <path class="serie contrato" :d="linhaContrato.d" pathLength="1" />
                  <g class="paradas">
                    <circle v-for="(v, i) in linhaPacotes.vertices" :key="`p${i}`" class="pacotes" :cx="v.x" :cy="v.y" r="7" :style="{ '--i': i }" />
                    <circle v-for="(v, i) in linhaContrato.vertices" :key="`c${i}`" class="contrato" :cx="v.x" :cy="v.y" r="7" :style="{ '--i': i }" />
                  </g>
                </svg>
              </div>
              <figcaption class="pg-legenda">
                <span><i class="pg-cor contrato" aria-hidden="true" />OpenAPI publicado pelo CGIBS</span>
                <span><i class="pg-cor pacotes" aria-hidden="true" />versão que os pacotes seguem no npm</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>
    </div>

    <section class="pg-secao pg-fim" aria-labelledby="pg-manif-titulo">
      <div class="pg-wrap">
        <div class="pg-corpo pg-manif">
          <h2 id="pg-manif-titulo" class="pg-estacao terminal" :class="{ chegou: chegou('pg-manif-titulo') }">
            O contrato oficial é a fonte da verdade.
          </h2>
          <div class="pg-manif-colunas">
            <p>
              A Plataforma Pública do Split Payment só aceita PSPs homologados, e até julho de 2026 não havia ferramenta
              aberta para quem precisa se preparar: bancos, fintechs, ERPs, software houses e as próprias empresas.
            </p>
            <p>
              O splitbr guarda o contrato do governo com hash pinado e confere as fontes oficiais toda semana. Quando
              sai versão nova, o build quebra em vez de mentir. O que mudou e quando está em
              <a :href="withBase('/novidades')">Novidades</a>.
            </p>
          </div>
          <p class="pg-fecho">
            <code>{{ COMANDO }}</code>
            <a class="pg-link" :href="withBase('/tutorial')">Rode em 10 minutos</a>
          </p>
        </div>
      </div>
    </section>
  </div>
</template>
