---
title: Estado da regulação
---

# Estado da regulação

Este quadro mostra, em uma olhada, a superfície regulatória atual do Split Payment e da Reforma Tributária do Consumo que o splitbr acompanha: cada artefato oficial, sua versão vigente, a data e a fonte. Última verificação: 09/12/2026. As fontes são checadas toda segunda-feira, e as diferenças encontradas são registradas em [Novidades](/novidades).

As siglas do quadro: **IBS** (Imposto sobre Bens e Serviços) e **CBS** (Contribuição sobre Bens e Serviços) são os tributos novos da reforma; **CGIBS** é o Comitê Gestor do IBS; **NT** é Nota Técnica e **IT** é Informe Técnico do Portal NF-e; **PL** é Pacote de Liberação de esquemas XML.

> Projeto independente e não oficial, sem afiliação com a Receita Federal, o Comitê Gestor do IBS, o Serpro ou a Núclea. Nada aqui é aconselhamento jurídico nem tributário; a pilha legal completa está em [Base legal](/base-legal).

## Quadro de artefatos

| Artefato | Versão atual | Data | Fonte oficial |
|---|---|---|---|
| NT 2025.002 (leiaute NF-e/NFC-e para a Reforma Tributária do Consumo) | v1.61 | 09/12/2026 | [Portal NF-e, Notas Técnicas](https://www.nfe.fazenda.gov.br/portal/listaConteudo.aspx?tipoConteudo=04BIflQt1aY=) |
| IT 2025.002 (Informe Técnico, tabelas de classificação) | v1.71 | 30/10/2026 | [Portal NF-e, Informes Técnicos](https://www.nfe.fazenda.gov.br/portal/listaConteudo.aspx?tipoConteudo=hXzemuyNHW4=) |
| NT 2026.004 (CNPJ alfanumérico) | v1.01 | 08/06/2026 | [Portal NF-e, Notas Técnicas](https://www.nfe.fazenda.gov.br/portal/listaConteudo.aspx?tipoConteudo=04BIflQt1aY=) |
| Pacote de Liberação de esquemas XML | PL 010i v1.02 | 07/12/2026 | [Portal NF-e, Esquemas XML](https://www.nfe.fazenda.gov.br/portal/listaConteudo.aspx?tipoConteudo=BMPFMBoln3w=) |
| PL 010d (esquemas para CNPJ alfanumérico) | v1.03 | 10/07/2026 | [Portal NF-e, Esquemas XML](https://www.nfe.fazenda.gov.br/portal/listaConteudo.aspx?tipoConteudo=BMPFMBoln3w=) |
| Eventos da RTC (desde a NT 2025.002 v1.60, fora dela) | NT 2026.011 v1.00, esquemas no PL 010i (o 110300 segue especificado na NT 2026.006, com esquema no PL 010h) | 07/12/2026 | [Portal NF-e, Esquemas XML](https://www.nfe.fazenda.gov.br/portal/listaConteudo.aspx?tipoConteudo=BMPFMBoln3w=) |
| Calculadora de Tributos (ambiente de produção) | app 1.7.3, banco V0074 | 26/11/2026 | [Endpoint de versão dos dados abertos](https://consumo.tributos.gov.br/servico/calcular-tributos-consumo/api/calculadora/dados-abertos/versao) |
| OpenAPI da Plataforma de Split Payment | OAS 3.1, **v1.1.1**, 35 rotas | 24/09/2026 | [página do Split Payment no CGIBS](https://www.cgibs.gov.br/split-payment) |
| OpenAPI da Calculadora (produção) | OAS 3.1.0, 50 rotas | capturado em 09/12/2026 | [api-docs no portal](https://consumo.tributos.gov.br/servico/calcular-tributos-consumo/api/api-docs) |
| OpenAPI da Calculadora (piloto RTC) | OAS 3.1.0, 50 rotas (app 1.7.3, igual à produção) | capturado em 09/12/2026 | [api-docs no piloto](https://piloto-cbs.tributos.gov.br/servico/calculadora-consumo/api/api-docs) |
| OpenAPI do Split Payment Simplificado (api-split) | OAS 3.1.0, 2 rotas | capturado em 20/07/2026 | [api-docs do api-split](https://consumo.tributos.gov.br/servico/calcular-tributos-consumo/api-split/api-docs) |
| Manual de Integração da Plataforma Pública de Split Payment | v1.1.1 | 24/09/2026 | [página do Split Payment no CGIBS](https://www.cgibs.gov.br/split-payment) |
| Manual de Operações do Split Payment | v1.0.1 (versão final) | 24/09/2026 | [página do Split Payment no CGIBS](https://www.cgibs.gov.br/split-payment) |
| Manual de Tempos do Split Payment | v1.0.1 (versão final) | 24/09/2026 | [página do Split Payment no CGIBS](https://www.cgibs.gov.br/split-payment) |
| Manual de Segurança do Split Payment | v1.0.0 | 24/09/2026 | [página do Split Payment no CGIBS](https://www.cgibs.gov.br/split-payment) |
| Manual de Redes do Split Payment | v1.0.1 | 24/09/2026 | [página do Split Payment no CGIBS](https://www.cgibs.gov.br/split-payment) |
| Manual de Habilitação de Participantes | v1.0.0 | 24/09/2026 | [página do Split Payment no CGIBS](https://www.cgibs.gov.br/split-payment) |
| Formulários de Habilitação | modelo preliminar | 24/09/2026 | [página do Split Payment no CGIBS](https://www.cgibs.gov.br/split-payment) |
| Ato Técnico Conjunto RFB/CGIBS nº 5 (aprova o pacote de 24/09) | nº 5 | 22/09/2026 | [Atos Técnicos Conjuntos no CGIBS](https://www.cgibs.gov.br/atos-tecnicos-conjuntos) |
| NT 2026.006 (vinculação NF-e x transação de split payment) | v1.02 (produção em 14/12/2026) | 02/12/2026 | [Portal NF-e, Notas Técnicas](https://www.nfe.fazenda.gov.br/portal/listaConteudo.aspx?tipoConteudo=04BIflQt1aY=) |
| IT 2026.001 (tabela de meios de pagamento) | v1.01 | 25/08/2026 | [Portal NF-e, Informes Técnicos](https://www.nfe.fazenda.gov.br/portal/listaConteudo.aspx?tipoConteudo=hXzemuyNHW4=) |
| Resolução CGIBS nº 6/2026 (regulamenta o IBS) | 6/2026 | 30/04/2026 | [PDF na CGIBS](https://www.cgibs.gov.br/upload/arquivos/202604/30084927-res-cgibs-n-6-30-abr-2026-regulamenta-o-ibs.pdf) |

A distribuição offline da Calculadora vendorada no repositório (componente `api-regime-geral` 1.2.4, banco V0039, obtida em 10/07/2026) está atrás da produção desde 31/08/2026. Desde a versão 0.3.0, o `@splitbr/client` e o `@splitbr/mock` são gerados do OpenAPI **v1.1.1**. O [guia de migração](/migracao) cobre o que mudou para quem estava na 0.2.x ou na 0.1.x.

## O que ainda não existe

Em 09/12/2026, estes itens da família Split Payment ainda não foram publicados:

- **Plano de Implantação**: listado em todos os manuais de 24/09 como o documento do cronograma, dos marcos e dos prazos de envio dos formulários. Não publicado. Esperado em [cgibs.gov.br](https://www.cgibs.gov.br/split-payment).
- **Percentuais do Split Payment Simplificado**: ainda não definidos. O Manual de Operações v1.0.1 deixa o Modelo Simplificado fora da Fase 1.

Os três manuais que este quadro listava como inéditos (Redes, Segurança e Onboarding, que saiu com o nome de Habilitação de Participantes) foram publicados em 24/09/2026, e o Manual de Operações e o de Tempos deixaram de ser minuta na mesma data.

## Acompanhe as mudanças

Toda alteração em qualquer linha acima é registrada em [Novidades](/novidades), com data e o que mudou em relação à versão anterior.
