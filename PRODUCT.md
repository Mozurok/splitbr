# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary (confirmed 2026-12-09): developers at PSPs (payment service providers) and fintechs who will integrate with the Plataforma Pública do Split Payment (IBS/CBS, LC 214/2025). Their job is to build and test the integration before they have, or without needing, homologated access to the real platform.

Secondary: people who want to understand what split payment changes for their company. They are served by the plain-language guide pages, not by the landing page.

## Product Purpose

splitbr is an open source toolkit for Brazil's Split Payment, for Node/TypeScript. The real platform is restricted to homologated PSPs; splitbr lets anyone run a faithful local simulation of the official contract and gives integrators a typed client generated from the official OpenAPI. Success on the landing page: a PSP or fintech developer runs the local mock (`npx @splitbr/mock`) and follows the 10-minute tutorial.

## Positioning

Every package is generated from the official contract, vendored with pinned SHA-256 hashes, and a weekly drift check compares the official sources with what is pinned. When the government publishes a new contract, it becomes an issue and a release, never a silent change. The project tracks the versions of the official artifacts (Plataforma OAS, manuals, NT/IT 2025.002, Calculadora) as a running record.

## Operating Context

- Packages: `@splitbr/mock` (the whole platform running locally: 7 documented flows, M/O/N-E field matrices, 3-step segregation, long polling, chaos engine, RSUP divergence scenarios) and `@splitbr/client` (typed SDK, `X-JWS-Signature` middleware where the private key stays with the user, typed RFC 7807 errors, the segregation formula as a pure function).
- Site: VitePress 1.6.4 on GitHub Pages at https://mozurok.github.io/splitbr/, pt-BR, light by default with dark mode.
- Sources tracked: CGIBS Split Payment page, Portal NF-e (NT, IT, XML schemas), Calculadora version endpoint, Receita Federal news.

## Capabilities and Constraints

- Independent and unofficial: not affiliated with RFB, CGIBS, Serpro or Núclea. This disclaimer must stay visible.
- The official Calculadora is not redistributed (no declared license).
- Node >= 22. MIT license.
- Roadmap (stated in README): NF-e validators for NT 2025.002, then a Calculadora client and a cash-flow simulator. Not shipped yet; never present as available.

## Brand Commitments

- Name: splitbr, lowercase.
- Voice: plain Portuguese, direct, no hype. Facts cite their official source and date.
- Visual direction requested by the maintainer (2026-12-09): a Brazil theme with muted, not saturated, colours, and the feel of a stock exchange.

## Evidence on Hand

Real and citable: package versions on npm, the official contract versions and dates in `vendor/MANIFEST.md`, the history in `docs/site/novidades.md`, the test suite, the interactive split demo (`docs/site/.vitepress/theme/DemoSplit.vue`).

Absent, never fabricate: user counts, download numbers, customer logos, testimonials, company endorsements, uptime figures.

## Product Principles

1. The official contract is the source of truth; show the version and the date.
2. Running it locally beats reading about it.
3. Never claim what is not shipped or not sourced.
4. Changes from the government are surfaced, never hidden.

## Accessibility & Inclusion

Portuguese-first audience. WCAG 2.2 AA contrast in both light and dark modes.
