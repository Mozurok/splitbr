---
title: "@splitbr/client"
---

<!-- GERADO de packages/client/README.md pelo scripts/site-sync-readmes.mjs; NAO editar aqui -->

# @splitbr/client

Esta página é gerada do README do pacote a cada build.

[![npm](https://img.shields.io/npm/v/@splitbr/client?color=cb3837&label=npm)](https://www.npmjs.com/package/@splitbr/client)

> **Para quem é este pacote:** engenheiros integrando a Plataforma Pública diretamente, hoje PSPs (bancos e instituições de pagamento homologados) e provedores de conexão autorizados. Se você quer entender ou simular o split payment sem essa licença, comece pelo [@splitbr/mock](https://github.com/Mozurok/splitbr/tree/main/packages/mock) e pelo [guia em português claro](https://mozurok.github.io/splitbr/split-payment) do site.

> Client TypeScript tipado para a Plataforma Pública do Split Payment (IBS/CBS, os dois tributos novos da Reforma Tributária, LC 214/2025), gerado a partir do OpenAPI oficial com hash pinado.

**Avisos:** esta biblioteca não é aconselhamento jurídico nem tributário. Não tem afiliação com RFB, CGIBS, Serpro ou Núclea. O comportamento deriva de especificações oficiais públicas (spec v1.1.1) e pode mudar; confira sempre a fonte primária.

> **Migrando da 0.2.x?** Esta versão acompanha o contrato oficial **v1.1.1**, publicado em 24/09/2026, e quebra compatibilidade nos tipos: `indPgtoIntegral` saiu dos arranjos Pix, `cnpjRaizPspRecInd` saiu do Boleto, e as respostas 403, 410, 422 e 500 passaram a usar `resourceId` sem `errors` (o 400 admite os dois). Vindo da 0.1.x, a mudança maior é a da 0.2.0 (assinatura `X-JWS-Signature` e rotas de stream renomeadas). O [guia de migração](https://mozurok.github.io/splitbr/migracao) cobre os dois saltos.

## O que vem dentro

- **Client tipado** para os 35 endpoints da plataforma (todos os arranjos da Etapa 1: boleto, Pix Dinâmico/Automático/Estático, TED, TEF, mais o Mecanismo de Ocorrências), sobre [openapi-fetch].
- **Assinatura `X-JWS-Signature` automática** em toda requisição: canonicalização JCS (RFC 8785), protected header com os sete atributos obrigatórios e JWS Compact Detached (RFC 7515), como manda o capítulo 8 do Manual de Integração v1.1.1. **A chave privada não entra no pacote**: você fornece um callback que faz a operação RS256, e ele pode ser um HSM ou um KMS. O Manual de Segurança v1.0.0 cita um oitavo claim, `hashPayload`, que o Manual de Integração e o OpenAPI não pedem e que nenhum documento define; o client segue o contrato do OpenAPI até isso ser reconciliado.
- **O corpo enviado é o corpo assinado.** O `b64: false` do contrato faz a assinatura cobrir o payload cru, então o client serializa uma vez só e manda exatamente aqueles bytes. É o erro mais caro dessa integração, e ele fica resolvido por construção.
- **Erros RFC 7807 tipados**: corpos `application/problem+json` viram `ProblemDetail`, com `Retry-After` (segundos), `X-Circuit-Breaker`, `X-Retry-Allowed` e `X-Error-Type` expostos como campos.
- **Fórmula de segregação** como função pura standalone: `R = min((Vp/Vt) × C; C; A)` por tributo, aritmética inteira em centavos (BigInt), truncamento sempre PARA BAIXO em 2 casas, sem ponto flutuante no caminho de cálculo.
- **Tipos de domínio**: as 5 categorias de valor (Informado, Corrigido, Em Aberto, Segregado, Aplicado), papéis de PSP e tributos.

## Uso

```ts
import { createSplitClient, calcularSegregacao, type paths, type SplitClientOptions } from "@splitbr/client";

type Boleto = paths["/api/v1/boleto"]["post"]["requestBody"]["content"]["application/json"];

export async function iniciarBoleto(opcoes: SplitClientOptions, body: Boleto) {
  const client = createSplitClient(opcoes);
  return client.POST("/api/v1/boleto", { body });
}

// Fórmula de segregação (valores em centavos inteiros, por tributo):
const segregadoCbs = calcularSegregacao({
  valorPagoCentavos: 5_000,
  valorOriginalCentavos: 10_000,
  informadoCentavos: 900,
  emAbertoCentavos: 10_000,
}); // => 450
```

## Mudanças na 0.4.0

Passe `baseUrl`, `kid` e `assinar` nas opções. O callback `assinar` recebe os bytes prontos para RS256 e devolve a assinatura crua. O client injeta `X-JWS-Signature`, inclusive quando o tipo bruto `paths` exige o header. GET e DELETE sem corpo usam zero bytes após o ponto do JWS. Uma string JSON vazia continua contendo duas aspas.

Para validar retornos, forneça também `verificarResposta`. O client confere a forma do JWS e entrega ao callback a entrada de assinatura com os bytes recebidos, a assinatura e o cabeçalho protegido. Header ausente ou inválido e retorno `false` geram `ErroDeAssinatura` antes de expor os dados, inclusive em erros HTTP e 204. Sem o callback, a resposta não é verificada.

```ts
import { createVerify, type KeyObject } from "node:crypto";
import type { VerificadorResposta } from "@splitbr/client";

export function verificador(chaveConfiavel: KeyObject, kid: string): VerificadorResposta {
  return (entrada, assinatura, protegido) => {
    if (protegido.kid !== kid) return false;
    const v = createVerify("RSA-SHA256");
    v.update(entrada);
    return v.verify(chaveConfiavel, assinatura);
  };
}
```

Obtenha a chave pública por um canal de confiança. A aplicação controla rotação, validade temporal e prevenção de reuso. A convenção para mensagens vazias e o formato de `hashPayload` ainda dependem de confirmação oficial. O client segue os sete atributos do OpenAPI.

Use inteiros seguros em centavos para `calcularSegregacao`. O helper rejeita entradas imprecisas. O JCS rejeita Unicode inválido e serializa lacunas em arrays como `null`.

## Requisitos

- Node.js >= 22 (ESM).

## Regeneração de tipos

Os tipos são gerados de `vendor/swagger/openapi-v1_1_1.json` (hash pinado em `vendor/MANIFEST.md`); o script de codegen recusa rodar se o spec em disco divergir do hash. Nada aqui busca a API viva em tempo de build.

## Licença

MIT. Uma versão em inglês desta documentação pode ser adicionada futuramente como seção secundária.

[openapi-fetch]: https://openapi-ts.dev
