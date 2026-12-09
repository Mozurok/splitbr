<script setup lang="ts">
/**
 * Pagina inicial do tema "pregao" (2026-12-09).
 *
 * O splitbr cota o Split Payment como um ativo: o hero e um painel de pregao
 * com a versao vigente de cada artefato oficial, a anterior e a data; um
 * boleto sai "liquidado" em CBS, IBS e valor liquido; e um grafico de degraus
 * mostra o contrato mudando e os pacotes acompanhando. Todo numero vem de
 * painel.ts (conferido contra o estado da regulacao por painel.test.ts) ou da
 * calcularSegregacao publicada no @splitbr/client.
 *
 * A pagina nasce completa no HTML: sem JS, so o botao de copiar e o campo de
 * valor deixam de reagir. O unico movimento e a fita de cotacoes, em CSS, que
 * para com prefers-reduced-motion.
 */
import { computed, ref, watch } from "vue";
import { withBase } from "vitepress";
import DemoSplit from "./DemoSplit.vue";
import { calcularSplit, formatarBRL } from "./demo/engine.js";
import { ULTIMA_CHECAGEM, cotacoes, historicoContrato, historicoPacotes } from "./painel.js";

const COMANDO = "npx @splitbr/mock";

/** "dd/mm/aaaa" para um numero comparavel aaaammdd. */
const chave = (d: string) => Number(d.split("/").reverse().join(""));
const CHECAGEM_ANTERIOR = "22/10/2026";
const linhas = cotacoes.map((c) => ({ ...c, nova: chave(c.data) > chave(CHECAGEM_ANTERIOR) }));

// Copiar o comando do hero.
const copia = ref<"pronto" | "copiado" | "erro">("pronto");
let timer: ReturnType<typeof setTimeout> | undefined;
async function copiar() {
  try {
    await navigator.clipboard.writeText(COMANDO);
    copia.value = "copiado";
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
const MAX_CENTAVOS = 100_000_000;
const centavos = computed<number | null>(() => {
  const limpo = valorTexto.value.trim().replace(/^R\$\s*/, "").replace(/\./g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(limpo)) return null;
  const c = Math.round(Number(limpo) * 100);
  return c >= 1 && c <= MAX_CENTAVOS ? c : null;
});
// Valor invalido no meio da digitacao nao zera a nota: ela segura o ultimo valido.
const ultimoValido = ref(100_000);
watch(centavos, (c) => {
  if (c !== null) ultimoValido.value = c;
});
const base = computed(() => centavos.value ?? ultimoValido.value);
const split = computed(() =>
  calcularSplit({
    valorNotaCentavos: base.value,
    valorPagoCentavos: base.value,
    cbsInformadoCentavos: Math.floor((base.value * 9) / 1000),
    ibsInformadoCentavos: Math.floor(base.value / 1000),
  }),
);
const brl = (c: number) => formatarBRL(c).replace(" ", " ");
const pct = (c: number) => `${((c / base.value) * 100).toFixed(2)}%`;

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
function degraus(pontos: readonly { data: string; nivel: string }[]): string {
  let d = "";
  pontos.forEach((p, i) => {
    const px = x(p.data);
    const py = y(p.nivel);
    if (i === 0) d += `M${px},${py}`;
    else d += `H${px}V${py}`;
  });
  return d + `H${x(hoje)}`;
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
</script>

<template>
  <div class="pg">
    <section class="pg-hero" aria-labelledby="pg-titulo">
      <div class="pg-wrap pg-hero-grade">
        <div class="pg-hero-texto">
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
        </div>

        <figure class="pg-painel" aria-labelledby="pg-painel-titulo">
          <figcaption class="pg-painel-topo">
            <span id="pg-painel-titulo">Versões oficiais que o splitbr acompanha</span>
            <span class="pg-painel-data">checado em {{ ULTIMA_CHECAGEM }}</span>
          </figcaption>
          <table class="pg-tabela">
            <thead>
              <tr>
                <th scope="col">Artefato</th>
                <th scope="col" class="num">Atual</th>
                <th scope="col" class="num">Anterior</th>
                <th scope="col" class="num">Data</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="l in linhas" :key="l.ativo" :class="{ base: l.geraOsPacotes }">
                <th scope="row">
                  <span class="pg-ativo">{{ l.ativo }}</span>
                  <span class="pg-emissor">{{ l.geraOsPacotes ? "gera os pacotes" : l.emissor }}</span>
                </th>
                <td class="num pg-atual">
                  <svg v-if="l.nova" class="pg-alta" viewBox="0 0 10 8" width="10" height="8" aria-hidden="true">
                    <path d="M5 0 10 8H0z" />
                  </svg>
                  {{ l.atual }}
                  <span v-if="l.nova" class="visually-hidden">, nova desde {{ CHECAGEM_ANTERIOR }}</span>
                </td>
                <td class="num pg-anterior">{{ l.anterior }}</td>
                <td class="num">{{ l.data }}</td>
              </tr>
            </tbody>
          </table>
        </figure>
      </div>

      <div class="pg-fita" aria-hidden="true">
        <ul class="pg-fita-trilho">
          <li v-for="(l, i) in [...linhas, ...linhas]" :key="i">
            <span>{{ l.ativo }}</span>
            <b>{{ l.atual }}</b>
            <svg v-if="l.nova" class="pg-alta" viewBox="0 0 10 8" width="10" height="8"><path d="M5 0 10 8H0z" /></svg>
          </li>
        </ul>
      </div>
    </section>

    <section class="pg-secao" aria-labelledby="pg-liq-titulo">
      <div class="pg-wrap pg-liq">
        <div class="pg-liq-texto">
          <h2 id="pg-liq-titulo">Um boleto pago sai liquidado em três.</h2>
          <p>
            CBS para a União e IBS para estados e municípios saem antes de o dinheiro chegar a você. Em 2026 a
            alíquota é de teste: 0,9% e 0,1%.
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

        <div class="pg-nota">
          <table class="pg-nota-tabela">
            <caption class="visually-hidden">Liquidação do boleto</caption>
            <tbody>
              <tr>
                <th scope="row">Pago pelo cliente</th>
                <td class="num">{{ brl(base) }}</td>
              </tr>
              <tr>
                <th scope="row"><i class="pg-cor cbs" aria-hidden="true" />CBS para a União</th>
                <td class="num">{{ brl(split.cbsCentavos) }}</td>
              </tr>
              <tr>
                <th scope="row"><i class="pg-cor ibs" aria-hidden="true" />IBS para estados e municípios</th>
                <td class="num">{{ brl(split.ibsCentavos) }}</td>
              </tr>
              <tr class="pg-liquido">
                <th scope="row"><i class="pg-cor voce" aria-hidden="true" />Você recebe</th>
                <td class="num">{{ brl(split.sobrouParaEmpresaCentavos) }}</td>
              </tr>
            </tbody>
          </table>
          <div class="pg-barra" aria-hidden="true">
            <span class="voce" :style="{ flexBasis: pct(split.sobrouParaEmpresaCentavos) }" />
            <span class="cbs" :style="{ flexBasis: pct(split.cbsCentavos) }" />
            <span class="ibs" :style="{ flexBasis: pct(split.ibsCentavos) }" />
          </div>
          <p class="pg-fonte">
            Cada valor sai da <code>calcularSegregacao()</code> publicada no <code>@splitbr/client</code>, em centavos
            inteiros.
          </p>
        </div>
      </div>
    </section>

    <section class="pg-secao pg-secao-alt" aria-labelledby="pg-papel-titulo">
      <div class="pg-wrap">
        <h2 id="pg-papel-titulo">Escolha a sua posição.</h2>
        <table class="pg-papeis">
          <thead>
            <tr>
              <th scope="col">Você</th>
              <th scope="col">Comece por</th>
              <th scope="col">Leia</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Quer ver a plataforma funcionando, sem licença</th>
              <td><code>npx @splitbr/mock</code></td>
              <td><a :href="withBase('/tutorial')">Rode em 10 minutos</a></td>
            </tr>
            <tr>
              <th scope="row">Integra como PSP homologado</th>
              <td><code>npm install @splitbr/client</code></td>
              <td><a :href="withBase('/referencia/client')">Referência do client</a></td>
            </tr>
            <tr>
              <th scope="row">Tem empresa ou é contador</th>
              <td>Nada para instalar</td>
              <td><a :href="withBase('/split-payment')">Split payment em português claro</a></td>
            </tr>
            <tr>
              <th scope="row">Acompanha a regulação</th>
              <td>Nada para instalar</td>
              <td><a :href="withBase('/estado-regulacao')">Estado da regulação</a></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section id="simulador" class="pg-secao" aria-labelledby="pg-sim-titulo">
      <div class="pg-wrap">
        <h2 id="pg-sim-titulo">Siga uma venda da nota ao retorno do fisco.</h2>
        <p class="pg-sim-lide">Cinco passos. Depois troque os valores e veja a conta mudar.</p>
        <DemoSplit />
      </div>
    </section>

    <section class="pg-secao pg-grafico" aria-labelledby="pg-graf-titulo">
      <div class="pg-wrap">
        <h2 id="pg-graf-titulo">O governo muda o contrato, os pacotes acompanham.</h2>
        <figure class="pg-graf">
          <div class="pg-graf-rolagem" tabindex="0" role="group" aria-label="Gráfico do contrato e dos pacotes">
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
              <text v-for="n in niveis" :key="n" :x="M.esq - 12" :y="y(n) + 5" text-anchor="end">{{ n }}</text>
            </g>
            <g class="eixo-x">
              <text v-for="m in meses" :key="m.m" :x="m.px" :y="H - 10" text-anchor="middle">{{ m.m }}</text>
            </g>
            <g v-for="a in atrasos" :key="a.pacote" class="atraso">
              <rect :x="a.de" :y="a.py - 7" :width="a.ate - a.de" height="14" />
              <text :x="(a.de + a.ate) / 2" :y="a.py - 14" text-anchor="middle">{{ a.dias }} dias</text>
            </g>
            <path class="serie pacotes" :d="linhaPacotes" />
            <path class="serie contrato" :d="linhaContrato" />
          </svg>
          </div>
          <figcaption class="pg-legenda">
            <span><i class="pg-cor contrato" aria-hidden="true" />OpenAPI publicado pelo CGIBS</span>
            <span><i class="pg-cor pacotes" aria-hidden="true" />versão que os pacotes seguem no npm</span>
          </figcaption>
        </figure>
      </div>
    </section>

    <section class="pg-secao" aria-labelledby="pg-manif-titulo">
      <div class="pg-wrap pg-manif">
        <h2 id="pg-manif-titulo">O contrato oficial é a fonte da verdade.</h2>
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
    </section>
  </div>
</template>
