// Metricas do site com o GoatCounter: conta visitas e dois eventos, sem cookies
// e sem dados pessoais. O script entra no <head> (config.mts) com no_onload,
// porque o VitePress troca de pagina sem recarregar: quem conta cada visita e o
// hook de rota (index.ts), que tambem dispara na primeira carga. Campanhas vem
// da URL (?utm_campaign=...&utm_source=...), que o count.js envia sozinho.

export const HOST_PRODUCAO = "mozurok.github.io";

type Contagem = { path: string; title?: string; event?: boolean };
type GoatCounter = { count?: (vars: Contagem) => void };

// O script carrega com async: o que chegar antes dele espera na fila.
const fila: Contagem[] = [];
let espera: ReturnType<typeof setInterval> | undefined;
let ultimaPagina = "";

function goatcounter(): GoatCounter | undefined {
  return (globalThis as { goatcounter?: GoatCounter }).goatcounter;
}

function enviar(vars: Contagem) {
  // So conta no site publicado: o preview local, o ngrok e os testes ficam de fora.
  if (typeof location === "undefined" || location.host !== HOST_PRODUCAO) return;
  const gc = goatcounter();
  if (gc?.count) {
    gc.count(vars);
    return;
  }
  fila.push(vars);
  if (espera) return;
  let tentativas = 0;
  espera = setInterval(() => {
    const pronto = goatcounter();
    if (pronto?.count) {
      for (const v of fila.splice(0)) pronto.count(v);
    } else if (++tentativas < 100) {
      return;
    } else {
      // Bloqueador de anuncios ou rede fora: desiste em silencio depois de 10 s.
      fila.length = 0;
    }
    clearInterval(espera);
    espera = undefined;
  }, 100);
}

/**
 * Um caminho por pagina: a navegacao interna do VitePress usa /tutorial.html e
 * o link direto usa /tutorial; sem isso a mesma pagina vira duas linhas no painel.
 */
export function caminhoDaPagina(pathname: string): string {
  return pathname.replace(/(?:index)?\.html$/, "");
}

/** Conta a pagina atual. Ignora a mesma pagina de novo (ancora, voltar no historico). */
export function contarPagina() {
  if (typeof location === "undefined") return;
  const caminho = caminhoDaPagina(location.pathname);
  if (caminho === ultimaPagina) return;
  ultimaPagina = caminho;
  enviar({ path: caminho });
}

/** Conta uma acao. O nome nao pode comecar com "/", que o GoatCounter reserva a paginas. */
export function contarEvento(nome: string, titulo?: string) {
  enviar({ path: nome, title: titulo, event: true });
}
