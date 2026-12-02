# Status: same-day courier site

Last updated: 2 Dec 2026

## What this is

Customer-facing same-day courier site for Same Day Courier, a standalone product brand operated by Onarvo Ltd. Quote requests are emailed through Resend. There is no Onarvo Group or portfolio content on this site.

Canonical host: `https://samedaycourier.miragano.app`.

## Current state

**Live from this branch** at `samedaycourier.miragano.app`. Courier landing page with a three-step quote form, generated location/service/guide pages, quote API, and SEO/AEO assets. Group and supply-chain pages have been removed; old URLs 301 to `/`.

## Recent activity

- 2026-12-02 - Removed Onarvo Group, portfolio and supply-chain pages. Old `/group` and supply-chain URLs 301 to `/`. `QUOTE_TO_EMAIL` accepts comma-separated recipients.
- 2026-12-02 - Multi-step quote form above the fold, no public phone or email, generated SEO pages for towns, services and guides, default host `samedaycourier.miragano.app`.
- 2026-12-02 - Rebuild as a conversion-focused same-day courier site with server-side quote email, JSON-LD and `/llms.txt`.
- 2026-06-21 - Launch: static landing page for onarvo.com / onarvo.group.

## Open work

- Keep Miragano App env vars set: `RESEND_API_KEY`, `QUOTE_TO_EMAIL` (one address or a comma-separated list), `QUOTE_FROM_EMAIL`.
- Set `TRADING_ADDRESS` when a Leicester street address is ready.

## Stack and how to run

- Node.js 22, no framework. `server.js` serves `public/`, generates SEO pages from `lib/` data, and handles `POST /api/quote`.
- `npm test` (node:test, Resend mocked). `npm start` listens on `0.0.0.0:$PORT`.
- Config: `config.js` plus env vars documented in README.md.

## Hosting note

This repo matched the live HTML at `onarvo-landing.miragano.app` byte-for-byte before the courier rebuild. The product should now be served at `samedaycourier.miragano.app` as a Node 22 app. Quotes need the App runtime described in the README.

## Owner

Terry Enigbonjaiye (terryeni).
