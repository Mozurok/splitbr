import DefaultTheme from "vitepress/theme-without-fonts";
import { inBrowser, type Theme } from "vitepress";
import FluxoDinheiro from "./FluxoDinheiro.vue";
import DemoSplit from "./DemoSplit.vue";
import Inicio from "./Inicio.vue";
import Layout from "./Layout.vue";
import { contarPagina } from "./metricas";
import "./custom.css";
import "./inicio.css";

// Tema "linha" (redesign de 2026-12-09): o site e um mapa de metro, com as
// cores do Brasil apagadas. Tokens e paginas de documentacao em custom.css; a
// pagina inicial e o componente Inicio (o mapa do hero em MapaLinha.vue e
// mapa.ts), com estilos em inicio.css. Layout.vue acrescenta as transicoes de
// pagina e de tema; movimento.ts guarda as contagens. metricas.ts conta as
// visitas no GoatCounter.
export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app, router }) {
    app.component("FluxoDinheiro", FluxoDinheiro);
    app.component("DemoSplit", DemoSplit);
    app.component("Inicio", Inicio);
    // O hook dispara na primeira carga e em cada troca de pagina. O Layout.vue
    // encadeia o dele depois, chamando este antes.
    if (inBrowser) {
      const anterior = router.onAfterRouteChange;
      router.onAfterRouteChange = async (para) => {
        await anterior?.(para);
        contarPagina();
      };
    }
  },
} satisfies Theme;
