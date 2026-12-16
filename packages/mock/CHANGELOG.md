# Changelog

## 0.4.0 (2026-12-16)

Mantém o OpenAPI v1.1.1. Há mudanças incompatíveis com a 0.3.x. Consulte o [guia de migração](https://mozurok.github.io/splitbr/migracao).

- Uma correção de lote substitui os totais anteriores com 200. A remessa confere a raiz do PSP, o prefixo do lote e o estado antes de mudar os saldos.
- O MOC separa as decisões de CBS e IBS e limita os pareceres a solicitações. A aprovação parcial de 50% é uma convenção de teste.
- Streams isolam PSP, arranjo e fluxo. O histórico respeita entregas anteriores e retenção de 72 h. A espera padrão passa para 6 s, com seis consultas simultâneas por PSP e expiração por inatividade em 2 min.
- O modo `exigirAssinatura` assina respostas com uma chave efêmera de teste. A validação das requisições continua limitada à presença e à forma.
- Os índices de erro começam em 1 e `numErros` conta itens. A inicialização confere as 43 operações contra o contrato. PATCH de Pix Automático foi removido. Transações encerradas permanecem encerradas.
- Parâmetros, NSUs e valores monetários passam por validação mais estrita. Os totais usam centavos inteiros e a faixa suportada termina antes de 2⁴⁶ reais.

## 0.3.1 (2026-12-09)

Sem mudança de comportamento nem de contrato: continua servindo o **OpenAPI v1.1.1**.

- **Segurança:** a dependência mínima do `fastify` sobe para 5.12.8. As versões anteriores à 5.12.2 tinham falhas de validação de corpo, de cabeçalho e de URL (GHSA-667r-xxjv-c9mm, GHSA-p68q-wchp-6fh7, GHSA-hwr6-493r-vm6h, GHSA-9q9j-q6p8-xq58), além de negação de serviço por HTTP/2 no `find-my-way` e confusão de host no `fast-uri`. Quem roda o mock em rede compartilhada deve atualizar.
- Imagem Docker e lockfile resolvem as versões corrigidas de `fast-uri` e `find-my-way`.

## 0.3.0 (2026-10-22)

**Quebra compatibilidade.** Serve o contrato oficial **OpenAPI v1.1.1**, publicado pelo CGIBS em 24/09/2026. Veja o [guia de migração](https://mozurok.github.io/splitbr/migracao).

- Spec embarcado e trava de hash agora são do v1.1.1.
- Matrizes pelo Manual de Integração v1.1.1: `indPgtoIntegral` passa a ser rejeitado em Pix Dinâmico e Pix Automático, `cnpjRaizPspRecInd` passa a ser rejeitado no Boleto.
- Toda resposta de erro em `/api/` traz `resourceId` (capítulo 9 do manual). As rotas utilitárias não consomem o contador.
- **Correção: códigos RSUP.** Os finais 2 e 3 estavam trocados desde a primeira versão. Pelo capítulo 6 do manual: x01 CBS corrigido, x02 CBS em aberto, x03 IBS corrigido, x04 IBS em aberto. Quem testava `ibs-correcao` esperando `RSUP102` passa a receber `RSUP103`.
- **Correção: Baixa de Boleto.** A 0.2.0 exigia `numPgto`, campo que o contrato removeu na v1.1.0, e rejeitava uma baixa válida.
- **Correção: `cnpjRaizPspRecInd` no TEF** era aceito, mas o manual o marca como N/E.
- README: o exemplo de uso não passa mais o `tenantId` que o client removeu na 0.2.0, e a consulta retroativa aparece com `nsuInicial`/`nsuFinal`.

## 0.2.0 (2026-09-04)

**Quebra compatibilidade.** Serve o contrato oficial **OpenAPI v1.1.0**, publicado pelo CGIBS em 24/08/2026. Veja o [guia de migração](https://mozurok.github.io/splitbr/migracao).

- Spec embarcado e trava de hash agora são do v1.1.0: 35 rotas.
- **Mecanismo de Ocorrências (3.9)**: três rotas novas (`POST /api/v1/moc/solicitacao`, `POST /api/v1/moc/notificacao`, `GET /api/v1/moc/{cnpjRaizPspRecDir}/ocorrencias`), com resposta simulada determinística da RFB/CGIBS, para o ciclo fechar sem a plataforma real.
- **Assinatura `X-JWS-Signature`**: o mock confere a forma do protected header quando ele vem, e não exige que venha, para `npx splitbr-mock` seguir utilizável sem par de chaves. `buildServer({ exigirAssinatura: true })` liga o comportamento fiel ao contrato.
- **Os quatro headers antigos deixaram de ser exigidos.** Continuam aceitos, e o `correlationId` continua ecoado na resposta.
- As 12 rotas de stream mudaram de caminho: `{idPsp}/tributos` virou `{cnpjRaizPspRecDir}/transacoes`. A chave do corpo de resposta acompanhou (`tributos` para `transacoes`), e a consulta retroativa troca `fromNsu`/`toNsu` por `nsuInicial`/`nsuFinal`.
- `dtHrDisp` passa a ser emitido no Retorno Super Inteligente; `nsuId` sai como string.
- Matrizes M/O/N-E atualizadas para os campos renomeados. O MOC não ganhou matriz de propósito: o próprio spec já codifica a regra por arranjo com `oneOf`, `required` e `additionalProperties: false`, e duplicar isso criaria duas fontes da verdade.

## 0.1.1 (2026-09-04)

Release de vigilância: nenhuma mudança de comportamento, de rotas ou de dados. O que muda é o que o pacote diz sobre si.

- Aviso no README: o contrato oficial da Plataforma saiu para a **v1.1.0** em 24/08/2026 e este mock continua reproduzindo a v0.0.10. A v1.1.0 renomeia as 12 rotas de stream, acrescenta 3 rotas do Mecanismo de Ocorrências, torna `X-JWS-Signature` obrigatório e retira o Pix Automático do Informe de Transação Atualizada. O mock segue fiel à v0.0.10 e continua servindo para aprender o mecanismo; a migração é um major bump e está em aberto.
- `prepublishOnly` roda build, typecheck e testes antes de publicar.

## 0.1.0 (2026-07-21)

- Mock local da Plataforma Publica do Split Payment (spec oficial OAS v0.0.10, pinado por hash).
- Sete fluxos: Transacao Iniciada/Atualizada/Baixa, Informe Preliminar (6 arranjos), Segregacao em 3 passos, Retorno Super Inteligente e Consulta Retroativa (long polling com token de posicao).
- Matrizes M/O/N-E das secoes 3.1-3.6 do manual como dados (data/matrices/).
- Rejeicao integral de lote e cross-validacao da finalizacao em centavos inteiros.
- Chaos flags (429, 503 + circuit headers, 500, 504, variantes 401, 403) e motor de cenarios RSUPxxx com os dois procedimentos de calculo (padrao e simplificado).
- Stub da consulta por ResourceId atras de flag.
- CLI (splitbr-mock) e imagem Docker multi-stage (node:24-slim).
