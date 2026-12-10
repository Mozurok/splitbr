<script setup lang="ts">
/**
 * Layout do tema "pregao": o do VitePress, com duas transicoes pela View
 * Transitions API, so quando o navegador suporta e sem prefers-reduced-motion.
 *
 * - Tema claro/escuro: o novo tema abre em circulo a partir do botao (receita
 *   da documentacao do VitePress, "Using View Transitions API").
 * - Troca de pagina: so o conteudo troca, saindo rapido e entrando de baixo;
 *   barra do topo e menu lateral ficam parados.
 */
import { useData, useRouter } from "vitepress";
import DefaultTheme from "vitepress/theme-without-fonts";
import { nextTick, onMounted, provide } from "vue";
import { movimentoReduzido } from "./movimento.js";

const { isDark } = useData();
const router = useRouter();

const podeTransicionar = () =>
  typeof document !== "undefined" && "startViewTransition" in document && !movimentoReduzido();

provide("toggle-appearance", async ({ clientX, clientY }: MouseEvent) => {
  if (!podeTransicionar()) {
    isDark.value = !isDark.value;
    return;
  }
  const raio = Math.hypot(Math.max(clientX, innerWidth - clientX), Math.max(clientY, innerHeight - clientY));
  const raiz = document.documentElement;
  raiz.style.setProperty("--troca-x", `${clientX}px`);
  raiz.style.setProperty("--troca-y", `${clientY}px`);
  raiz.style.setProperty("--troca-r", `${raio}px`);
  raiz.classList.add("pg-trocando-tema");
  const vt = document.startViewTransition(async () => {
    isDark.value = !isDark.value;
    await nextTick();
  });
  vt.finished.finally(() => raiz.classList.remove("pg-trocando-tema"));
});

onMounted(() => {
  let concluir: (() => void) | null = null;
  const anteriorAntes = router.onBeforeRouteChange;
  const anteriorDepois = router.onAfterRouteChange;

  router.onBeforeRouteChange = async (para) => {
    if ((await anteriorAntes?.(para)) === false) return false;
    if (!podeTransicionar()) return;
    if (new URL(para, location.href).pathname === location.pathname) return;
    const raiz = document.documentElement;
    raiz.classList.add("pg-navegando");
    // Espera a foto da pagina antiga antes de deixar a navegacao seguir.
    await new Promise<void>((fotografou) => {
      const reserva = setTimeout(fotografou, 300);
      const vt = document.startViewTransition(
        () =>
          new Promise<void>((pronto) => {
            clearTimeout(reserva);
            concluir = pronto;
            setTimeout(pronto, 1500);
            fotografou();
          }),
      );
      vt.finished.finally(() => raiz.classList.remove("pg-navegando"));
    });
  };

  router.onAfterRouteChange = async (para) => {
    await anteriorDepois?.(para);
    if (!concluir) return;
    await nextTick();
    concluir();
    concluir = null;
  };
});
</script>

<template>
  <DefaultTheme.Layout />
</template>
