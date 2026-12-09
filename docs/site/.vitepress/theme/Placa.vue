<script setup lang="ts">
/**
 * Um valor do painel em placas, como num painel de cotacoes Solari: ao abrir
 * a pagina, cada caractere gira pelo tambor ate parar no valor real. O HTML
 * ja traz o valor final; o leitor de tela le so ele (as placas sao
 * aria-hidden). Com prefers-reduced-motion nao ha giro.
 */
import { onBeforeUnmount, onMounted, ref } from "vue";
import { movimentoReduzido, quadrosDaPlaca } from "./movimento.js";

const props = withDefaults(defineProps<{ valor: string; atraso?: number }>(), { atraso: 0 });
const emit = defineEmits<{ assentou: [] }>();

const QUADRO_MS = 55;
const placas = ref(props.valor.split("").map((final) => ({ final, face: final })));
const girando = ref(false);
const faces = ref<HTMLElement[]>([]);
let timer: ReturnType<typeof setTimeout> | undefined;

onMounted(() => {
  if (movimentoReduzido()) {
    emit("assentou");
    return;
  }
  const quadros = placas.value.map((p, i) => quadrosDaPlaca(p.final, 3 + i));
  const total = Math.max(...quadros.map((q) => q.length));
  placas.value.forEach((p, i) => (p.face = quadros[i][0]));
  girando.value = true;
  let t = 0;
  const virar = () => {
    t += 1;
    placas.value.forEach((p, i) => {
      const proxima = quadros[i][Math.min(t, quadros[i].length - 1)];
      if (proxima === p.face) return;
      p.face = proxima;
      faces.value[i]?.animate(
        [
          { transform: "scaleY(0.2)", opacity: 0.55 },
          { transform: "scaleY(1)", opacity: 1 },
        ],
        { duration: QUADRO_MS, easing: "ease-out" },
      );
    });
    if (t < total - 1) timer = setTimeout(virar, QUADRO_MS);
    else {
      girando.value = false;
      emit("assentou");
    }
  };
  timer = setTimeout(virar, props.atraso);
});
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <span class="pg-placa" :class="{ girando }">
    <span class="visually-hidden">{{ valor }}</span>
    <span v-for="(p, i) in placas" :key="i" class="pg-placa-ch" aria-hidden="true"
      >{{ p.final }}<span ref="faces" class="pg-placa-face">{{ p.face }}</span></span
    >
  </span>
</template>
