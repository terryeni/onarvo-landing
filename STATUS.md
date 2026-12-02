# Status: same-day courier site

Last updated: 2 Dec 2026

## What this is

Customer-facing same-day courier site for Same Day Courier, a standalone product brand operated by Onarvo Ltd. Quote requests are emailed through Resend. The previous Onarvo Group landing page now lives at `/group`.

Canonical host: `https://samedaycourier.miragano.app`.

## Current state

**In review.** Courier landing page with a three-step quote form, generated location/service/guide pages, `/group` archive, quote API, SEO/AEO assets and tests are in this change. Not merged. Not deployed.

## Recent activity

- 2026-12-02 - Multi-step quote form above the fold, no public phone or email, generated SEO pages for towns, services and guides, default host `samedaycourier.miragano.app`.
- 2026-12-02 - Rebuild as a conversion-focused same-day courier site with server-side quote email, JSON-LD, `/llms.txt`, and the group page moved to `/group`.
- 2026-11-09 - Published: Supply Chain Payment Procedure and Action Plan v1.0 (adopted 9 Nov 2026), still linked from `/group`.
- 2026-06-21 - Launch: static landing page for onarvo.com / onarvo.group.

## Open work

- Switch the Miragano project from static HTML to an **App** (Node.js 22, `npm ci`, `npm test`, `npm start`, port 8080) on `samedaycourier.miragano.app`.
- Set `RESEND_API_KEY`, `QUOTE_TO_EMAIL`, `QUOTE_FROM_EMAIL` on Miragano.
- Set `TRADING_ADDRESS` when a Leicester street address is ready.
- Do not merge or deploy from this change until those values are agreed.

## Stack and how to run

- Node.js 22, no framework. `server.js` serves `public/`, generates SEO pages from `lib/` data, and handles `POST /api/quote`.
- `npm test` (node:test, Resend mocked). `npm start` listens on `0.0.0.0:$PORT`.
- Config: `config.js` plus env vars documented in README.md.

## Hosting note

This repo matched the live HTML at `onarvo-landing.miragano.app` byte-for-byte before the courier rebuild. The product should now be served at `samedaycourier.miragano.app` as a Node 22 app. Quotes need the App runtime described in the README.

## Owner

Terry Enigbonjaiye (terryeni).
