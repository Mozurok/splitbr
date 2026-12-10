/**
 * Dados do painel de cotacoes da pagina inicial (tema "pregao", 2026-12-09).
 *
 * Cada linha e um artefato oficial acompanhado pelo projeto, com a versao
 * vigente, a anterior e a data da vigente. A fonte da verdade e o quadro de
 * docs/site/estado-regulacao.md (que por sua vez segue vendor/MANIFEST.md);
 * painel.test.ts reprova o build se as versoes daqui divergirem de la.
 * Atualize os dois juntos a cada checagem da rotina de vigilancia.
 */

export interface Cotacao {
  /** Nome curto do artefato, como aparece no quadro do estado da regulacao. */
  ativo: string;
  /** Quem publica. */
  emissor: string;
  atual: string;
  anterior: string;
  /** Data da versao atual, dd/mm/aaaa. */
  data: string;
  /** Verdadeiro quando este artefato gera os pacotes do splitbr. */
  geraOsPacotes?: boolean;
  /** Trecho que precisa aparecer na linha do estado-regulacao.md. */
  conferir: string;
}

export const ULTIMA_CHECAGEM = "09/12/2026";

/**
 * Checagem registrada antes da ultima. Linhas com data posterior a ela ganham
 * a marca de nova no painel. Ao registrar uma checagem, esta recebe o valor
 * antigo de ULTIMA_CHECAGEM.
 */
export const CHECAGEM_ANTERIOR = "22/10/2026";

export const cotacoes: readonly Cotacao[] = [
  {
    ativo: "OpenAPI da Plataforma",
    emissor: "CGIBS",
    atual: "v1.1.1",
    anterior: "v1.1.0",
    data: "24/09/2026",
    geraOsPacotes: true,
    conferir: "**v1.1.1**, 35 rotas | 24/09/2026 |",
  },
  {
    ativo: "Manual de Integração",
    emissor: "CGIBS",
    atual: "v1.1.1",
    anterior: "v1.1.0",
    data: "24/09/2026",
    conferir: "| v1.1.1 | 24/09/2026 |",
  },
  {
    ativo: "NT 2025.002",
    emissor: "Portal NF-e",
    atual: "v1.61",
    anterior: "v1.60",
    data: "09/12/2026",
    conferir: "| v1.61 | 09/12/2026 |",
  },
  {
    ativo: "NT 2026.006",
    emissor: "Portal NF-e",
    atual: "v1.02",
    anterior: "v1.01",
    data: "02/12/2026",
    conferir: "| v1.02 (produção em 14/12/2026) | 02/12/2026 |",
  },
  {
    ativo: "IT 2025.002",
    emissor: "Portal NF-e",
    atual: "v1.71",
    anterior: "v1.70",
    data: "30/10/2026",
    conferir: "| v1.71 | 30/10/2026 |",
  },
  {
    ativo: "Calculadora",
    emissor: "Receita Federal",
    atual: "V0074",
    anterior: "V0059",
    data: "26/11/2026",
    conferir: "| app 1.7.3, banco V0074 | 26/11/2026 |",
  },
];

/**
 * Historico do contrato que gera os pacotes, para o grafico de degraus.
 * Datas de publicacao no CGIBS (vendor/MANIFEST.md) e de publicacao no npm
 * (`npm view @splitbr/client time`). A 0.3.1 nao entra: nao muda de contrato.
 */
export const historicoContrato = [
  { versao: "v0.0.10", data: "2026-06-03" },
  { versao: "v1.1.0", data: "2026-08-24" },
  { versao: "v1.1.1", data: "2026-09-24" },
] as const;

export const historicoPacotes = [
  { versao: "0.1.0", segue: "v0.0.10", data: "2026-07-21" },
  { versao: "0.2.0", segue: "v1.1.0", data: "2026-09-04" },
  { versao: "0.3.0", segue: "v1.1.1", data: "2026-10-22" },
] as const;
