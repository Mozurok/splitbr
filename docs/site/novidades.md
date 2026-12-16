---
title: Novidades
---

<!--
Contrato de entrada (fixo; siga este formato ao editar):

## AAAA-MM-DD: <o que saiu>

seguido de 2 a 4 linhas: o que mudou, impacto em uma frase, link da fonte oficial.
Ordem: mais recente primeiro. Semana sem mudança não gera entrada.
-->

# Novidades

Registro, em ordem cronológica inversa, das mudanças oficiais que afetam o Split Payment e a Reforma Tributária do Consumo: notas técnicas e informes do Portal NF-e, manuais e resoluções do Comitê Gestor do IBS (CGIBS), publicações da Receita Federal e versões da Calculadora de Tributos. Fontes oficiais verificadas toda segunda-feira às 9h (horário de Brasília); semanas sem mudança não geram entrada.

## 2026-12-16: splitbr 0.4.0 corrige assinaturas, segregação e streams

- O client assina GET e DELETE sem corpo com zero bytes e oferece verificação da assinatura das respostas. O mock corrige reenvios de lotes, separa os pareceres de CBS e IBS e limita a consulta retroativa às mensagens já entregues.
- O contrato permanece na v1.1.1. Atualize os dois pacotes juntos e confira o [guia de migração](/migracao) antes de ajustar os testes.
- Consulte os históricos do [client](https://github.com/Mozurok/splitbr/blob/v0.4.0/packages/client/CHANGELOG.md) e do [mock](https://github.com/Mozurok/splitbr/blob/v0.4.0/packages/mock/CHANGELOG.md).

## 2026-12-09: splitbr 0.3.1, dependências com correções de segurança

- O que mudou: o `@splitbr/mock` passa a exigir o `fastify` 5.12.8 ou mais novo, que corrige falhas de validação de requisição e de cabeçalho, e as bibliotecas `fast-uri` e `find-my-way` sobem junto. O `@splitbr/client` sai na mesma versão, com o mesmo comportamento da 0.3.0.
- Impacto: nenhuma mudança de API. Quem usa o mock em rede compartilhada deve atualizar.
- Fonte: [@splitbr/mock no npm](https://www.npmjs.com/package/@splitbr/mock)

## 2026-12-09: NT 2025.002 v1.61, e os eventos da RTC ganham NT própria

- O que mudou: a NT 2025.002 chegou à v1.61 depois da v1.60 (04/12), que criou campos e grupos e tirou os eventos dela. Os eventos da Reforma passaram para a NT 2026.011 v1.00 (07/12), com esquemas no PL 010i v1.02. O 110300, de vinculação do pagamento ao split, aparece na lista da NT 2026.011, mas continua especificado na NT 2026.006, e o esquema dele (e110300_v1.00) segue no PL 010h v1.03.
- Impacto: quem emite NF-e com os grupos de IBS e CBS passa a ler duas NTs em vez de uma.
- Fonte: [Notas Técnicas](https://www.nfe.fazenda.gov.br/portal/listaConteudo.aspx?tipoConteudo=04BIflQt1aY=) no Portal NF-e e [Ato Técnico Conjunto nº 14](https://www.cgibs.gov.br/atos-tecnicos-conjuntos)

## 2026-12-02: vínculo da NF-e com o split payment adiado para 14/12

- O que mudou: a NT 2026.006 v1.02 só muda datas. O grupo YC e o evento 110300, que amarram a nota à transação sujeita ao split, entram em produção em 14/12/2026. A v1.00 previa 03/11/2026 e a v1.01 (30/10) já tinha passado para 16/11/2026. O novo adiamento veio do Ato Técnico Conjunto nº 13 (30/11).
- Impacto: emissores ganharam mais quatro semanas sobre a data da v1.01. O contrato da Plataforma de Split Payment não mudou.
- Fonte: [Notas Técnicas](https://www.nfe.fazenda.gov.br/portal/listaConteudo.aspx?tipoConteudo=04BIflQt1aY=) no Portal NF-e

## 2026-11-26: Calculadora vai para o banco V0074, e o contrato dela para 50 rotas

- O que mudou: a Calculadora de produção foi para o app 1.7.3 e o banco V0074 (26/11), e o piloto convergiu para a mesma versão. As mudanças de contrato chegaram entre 02/11, quando a [issue #18](https://github.com/Mozurok/splitbr/issues/18) acusou a divergência, e a captura de 09/12: o contrato ganhou a rota de NCMs vigentes, a memória de cálculo virou um objeto único com CBS, IBS estadual e IBS municipal, e os códigos de local de NFS-e passaram de texto para número.
- Impacto: quem consome a API da Calculadora precisa ajustar a leitura da memória de cálculo e dos códigos de local. Os pacotes do splitbr não usam a Calculadora.
- Fonte: [endpoint de versão](https://consumo.tributos.gov.br/servico/calcular-tributos-consumo/api/calculadora/dados-abertos/versao)

## 2026-11-16: código da Calculadora publicado no GitHub, sob licença MIT

- O que mudou: a Receita Federal publicou o código-fonte da Calculadora em três repositórios (regime regular, Simples Nacional e gerador de DANFSe), pela Portaria Cotec nº 342 de 12/11/2026, que registra os hashes das versões iniciais.
- Impacto: a Calculadora passa a ter licença declarada.
- Fonte: [notícia da Receita Federal](https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/novembro/receita-federal-publica-primeiro-codigo-fonte-aberto-no-github-e-amplia-transparencia-da-reforma-tributaria)

## 2026-10-30: NT 2025.002 v1.53, IT 2025.002 v1.71 e NT 2026.006 v1.01

- O que mudou: o Portal NF-e publicou a NT 2025.002 v1.53, com alteração de regras de validação, e o IT 2025.002 v1.71, que atualiza de novo as tabelas de cClassTrib e cCredPres. A NT 2026.006 v1.01 adiou a produção do vínculo da NF-e com o split de 03/11 para 16/11/2026. Os três foram aprovados pelo Ato Técnico Conjunto nº 10 (29/10).
- Impacto: as tabelas novas entraram em homologação e produção até 30/10/2026.
- Fonte: [Informes Técnicos](https://www.nfe.fazenda.gov.br/portal/listaConteudo.aspx?tipoConteudo=hXzemuyNHW4=) no Portal NF-e

## 2026-10-22: splitbr 0.3.0 acompanha o contrato v1.1.1

- O que mudou: o `@splitbr/client` e o `@splitbr/mock` passaram a ser gerados do OpenAPI **v1.1.1**. Três remoções quebram quem usa os tipos: `indPgtoIntegral` saiu dos arranjos Pix, `cnpjRaizPspRecInd` saiu do Boleto, e as respostas 403, 410, 422 e 500 passaram a usar `resourceId` sem `errors` (o 400 admite os dois). O mock também corrige os códigos RSUP x02 e x03, que estavam trocados desde a primeira versão, e deixa de exigir `numPgto` na Baixa de Boleto.
- Impacto: o compilador aponta cada corpo que precisa mudar. O `^0.2.0` não puxa a 0.3.0 sozinho. O passo a passo está no [guia de migração](/migracao).
- Fonte: https://www.cgibs.gov.br/split-payment

## 2026-10-01: NT 2025.002 v1.52 e IT 2025.002 v1.70

- O que mudou: o Portal NF-e publicou a NT 2025.002 v1.52, com alteração de regras de validação da NF-e e da NFC-e para a Reforma Tributária do Consumo, e o IT 2025.002 v1.70, que atualiza as tabelas de cClassTrib e de crédito presumido (cCredPres).
- Impacto: as tabelas novas do IT entraram em homologação e produção até 16/10/2026; quem emite NF-e com os grupos de IBS e CBS precisa conferir os códigos de classificação.
- Fonte: [Notas Técnicas](https://www.nfe.fazenda.gov.br/portal/listaConteudo.aspx?tipoConteudo=04BIflQt1aY=) e [Informes Técnicos](https://www.nfe.fazenda.gov.br/portal/listaConteudo.aspx?tipoConteudo=hXzemuyNHW4=) no Portal NF-e

## 2026-09-30: Calculadora vai para o banco V0059, e o contrato dela para 49 rotas

- O que mudou: o endpoint de versão da Calculadora passou a responder app 1.5.4 e banco V0059 ("Habilitação de 820 para NFSe"); o piloto já roda o app 1.6.0. O contrato de produção, que vinha mudando desde 14/09, foi de 40 para 49 rotas: base de cálculo unificada (inclusive para NFS-e), consultas por cClassTrib e por atores, e uma mudança incompatível em `/calculadora/dados-abertos/situacoes-tributarias/cbs-ibs`, que trocou parâmetros e formato de resposta.
- Impacto: quem consome `situacoes-tributarias/cbs-ibs` precisa ajustar a chamada e o parse. O `@splitbr/client` e o `@splitbr/mock` não usam a Calculadora.
- Fonte: [endpoint de versão da Calculadora](https://consumo.tributos.gov.br/servico/calcular-tributos-consumo/api/calculadora/dados-abertos/versao)

## 2026-09-24: OpenAPI v1.1.1 e os seis manuais do Split Payment

- O que mudou: o CGIBS publicou o OpenAPI v1.1.1 e o Manual de Integração v1.1.1, as versões finais dos Manuais de Operações e de Tempos (v1.0.1), e pela primeira vez os Manuais de Segurança (v1.0.0), Redes (v1.0.1) e Habilitação de Participantes (v1.0.0), com os Formulários de Habilitação. O Ato Técnico Conjunto RFB/CGIBS nº 5, de 22/09, aprova o pacote.
- Impacto: é a primeira vez que a documentação da Plataforma sai completa e aprovada formalmente, com exceção do Plano de Implantação. O Manual de Segurança pede um claim `hashPayload` no JWS que o Manual de Integração e o OpenAPI não pedem; a divergência está registrada no [guia de migração](/migracao).
- Fonte: https://www.cgibs.gov.br/split-payment

## 2026-09-04: splitbr 0.2.0 acompanha o contrato v1.1.0

- O que mudou: o `@splitbr/client` e o `@splitbr/mock` passaram a ser gerados do OpenAPI **v1.1.0**, publicado pelo CGIBS em 24/08/2026. É quebra de compatibilidade: os quatro headers obrigatórios deixaram de existir e entrou a assinatura `X-JWS-Signature` em todas as operações, as 12 rotas de stream mudaram de caminho, entraram as três rotas do Mecanismo de Ocorrências e vários campos foram renomeados ou mudaram de tipo. O mock agora simula o ciclo do MOC, incluindo a resposta da RFB/CGIBS.
- Impacto: quem está na linha 0.1.x precisa migrar para integrar a plataforma real, porque o contrato antigo saiu da lista de versões correntes. O `^0.1.1` não puxa a 0.2.0 sozinho, então a atualização é deliberada. O passo a passo campo a campo está no [guia de migração](/migracao).
- Fonte: https://www.cgibs.gov.br/split-payment

## 2026-08-31: Calculadora vai para o banco V0043 e sai o Pacote de Liberação 010f

- O que mudou: o endpoint público de versão da Calculadora passou a responder `versaoApp` 1.3.1 e `versaoDb` V0043, datado de 31/08/2026, com a descrição oficial "Ajustes na vigência das tabelas CLASSIF_NBS_INDOP_LC e INDICADOR_OPERACAO_IBS_CBS". A referência anterior registrada aqui era o componente 1.2.4 com o banco V0039. No mesmo dia, o Portal NF-e publicou o Pacote de Liberação 010f (NT 2025.002 v1.50 e NT 2026.007 v1.00) e moveu o 010e v1.02 para a lista de versões em desuso.
- Impacto: quem roda a Calculadora offline está com as tabelas de vigência de NBS e de indicador de operação atrás da produção e deve reinstalar. Quem valida XML de NF-e ou NFC-e contra esquema precisa migrar do 010e v1.02 para o 010f.
- Fonte: [endpoint de versão da Calculadora](https://consumo.tributos.gov.br/servico/calcular-tributos-consumo/api/calculadora/dados-abertos/versao) e [Esquemas XML no Portal NF-e](https://www.nfe.fazenda.gov.br/portal/listaConteudo.aspx?tipoConteudo=BMPFMBoln3w=)

## 2026-08-25: NT 2026.006 amarra a NF-e à transação de split payment

- O que mudou: o Portal NF-e publicou a NT 2026.006 v1.00, que cria o grupo YC na NF-e e NFC-e e o evento 110300, para vincular o documento fiscal à transação financeira sujeita ao split payment. No mesmo dia saiu o IT 2026.001 v1.01, com a tabela de meios de pagamento usada nessa vinculação. Implantação em homologação em 05/10/2026 e em produção em 03/11/2026.
- Impacto: é a peça que faltava entre a camada NF-e e a Plataforma Pública. Sem a vinculação não há como apurar corretamente o débito do fornecedor nem conceder o crédito ao adquirente, então quem emite nota e quem processa pagamento passam a compartilhar um contrato comum.
- Fonte: [Notas Técnicas](https://www.nfe.fazenda.gov.br/portal/listaConteudo.aspx?tipoConteudo=04BIflQt1aY=) e [Informes Técnicos](https://www.nfe.fazenda.gov.br/portal/listaConteudo.aspx?tipoConteudo=hXzemuyNHW4=) no Portal NF-e

## 2026-08-24: contrato da Plataforma Pública vai para a v1.1.0 e quebra o v0.0.10

- O que mudou: o CGIBS publicou o OpenAPI **v1.1.0** da Plataforma Pública de Split Payment junto com o Manual de Integração v1.1.0, e moveu o v0.0.10 para "versões anteriores". A mudança quebra o contrato: as 12 rotas de stream trocaram `{idPsp}/tributos` por `{cnpjRaizPspRecDir}/transacoes`, entraram três rotas do Mecanismo de Ocorrências (`/api/v1/moc/*`), o header `X-JWS-Signature` passou a ser obrigatório nas 43 operações e os schemas foram de 57 para 78, com 33 dos 55 comuns alterados. O manual acrescenta ainda que o Informe de Transação Atualizada perdeu o Pix Automático, que `numCodBarras` ficou fixo em 44 caracteres e que `dtHrRepasse` ganhou prazo-limite de envio.
- Impacto: quem integra a plataforma real precisa migrar. O `@splitbr/client` e o `@splitbr/mock` continuam gerados do v0.0.10 e, portanto, implementam o contrato anterior; o v1.1.0 já está vendorado no repositório, mas a migração é um major bump nos dois pacotes e ainda está em aberto.
- Fonte: [página do Split Payment no CGIBS](https://www.cgibs.gov.br/split-payment)

## 2026-08-04: NT 2025.002 sai para a v1.51

- O que mudou: a NT 2025.002 chegou à versão 1.51, com alteração de regras de validação (entre elas UB13-30, UB13-40, UB18-10, UB22-20 e VC02-30) e mudança no cronograma de implantação da UB12-10. A v1.50, de 03/06/2026, saiu da lista de documentos vigentes. A aprovação veio pelo Ato Técnico Conjunto RFB/CGIBS nº 1, de 31/07/2026, um veículo novo: as notas técnicas de Reforma Tributária passaram a ser formalmente aprovadas por esse tipo de ato.
- Impacto: quem valida NF-e contra as regras da NT precisa conferir a lista de validações alteradas antes das datas de corte de 01/09/2026 e 05/10/2026.
- Fonte: [Notas Técnicas no Portal NF-e](https://www.nfe.fazenda.gov.br/portal/listaConteudo.aspx?tipoConteudo=04BIflQt1aY=)

## 2026-08-03: piloto da Calculadora converge para a produção; divergência do `cTribNac` acabou

- O que mudou: no contrato do piloto, o campo `cTribNac` passou a aceitar só 4 dígitos (`^\d{4}$`), igual ao da produção, e a descrição do campo acompanhou. A divergência registrada aqui em 20/07/2026 deixou de existir, e na direção contrária à esperada: o piloto recuou para o comportamento da produção em vez de antecipar uma mudança dela. O contrato do piloto foi re-capturado e re-pinado no registro do splitbr.
- Impacto: quem tratava o piloto como prévia de uma flexibilização do `cTribNac` não tem mais essa expectativa para observar; produção e piloto agora dizem a mesma coisa nesse campo. Nenhuma mudança nos pacotes `@splitbr/client` e `@splitbr/mock`, que são gerados de outro contrato.
- Fonte: https://piloto-cbs.tributos.gov.br/servico/calculadora-consumo/api/api-docs e https://consumo.tributos.gov.br/servico/calcular-tributos-consumo/api/api-docs

## 2026-07-20: OpenAPIs da Calculadora e do Split Simplificado capturados; divergência piloto vs portal

- O que mudou: foram capturados e pinados no registro do splitbr (20/07/2026) os contratos OpenAPI da Calculadora de Tributos (produção e piloto, OAS 3.1.0, 36 rotas cada) e, pela primeira vez, o do Split Payment Simplificado (api-split, OAS 3.1.0, 2 rotas). Uma divergência de contrato entre piloto e produção foi documentada: no piloto, o campo `cTribNac` aceita 4 ou 6 dígitos; na produção (portal), só 4.
- Impacto: a produção é a referência estável para o codegen; o piloto antecipa mudanças. Os percentuais do split simplificado seguem indefinidos oficialmente.
- Fonte: https://consumo.tributos.gov.br/ (api-docs da Calculadora e do api-split)
- Atualização: a divergência do `cTribNac` descrita acima acabou em 03/08/2026, quando o piloto convergiu para a produção. Veja a entrada de 2026-08-03.

## 2026-07-19: Manual de Integração v1.0 e contrato OpenAPI da API de Split verificados

- O que mudou: o Manual de Integração da Plataforma Pública de Split Payment (v1.0) e o contrato OpenAPI da API (v0.0.10) foram verificados e pinados no registro do splitbr em 19/07/2026; ambos estão no portal de serviços da Receita, menu Manuais.
- Impacto: são a fonte primária que o client e o mock do splitbr seguem (headers obrigatórios, formatos de campo, contrato da API).
- Fonte: https://consumo.tributos.gov.br/ (menu Manuais)

## 2026-07-19: Minuta do Manual de Operações do Split Payment verificada

- O que mudou: a versão preliminar (minuta datada de jun/2026) do Manual de Operações do Split Payment, publicada nos arquivos da CGIBS, foi verificada e pinada no registro do splitbr em 19/07/2026.
- Impacto: ainda é minuta, então detalhes operacionais (como a semântica dos códigos de retorno) só ficam definitivos na versão final.
- Fonte: https://www.cgibs.gov.br/

## 2026-07-10: Novos pacotes de esquemas XML: PL 010e v1.02 e PL 010d v1.03

- O que mudou: o Portal NF-e publicou o Pacote de Liberação 010e v1.02 (incorpora a NT 2025.002 v1.40 e as NT 2026.002/003) e o PL 010d v1.03 (CNPJ alfanumérico, NT 2026.004 v1.01).
- Impacto: quem valida XML de NF-e/NFC-e contra esquema precisa atualizar para os pacotes novos.
- Fonte: https://www.nfe.fazenda.gov.br/portal/listaConteudo.aspx?tipoConteudo=BMPFMBoln3w=

## 2026-07-10: Calculadora de Tributos: componente api-regime-geral 1.2.4

- O que mudou: a distribuição offline da Calculadora (JAR, imagem Docker e código-fonte) traz o componente api-regime-geral na versão 1.2.4, com o banco normativo embutido (distribuição obtida em 10/07/2026).
- Impacto: instalações locais devem conferir a versão corrente no endpoint público de versão antes de confiar nas tabelas embutidas.
- Fonte: https://consumo.tributos.gov.br/servico/calcular-tributos-consumo/calculadora/calculadora-offline

## 2026-06-23: IT 2025.002 atualizado para v1.60

- O que mudou: o Informe Técnico 2025.002 chegou à v1.60, incorporando a atualização das tabelas de classificação tributária publicada em 23/06/2026.
- Impacto: validações que usam as tabelas do IT (CST x cClassTrib) devem migrar para a v1.60.
- Fonte: https://www.nfe.fazenda.gov.br/portal/listaConteudo.aspx?tipoConteudo=hXzemuyNHW4=

## 2026-06-03: NT 2025.002 chega à v1.50

- O que mudou: a Nota Técnica 2025.002 (Reforma Tributária do Consumo na NF-e/NFC-e) foi atualizada para a v1.50 em 03/06/2026, a versão corrente.
- Impacto: emissores e integradores devem conferir o histórico de alterações da NT antes de fechar layouts; a baseline vendorizada do splitbr acompanha a v1.50.
- Fonte: https://www.nfe.fazenda.gov.br/portal/listaConteudo.aspx?tipoConteudo=04BIflQt1aY=
