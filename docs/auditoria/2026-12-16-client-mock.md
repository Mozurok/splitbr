# Auditoria do Splitbr 0.3.1 · 16/12/2026

**0 P0 identificados, 5 P1 e 8 P2.** Recomendo resolver os P1 antes de usar o mock como critério de aprovação de uma integração. O primeiro risco para quem usa o client é a assinatura das 19 operações sem corpo. Não houve chamada à Plataforma Pública com credenciais, tráfego real ou comprovação de incidente em produção.

A prioridade considera o impacto no produto. P0 corresponde a incidente crítico comprovado ou impossibilidade generalizada de operar. P1 corresponde a uma família de operações comprometida ou a um resultado incorreto em um fluxo central do simulador. P2 corresponde a incompatibilidade localizada, tratamento de limites ou diagnóstico enganoso. Cada linha agrupa causas relacionadas e pode exigir mais de um teste.

| Prioridade | ID | Componente | Risco |
|---|---|---|---|
| P1 | A1 | Client | Assinatura incompatível com o corpo em GET e DELETE |
| P1 | A2 | Mock | Correções válidas de lote falham e duplicatas indevidas passam |
| P1 | A3 | Mock | Remessa aceita outro PSP ou identificador de lote incompatível |
| P1 | A4 | Mock | Pareceres e valores de estorno incorretos |
| P1 | A5 | Mock | Stream mistura escopos e antecipa mensagens na consulta retroativa |
| P2 | B1–B8 | Ambos | Respostas assinadas, erros por item, transições, validação, JCS, precisão, tempo e tipagem |

[Diagnóstico local](verificar-0.3.1.mjs) · [Runbook para o Skydive](skydive-2026-12-16.md) · [Manifesto e hashes](../../vendor/MANIFEST.md)

> **Acompanhamento.** Este relatório preserva o diagnóstico da 0.3.1. A [versão 0.4.0](../releases/0.4.0.md) contém as correções locais e a lista de verificações externas em aberto. O script usa os bundles presentes no momento da execução. Para ver os resultados anteriores, use os pacotes compilados da tag v0.3.1.

## O que foi conferido

- `main` em `e18b4a0` e tag `v0.3.1` em `e264754`, sem diferenças em `packages/` e `vendor/`. O registro npm indicou 0.3.1 para [client](https://www.npmjs.com/package/@splitbr/client/v/0.3.1) e [mock](https://www.npmjs.com/package/@splitbr/mock/v/0.3.1). Conferi a integridade SHA-512 dos dois pacotes e comparei os arquivos publicados com o build local. Apenas os manifestos diferem pela preparação para publicação, inclusive a referência do mock ao client 0.3.1.
- A [página do CGIBS](https://www.cgibs.gov.br/split-payment) lista OpenAPI e Integração 1.1.1, Operações, Tempos e Redes 1.0.1, Segurança e Habilitação 1.0.0. O [Ato Técnico Conjunto 15, publicado em 15/12](https://www.cgibs.gov.br/atos-tecnicos-conjuntos), trata de NFS-e. A listagem consultada não indica substituição do contrato da Plataforma.
- **Limite da evidência.** O índice foi legível pela web. O acesso direto ao CGIBS expirou, inclusive o ZIP do OpenAPI. Não confirmei a identidade dos bytes publicados hoje. As cópias locais dos seis PDFs e das extrações conferem com o manifesto. O [OAS local](../../vendor/swagger/openapi-v1_1_1.json) e o embarcado têm SHA-256 `739f955c994791ea0fdbbe96cd554df33459ebf4356d6a8adc7c5a9a359dc1b8`. O gerador em diretório temporário reproduziu o arquivo TypeScript sem diferenças. O Context7 não indexou a Plataforma e serviu documentação geral de openapi-fetch, sem a versão exata. Os testes usam os pacotes instalados.
- `pnpm drift-check` terminou com três `MATCH` da família Calculadora e `UNREACHABLE` do CGIBS após cinco tentativas. Os três primeiros alvos não geram estes pacotes. O código de saída zero não confirma o quarto alvo.
- Build e typecheck passaram. No Node 26.3.0 passaram 74 testes do client, 123 do mock e 41 dos scripts. Os 197 dos pacotes passaram também em 22.22.3 e 24.22.1. A primeira tentativa de E2E foi bloqueada pelo loopback do sandbox e passou com a permissão de rede local. O build avisou sobre a futura remoção do gerador tsgo usado com TypeScript 7.0.
- As 43 operações dos 35 caminhos responderam em uma varredura local de roteamento com entradas vazias ou sintéticas. Isso verifica presença, sem cobrir todas as combinações válidas. Comparei propriedades e obrigatoriedade das matrizes de transação com o OAS. `dtHrDisp` é acrescentado na resposta HTTP, fora da matriz. A fórmula para centavos seguros e os 12 códigos RSUP conferem com Operações §§5.2–5.3 e Integração cap. 6. Operações §5.4 limita a proporcionalidade a Boleto, Pix Dinâmico e Pix Automático.
- `pnpm audit --prod` não apontou avisos conhecidos no lockfile. A auditoria completa encontrou **9 avisos de desenvolvimento** na cadeia do site via VitePress, Vite 5.4.21 e esbuild 0.21.5. São 1 alto, 7 moderados e 1 baixo. O [aviso alto](https://github.com/advisories/GHSA-587h-7wmj-h5pm) afeta Windows. Tratar a atualização do site separadamente e repetir build e auditoria. Esses avisos ficam fora da contagem dos dois pacotes.

## Como reproduzir

Na raiz, com as dependências instaladas, execute os comandos abaixo. O último usa os bundles, chaves RSA efêmeras, transporte em memória e dados fictícios. Ele imprime observações. Seu código de saída não atesta conformidade.

```sh
pnpm build
pnpm -r typecheck
pnpm test
node docs/auditoria/verificar-0.3.1.mjs
```

As referências de seção abaixo apontam para os textos locais de [Integração](../../vendor/manual/split-payment-manual-de-integracao-v1.1.1.txt), [Operações](../../vendor/manual/split-payment-manual-de-operacoes-v1.0.1.txt), [Tempos](../../vendor/manual/split-payment-manual-de-tempos-v1.0.1.txt) e [Segurança](../../vendor/manual/split-payment-manual-de-seguranca-v1.0.0.txt). Linhas de código correspondem à versão auditada.

## P1 · Corrigir primeiro

### A1 · O client assina duas aspas para uma mensagem de zero bytes

[headers.ts L37–61](../../packages/client/src/headers.ts#L37) passa uma string vazia a [assinatura.ts L126–136](../../packages/client/src/assinatura.ts#L126). O JCS serializa essa string como dois bytes `22 22` em hexadecimal. O transporte recebe zero bytes. Reproduzi a diferença nos 13 GET e 6 DELETE do OAS. Na verificação independente de RS256 sobre os bytes enviados, o POST de controle passou e os exemplos GET e DELETE falharam. O [teste atual](../../packages/client/test/headers.test.ts) verifica a forma do header no GET.

**Aceite.** Distinguir ausência de corpo de uma string JSON vazia. Para payload de zero bytes, a entrada termina imediatamente após o ponto, conforme a [RFC 7797 §3](https://www.rfc-editor.org/rfc/rfc7797.html#section-3). Verificar a assinatura com o corpo recuperado de cada Request, incluindo POST e PATCH. Obter vetor oficial antes de afirmar como a plataforma trata ausência de conteúdo. Segurança §6.2 menciona `hashPayload`, ausente da lista de Integração cap. 8. O formato continua pendente de evidência oficial.

### A2 · A máquina de estados inverte as regras de reenvio

[segregacao-fsm.ts L75–78, 124–130 e 165–170](../../packages/mock/src/domain/segregacao-fsm.ts#L75) compara hashes antes de validar o estado. [As rotas](../../packages/mock/src/routes/segregacao.ts) reciclam o identificador de processamento. Integração §§3.6.1–3.6.3 e cap. 9, mais `PPResponseOkLoteAtualizado`, estabelecem as regras abaixo.

| Operação | Observado | Esperado |
|---|---:|---:|
| Repetir abertura idêntica | 200 | 422 |
| Corrigir CBS de 9 para 8 no mesmo lote aberto | 422 | 200 |
| Repetir finalização idêntica | 200 | 422 |
| Reenviar lote anterior após fechar | 200 | 422 |

**Aceite.** Guardar a contribuição de cada lote. Validar tudo antes de substituir, descontar a contribuição antiga e somar a nova uma única vez. A correção deve permitir fechar por 8 e recusar 9. Uma correção inválida preserva o lote aceito. Gerar um novo `resourceId` por solicitação processada. Rever [testes de segregação L110–130, 175–185 e 211–219](../../packages/mock/test/segregacao-fsm.test.ts#L110) que exigem os resultados antigos.

### A3 · Lote e fechamento deixam de conferir a identidade da remessa

[rotas de segregação L40–48, 93–106 e 139–155](../../packages/mock/src/routes/segregacao.ts#L40) não transmitem a raiz do PSP à [máquina de estados](../../packages/mock/src/domain/segregacao-fsm.ts#L13). Em três remessas separadas troquei só o PSP do lote, só o prefixo de `idLote` ou só o PSP da finalização. Os três fluxos terminaram em 201.

**Aceite.** Guardar a raiz informada na abertura. Divergência no passo 2 ou 3 deve retornar 422 sem alterar estado ou somas, conforme Integração §§3.6.2–3.6.3. Exigir que os 34 primeiros caracteres do lote sejam o `idInfSegr` da rota, seguidos de seis dígitos, conforme `DadosLoteSegRequest`. O código específico para prefixo divergente requer confirmação.

### A4 · O MOC simula decisões e valores de estorno incorretos

[moc.ts L26–99](../../packages/mock/src/routes/moc.ts#L26) inverte 02 e 03, usa o valor da CBS também para IBS e preenche a data de envio com a do pagamento. Com CBS 9 e IBS 1, o parecer 01 de IBS retornou 9. O mock gerou parecer de estorno até para uma notificação. Integração §3.9.4 descreve consulta de respostas às solicitações de estorno. Operações §10.4 prevê avaliações separadas por órgão.

| Parecer oficial | Retorno observado | Falha no schema de Boleto |
|---|---|---|
| 01 aceita | Deferido | Aprovação com 15 caracteres, exige 20 |
| 02 aceita parcialmente | Indeferido | Falta aprovação obrigatória |
| 03 não aceita | Deferido parcialmente | Aprovação proibida presente |

**Aceite.** Validei os três retornos com `MocOcorrenciaRetornoBoleto` e os três falharam. Validar cada resposta contra o schema correspondente nos seis arranjos. Derivar o montante do tributo e da decisão, separar os órgãos e as datas e impedir que uma notificação sozinha gere parecer de estorno. Substituir o [teste que exige a regra invertida](../../packages/mock/test/moc.test.ts#L204).

### A5 · O stream ignora o escopo na continuação e inclui mensagens inéditas no histórico

[stream.ts L37, 72–79 e 125–132](../../packages/mock/src/routes/stream.ts#L37) usa apenas o token ao continuar ou encerrar. Um token do PSP fictício 12345678 usado na rota de 87654321 devolveu 200 e a mensagem do primeiro. [queue.ts L88–115 e 148–160](../../packages/mock/src/stream/queue.ts#L88) permite que um `nsuFinal` explícito substitua o limite de entregas. Antes de qualquer entrega no fluxo principal, o histórico de 1 a 5 retornou 200. O [teste L209](../../packages/mock/test/stream.test.ts#L209) começa com publicação sem consumo.

**Aceite.** Associar GET e DELETE a arranjo, raiz e tipo de fluxo. Recusar escopo errado sem consumir ou encerrar o token válido. Congelar na abertura os NSUs já entregues, intersectar com intervalo e stream solicitado e testar os três modos de Integração §3.8. Uma consulta sem entregas anteriores deve produzir 204 com token. Esta evidência se limita ao simulador local.

## P2 · Incompatibilidades localizadas

### B1 · Falta assinatura nas respostas do mock

Integração cap. 8 prevê JWS nas respostas de todos os endpoints. O [plugin do mock](../../packages/mock/src/plugins/headers.ts#L38) trata apenas a entrada. Nenhuma resposta da varredura das 43 operações incluiu a assinatura. Confirmei também em 200, 201 e 400 de fluxos específicos. O [client](../../packages/client/src/client.ts#L28) instala apenas a assinatura de saída. Um integrador pode fazer a validação por conta própria, mas os exemplos não demonstram isso.

**Aceite.** Oferecer assinatura de respostas no modo estrito com chave de teste e demonstrar verificação no consumidor antes de confiar no corpo. Cobrir sucesso, erro e 204 com a convenção oficial. Explicitar que `exigirAssinatura` só confere presença e forma na entrada. A escolha de permitir uso local sem par de chaves já está documentada.

### B2 · Erros apontam o item errado e contam campos

[transacao.ts L99–115](../../packages/mock/src/routes/transacao.ts#L99) e [matrices.ts L107–115](../../packages/mock/src/domain/matrices.ts#L107) usam índices internos a partir de zero. [util.ts L25–32 e 63–71](../../packages/mock/src/routes/util.ts#L25) conta entradas da lista de erros. Um PATCH misto devolveu `index: 0` no primeiro item. Um único item com dois campos proibidos produziu `numErros: 2`. O 400 de Boleto traz `erros` em formato interno. O OAS ainda documenta `errors` e `resourceId` juntos em `PPResponseBadRequest`, apesar da generalização no [README do client](../../packages/client/README.md).

**Aceite.** Preservar índices internos na filtragem, converter para 1..n na resposta e contar itens rejeitados distintos. Assegurar que válidos mais rejeitados correspondam ao tamanho da lista. Usar o schema específico de cada erro. Confirmar o tratamento de listas parcialmente inválidas por schema e das totalmente inválidas antes de fixar 400 ou 201 fora dos casos claros de Integração §5.1. Diferenciar cabeçalhos simulados do mock dos garantidos pela tabela das páginas 47–49, especialmente `X-Error-Type` em 400/422 e `X-Retry-Allowed` em 500.

### B3 · Atualização reabre transação baixada e existe uma rota adicional

[transacao.ts L19–57](../../packages/mock/src/routes/transacao.ts#L19) registra PATCH para os três arranjos e sempre muda o estado para atualizada. Após baixa de Boleto, PATCH retornou 201 e reabriu o registro. PATCH de Pix Automático com apenas o envelope também retornou 201. O [validador](../../packages/mock/src/routes/util.ts#L63) pula a verificação quando não encontra a operação.

**Aceite.** Restringir PATCH a Boleto e Pix Dinâmico, conforme OAS e Operações pp. 18–19. Verificar no boot a igualdade entre métodos e caminhos oficiais e implementados, com exceções explícitas para rotas auxiliares. Impedir que uma alteração fiscal reabra uma transação encerrada. Testar também novo POST de uma chave existente, pois [memory.ts](../../packages/mock/src/store/memory.ts#L61) substitui o registro diretamente.

### B4 · Parâmetros e escala monetária aceitam formatos inválidos

[stream.ts L66–107](../../packages/mock/src/routes/stream.ts#L66) e [moc.ts L103–124](../../packages/mock/src/routes/moc.ts#L103) não aplicam todos os schemas de parâmetros. Uma raiz de um caractere recebeu 204 e `nsuInicial=1e0` encontrou o NSU 1. O contrato exige raiz alfanumérica de oito posições e NSU textual de 1 a 19 dígitos. [load.ts](../../packages/mock/src/spec/load.ts#L39) usa tolerância para múltiplos decimais e aceitou `vlInf: 10.00001` como válido.

**Aceite.** Validar parâmetros antes da conversão, preservar NSUs longos sem arredondar e rejeitar frações reais de centavo. Manter testes positivos com 10,02 e 19,99. Distinguir erros de formato de regras de negócio.

### B5 · JCS e leitura de JWS tratam entradas inválidas de modo inconsistente

[jcs.ts L54–66](../../packages/client/src/jcs.ts#L54) aceita um substituto UTF-16 isolado e gera o texto JSON inválido `[1,,3]` para um array esparso. A [RFC 8785 §3.2.2.2](https://www.rfc-editor.org/rfc/rfc8785.html#section-3.2.2.2) exige falha para Unicode inválido. O caso do array afeta o helper direto. O middleware recebe JSON já serializado. Em [assinatura.ts L175–185](../../packages/client/src/assinatura.ts#L175), um protected header que decodifica para JSON nulo causa TypeError, reproduzido como 500 no mock.

**Aceite.** Validar Unicode em nomes e valores, recusar ou normalizar lacunas de forma consistente e assegurar que todo resultado seja JSON válido. Decodificar UTF-8 e conferir se o header é objeto antes de acessar propriedades. Testar diagnóstico sem exceção e rejeição 4xx no mock.

### B6 · A conversão monetária perde centavos nos extremos

[segregacao.ts L15–23 e 34–56](../../packages/client/src/domain/segregacao.ts#L15) aceita inteiros inseguros. O decimal textual 9007199254740993 já perde precisão ao virar número antes do cálculo em BigInt. Com proporção 2/3 há diferença de um centavo. No [mock L49–53](../../packages/mock/src/domain/segregacao-fsm.ts#L49), converter 35184372088832.02 reais por multiplicação e arredondamento produz 3518437208883203 centavos em vez de 3518437208883202. Nesse segundo caso o resultado correto cabe em inteiro seguro.

**Aceite.** Definir o domínio exato suportado, recusar inteiros inseguros no client e usar representação decimal exata ou rejeição explícita fora da faixa suportada no mock. Testar limites e somatórios antes de converter para número. A regra proporcional em si confere com o manual.

### B7 · Encerramento, espera e retenção do stream divergem

Após DELETE 204, o próximo GET recebe 422, igual a um token desconhecido. Integração §§3.7.2 e 3.8.2 e as respostas `PPResponseGone*` distinguem 410 para stream encerrado. [queue.ts](../../packages/mock/src/stream/queue.ts#L138) remove o token e não guarda prazo. O [servidor](../../packages/mock/src/server.ts#L70) e o [CLI](../../packages/mock/bin/splitbr-mock.mjs#L15) adotam 25 s. Integração §3.7 descreve 6 s ajustáveis e até seis conexões ajustáveis, e §3.7.3 informa validade de 2 min. Tempos p. 21 estabelece retenção retroativa de 72 h. [stream.ts L48–58](../../packages/mock/src/routes/stream.ts#L48) recria `dtHrDisp` na leitura.

**Aceite.** Usar relógio injetável, datar a disponibilização uma única vez e testar limites com avanço de tempo. Distinguir expirado e inexistente, aplicar retenção e atualizar os defaults e o README. Testar a retomada após perda de resposta separadamente do reuso concorrente de token. A duração efetiva configurada em homologação continua pendente.

### B8 · O exemplo TypeScript exige que o usuário forneça o header automático

[client.ts](../../packages/client/src/client.ts#L28) expõe o contrato bruto de [platform.ts L3942–3954](../../packages/client/src/generated/platform.ts#L3942). Em compilação estrita contra `dist/index.d.mts`, a chamada do README com corpo já tipado falhou com TS2345 por falta de `params`. A mesma chamada com header fictício compilou. O [E2E L41–53](../../packages/mock/test/e2e-client.test.ts#L41) contorna o erro dessa forma.

```ts
import type { createSplitClient, paths } from "@splitbr/client"
declare const client: ReturnType<typeof createSplitClient>
declare const body: paths["/api/v1/boleto"]["post"]["requestBody"]["content"]["application/json"]
client.POST("/api/v1/boleto", { body })
```

**Aceite.** Manter o OAS original e expor no client uma assinatura de chamada que dispense apenas o header injetado. Compilar exemplos sem placeholders e preservar a exigência de corpo, path e query obrigatórios.

## Ordem de correção sugerida

1. Corrigir A1 e cobrir B1 com verificação independente. Resolver a convenção oficial de mensagens vazias e `hashPayload` com o [runbook](skydive-2026-12-16.md).
2. Reescrever as expectativas antigas de A2–A5 usando exemplos do manual e validar os corpos de resposta contra o OAS. Incluir cenários de falha sem mutação de estado.
3. Fechar B2–B8, repetir a matriz Node 22 e 24 e testar os exemplos contra os pacotes empacotados. Guardar a evidência dos hashes externos separada da suíte local.

Esta auditoria não alterou os pacotes, dependências, contratos ou testes existentes. A cobertura inclui inspeção estática, testes automatizados e casos dirigidos. Não certifica homologação, implantação, mTLS ou comportamento de serviços privados.
