import DefaultTheme from "vitepress/theme";
import type { Theme } from "vitepress";
import FluxoDinheiro from "./FluxoDinheiro.vue";
import DemoSplit from "./DemoSplit.vue";
import Inicio from "./Inicio.vue";
import Layout from "./Layout.vue";
import "./custom.css";
import "./inicio.css";

// Tema "pregao" (redesign de 2026-12-09): o Brasil em cores apagadas, com
// clima de bolsa. Tokens e paginas de documentacao em custom.css; a pagina
// inicial e o componente Inicio, com estilos em inicio.css. Layout.vue
// acrescenta as transicoes de pagina e de tema; movimento.ts guarda o resto.
export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component("FluxoDinheiro", FluxoDinheiro);
    app.component("DemoSplit", DemoSplit);
    app.component("Inicio", Inicio);
  },
} satisfies Theme;
