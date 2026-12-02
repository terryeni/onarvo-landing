# Status: same-day courier site

Last updated: 2 Dec 2026

## What this is

Customer-facing same-day courier site for a standalone product brand (default name: Same Day Courier), operated by Onarvo Ltd. Quote requests are emailed through Resend. The previous Onarvo Group landing page now lives at `/group`.

Live host for this repo: `https://onarvo-landing.miragano.app/`.

## Current state

**In review.** Courier landing page, `/group` archive, quote API, SEO/AEO assets and tests are in this change. Not merged. Not deployed.

## Recent activity

- 2026-12-02 - Rebuild as a conversion-focused same-day courier site with server-side quote email, JSON-LD, `/llms.txt`, and the group page moved to `/group`.
- 2026-11-09 - Published: Supply Chain Payment Procedure and Action Plan v1.0 (adopted 9 Nov 2026), still linked from `/group`.
- 2026-06-21 - Launch: static landing page for onarvo.com / onarvo.group.

## Open work

- Switch the Miragano project from static HTML to an **App** (Node.js 22, `npm ci`, `npm test`, `npm start`, port 8080).
- Set `RESEND_API_KEY`, `QUOTE_TO_EMAIL`, `QUOTE_FROM_EMAIL` on Miragano.
- Replace placeholders: `BRAND_NAME`, `CONTACT_PHONE`, `CONTACT_EMAIL`, `TRADING_ADDRESS`, `SITE_URL` when the product domain is ready.
- Do not merge or deploy from this change until those values are agreed.

## Stack and how to run

- Node.js 22, no framework. `server.js` serves `public/` and `POST /api/quote`.
- `npm test` (node:test, Resend mocked). `npm start` listens on `0.0.0.0:$PORT`.
- Config: `config.js` plus env vars documented in README.md.

## Hosting note

This repo matched the live HTML at `onarvo-landing.miragano.app` byte-for-byte before this change. Miragano was serving it as a static site (Caddy, site rewrite). There was no Dockerfile, package.json or Miragano config in the repo. `vercel.json` was leftover from Vercel and has been removed. Quotes need the Node app runtime described in the README.

## Owner

Terry Enigbonjaiye (terryeni).
