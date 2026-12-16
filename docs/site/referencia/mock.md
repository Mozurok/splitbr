---
title: "@splitbr/mock"
---

<!-- GERADO de packages/mock/README.md pelo scripts/site-sync-readmes.mjs; NAO editar aqui -->

# @splitbr/mock

Esta página é gerada do README do pacote a cada build.

[![npm](https://img.shields.io/npm/v/@splitbr/mock?color=cb3837&label=npm)](https://www.npmjs.com/package/@splitbr/mock)

Mock local da **Plataforma Pública do Split Payment** (IBS/CBS, LC 214/2025) para qualquer dev entender e testar o comportamento da plataforma. Você não precisa ser um PSP homologado (banco ou instituição de pagamento autorizada) para usar isto: o mock roda local, sem licença nenhuma.

A plataforma real é restrita a PSPs homologados. Este mock reproduz o contrato oficial na sua máquina: os sete fluxos documentados, o Mecanismo de Ocorrências, a assinatura `X-JWS-Signature`, a taxonomia de erros RFC 7807, a segregação em 3 passos e o streaming do Super Inteligente, mais um motor de caos e cenários que a plataforma real nunca vai te dar em homologação.

> **Aviso**: projeto independente e não oficial. Não é afiliado à RFB, ao Comitê Gestor do IBS, ao Serpro ou à Núclea. A fonte da verdade é o contrato oficial (OAS v1.1.1), embarcado com hash pinado. Quando o contrato mudar, o mock recusa subir com uma cópia adulterada.

> **Migrando da 0.2.x?** Esta versão serve o contrato oficial **v1.1.1**. `indPgtoIntegral` passou a ser rejeitado nos arranjos Pix, `cnpjRaizPspRecInd` passou a ser rejeitado no Boleto, as respostas de erro ganharam `resourceId`, e os códigos RSUP de "CBS em aberto" e "IBS corrigido" foram corrigidos (estavam trocados). Vindo da 0.1.x, veja também as mudanças da 0.2.0. O [guia de migração](https://mozurok.github.io/splitbr/migracao) cobre os dois saltos.

## Instalação e uso

```bash
# via npx
npx @splitbr/mock --port 8377

# via Docker (build a partir da raiz do monorepo)
docker build -f packages/mock/Dockerfile -t splitbr/mock .
docker run -p 8377:8377 splitbr/mock
```

Flags do CLI: `--port` (8377), `--host` (127.0.0.1), `--seed` (1, determinístico), `--stream-timeout` (6000 ms), `--resource-id-consulta` (liga o stub), `--verbose`.

## Uso com @splitbr/client

```ts
import { createSplitClient, type AssinadorRs256, type paths } from "@splitbr/client";

type Boleto = paths["/api/v1/boleto"]["post"]["requestBody"]["content"]["application/json"];

export function enviar(assinar: AssinadorRs256, body: Boleto) {
  const client = createSplitClient({ baseUrl: "http://127.0.0.1:8377", kid: "teste", assinar });
  return client.POST("/api/v1/boleto", { body });
}
```

Por padrão o mock aceita requisições sem `X-JWS-Signature` e confere a forma do JWS quando presente. Com `buildServer({ exigirAssinatura: true })` ele exige o header e assina as respostas de `/api/` com RS256, inclusive erros e 204. A entrada passa por validação de presença e forma, sem verificação criptográfica da assinatura do solicitante. Cada instância gera um par efêmero. Use `app.chavePublicaResposta` e o `kid` `splitbr-mock` com o exemplo de `verificarResposta` do [client](https://github.com/Mozurok/splitbr/tree/main/packages/client).

Os quatro headers do contrato anterior (messageId, correlationId, tenantId, timestamp) não existem mais desde o v1.1.0. O mock continua aceitando e ecoando o `correlationId` na resposta, por utilidade de depuração, mas nenhum deles é obrigatório.

## O que o mock cobre

| Fluxo | Endpoints | Arranjos |
|---|---|---|
| Transação Iniciada | `POST /api/v1/{arranjo}` | boleto, pix-automatico, pix-dinamico |
| Transação Atualizada | `PATCH /api/v1/{arranjo}` | boleto, pix-dinamico |
| Baixa (exceto pagamento) | `POST .../baixa-exceto-pagamento` | boleto, pix-automatico, pix-dinamico |
| Informe Preliminar de Pagamento | `POST .../informe-preliminar-pagamento` | os 6 arranjos |
| Segregação (3 passos) | `POST /api/v1/segregacao` → `POST .../lotes` → `POST /api/v1/segregacao/finalizacao` | os 6 arranjos |
| Retorno Super Inteligente | `GET /api/v1/out/.../stream/start` e `/{token}`, `DELETE /{token}` | boleto, pix-automatico, pix-dinamico |
| Consulta Retroativa | `GET /api/v1/retroativo/.../stream/start?nsuInicial=...&nsuFinal=...` | boleto, pix-automatico, pix-dinamico |
| MOC | `POST /api/v1/moc/solicitacao` e `/notificacao`, `GET /api/v1/moc/{cnpjRaizPspRecDir}/ocorrencias` | os 6 arranjos |

### Mudanças na 0.4.0

- Uma remessa aceita a substituição de lote enquanto aberta (201 para criação, 200 para atualização). Use a mesma raiz e `idLote` formado pelo `idInfSegr` mais seis dígitos. Repetir abertura ou finalização retorna 422.
- O MOC gera dois pareceres por solicitação, RFB para CBS e CGIBS para IBS. Notificações não geram parecer. A simulação alterna 01, 02 e 03. O 02 aprova metade, truncada em centavos. Para um centavo, o parcial vira integral. Valor zero resulta em recusa.
- O histórico contém apenas NSUs entregues até a abertura, com retenção de 72 h. Use o mesmo PSP, arranjo e fluxo em GET e DELETE. Guarde `proximoToken` mesmo no 204. Após perda de resposta, repita o último token antes de avançar. A inatividade de dois minutos ou o DELETE levam a 410 na leitura. Token desconhecido ou fora de escopo retorna 422. Há seis consultas `out` simultâneas por PSP. `agoraMs` controla os horários e a validade em testes.
- Em 201, `errors[].index` começa em 1 e `numErros` conta itens distintos. Um 400 pode incluir `errors` e `resourceId`. O mock rejeita falha de schema com 400 antes das regras por item. Não sobrescreve transações repetidas nem reabre baixadas ou pagas com PATCH.
- NSUs de consulta são strings de 1 a 19 dígitos com valor positivo. Valores monetários e totais aceitos vão de zero até valores inferiores a 2⁴⁶ reais, com até duas casas decimais. A validação incide sobre o número já interpretado pelo JavaScript.

Outras regras exercitadas pelo mock incluem matrizes M/O/N-E por arranjo aplicadas a partir de dados (`data/matrices/`), rejeição integral de lote com reenvio corrigido, cross-validação da finalização em centavos inteiros (1 centavo de divergência falha), long polling com rotação de token, 204 na janela vazia e teardown via DELETE.

## Caos e cenários

```bash
# armar um 503 com circuit breaker aberto
curl -X POST localhost:8377/_chaos -H 'content-type: application/json' \
  -d '{"circuito503": {"retryAfterSeconds": 60, "retryAllowed": false}}'

# limpar
curl -X DELETE localhost:8377/_chaos

# injetar uma divergência de CBS (evento RSUP101 no stream do PSP)
curl -X POST localhost:8377/_scenario/divergencia -H 'content-type: application/json' \
  -d '{"arranjo": "boleto", "cnpjRaizPspRecDir": "PSP00001", "chave": "CTRL000001", "tipo": "cbs-correcao", "procedimento": "padrao"}'
```

Flags de caos: `rate429`, as três variantes de 503 do manual (`circuito503` com circuit breaker, `indisponivel503` transitório, `manutencao503` janela programada), `erro500`, `timeout504`, `auth401` (variantes `cert-expirado`, `cert-invalido`, `token-invalido`), `forbidden403`. Os headers `X-Error-Type` em 400/422 e `X-Retry-Allowed` em 500 são convenções do simulador. Evite depender da presença deles na plataforma.

Cenários de divergência: `cbs-correcao`, `ibs-correcao`, `cbs-em-aberto`, `ibs-em-aberto`, calculados pelo procedimento `padrao` (proporcional por operação, mesma função pura do @splitbr/client) ou `simplificado` (percentual preestabelecido, Decreto art. 28). Atenção: os percentuais oficiais do simplificado (LC 214 art. 33: por setor econômico ou contribuinte, via atos RFB/CGIBS) ainda não foram publicados; o default do mock é um placeholder rotulado que espelha a alíquota-teste 2026 (CBS 0,9%, IBS 0,1%) e deve ser configurado por chamada quando os valores reais saírem.

## Limitações conhecidas

- O Manual de Segurança v1.0.0 lista um oitavo claim no JWS, `hashPayload`, que o Manual de Integração e o OpenAPI não pedem e que nenhum documento define. O mock confere os sete atributos do OpenAPI e não cobra o `hashPayload`.
- A janela padrão de 6 s pode ser alterada com `streamTimeoutMs`. Os limites efetivos do ambiente remoto podem variar.
- Os percentuais do Split Payment Simplificado não têm valores oficiais publicados (jul/2026); o default é placeholder rotulado, não uma tabela real.
- Autenticação é simulada (token fake + variantes de erro por flag). Não há mTLS real.
- Estado é em memória e zera a cada processo; use `--seed` para reprodutibilidade.
- A consulta por ResourceId ainda não foi especificada pelo manual; existe como stub atrás de `--resource-id-consulta` (responde 501).

## Licença

MIT. Os artefatos oficiais (spec, manuais) pertencem aos seus órgãos publicadores e são referenciados por hash, não redistribuídos além do contrato OAS necessário à validação.
