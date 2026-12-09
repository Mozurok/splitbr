<script setup lang="ts">
// Caminho do dinheiro (hoje vs com split), padrao Tailscale/Mercury: comparacao
// lado a lado. Os numeros NAO sao hardcoded (D-1): vem da funcao publicada
// calcularSegregacao (via calcularSplit, o mesmo motor da demo), sobre a
// aliquota-teste de 2026 (CBS 0,9% + IBS 0,1%) numa nota de R$ 1.000.
import { calcularSplit } from "./demo/engine.js";

const notaCentavos = 100_000; // R$ 1.000,00
const split = calcularSplit({
  valorNotaCentavos: notaCentavos,
  valorPagoCentavos: notaCentavos,
  cbsInformadoCentavos: 900, // 0,9%
  ibsInformadoCentavos: 100, // 0,1%
});

// Formatacao limpa (reais inteiros quando exatos), para casar com a prosa da pagina.
const brl = (centavos: number) => "R$ " + (centavos / 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
</script>

<template>
  <div class="fluxo">
    <div class="painel">
      <p class="titulo">Hoje, sem split</p>
      <div class="cadeia">
        <div class="no">
          <span class="rotulo">Pagador</span>
          <span class="valor">{{ brl(notaCentavos) }}</span>
        </div>
        <div class="seta">→</div>
        <div class="no destaque">
          <span class="rotulo">Vendedor recebe tudo</span>
          <span class="valor">{{ brl(notaCentavos) }}</span>
        </div>
        <div class="seta">→</div>
        <div class="no fraco">
          <span class="rotulo">Imposto recolhido meses depois</span>
          <span class="valor">{{ brl(split.foiParaFiscoCentavos) }}</span>
        </div>
      </div>
    </div>

    <div class="painel comsplit">
      <p class="titulo">Com split payment</p>
      <div class="cadeia">
        <div class="no">
          <span class="rotulo">Pagador</span>
          <span class="valor">{{ brl(notaCentavos) }}</span>
        </div>
        <div class="seta">→</div>
        <div class="ramos">
          <div class="no destaque">
            <span class="rotulo">Vendedor</span>
            <span class="valor">{{ brl(split.sobrouParaEmpresaCentavos) }}</span>
          </div>
          <div class="no fisco cbs">
            <span class="rotulo">CBS → Receita Federal</span>
            <span class="valor">{{ brl(split.cbsCentavos) }}</span>
          </div>
          <div class="no fisco ibs">
            <span class="rotulo">IBS → Comitê Gestor</span>
            <span class="valor">{{ brl(split.ibsCentavos) }}</span>
          </div>
        </div>
      </div>
      <p class="nota">Separação automática na liquidação, com a alíquota-teste de 2026 (1%). Cada valor vem da fórmula publicada no <code>@splitbr/client</code>.</p>
    </div>
  </div>
</template>

<style scoped>
.fluxo {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin: 24px 0;
}
@media (max-width: 640px) {
  .fluxo {
    grid-template-columns: 1fr;
  }
}
.painel {
  border: 1px solid var(--vp-c-divider);
  border-radius: 0;
  border-width: 2px;
  padding: 20px;
  background: var(--vp-c-bg-soft);
}
.painel.comsplit {
  border-color: var(--color-ink);
  background: var(--vp-c-bg-elv);
}
.titulo {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 1.35rem;
  line-height: 1.1;
  color: var(--vp-c-text-2);
  margin: 0 0 14px;
}
.comsplit .titulo {
  color: var(--color-ink);
}
.cadeia {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.no {
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg);
  padding: 8px 12px;
  display: flex;
  flex-direction: column;
  min-width: 110px;
}
.no .rotulo {
  font-size: 0.75rem;
  color: var(--vp-c-text-2);
}
.no .valor {
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}
.no.destaque {
  border-color: var(--color-ink);
}
.no.fisco {
  border-style: dashed;
}
.no.cbs {
  border-color: var(--color-anil);
  background: color-mix(in oklab, var(--color-anil) 8%, var(--vp-c-bg));
}
.no.ibs {
  border-color: color-mix(in oklab, var(--color-gold) 70%, var(--color-ink));
  background: color-mix(in oklab, var(--color-gold) 16%, var(--vp-c-bg));
}
.no.fraco {
  opacity: 0.75;
}
.seta {
  color: var(--vp-c-text-3);
  font-weight: 700;
}
.ramos {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.nota {
  margin: 12px 0 0;
  font-size: 0.8rem;
  color: var(--vp-c-text-2);
}
.nota code {
  color: var(--color-ink);
}
</style>
