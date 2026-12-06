# Status: same-day courier site

Last updated: 6 Dec 2026

## What this is

Customer-facing same-day courier site for Same Day Courier, a standalone product brand operated by Onarvo Ltd. Quote requests are emailed through Resend. There is no Onarvo Group or portfolio content on this site.

Canonical host: `https://samedaycourier.miragano.app`.

## Current state

**Live from this branch** at `samedaycourier.miragano.app`. Courier landing page with a three-step quote form, generated location, service, route and guide pages, hub indexes, quote API, and SEO/AEO assets. Group and supply-chain pages have been removed; old URLs 301 to `/`.

## Page counts

- Home, privacy, cookies, terms
- Hubs: `/locations`, `/services`, `/guides`, `/routes`
- 30 location pages
- 10 service pages (including urgent same-day courier)
- 12 corridor pages under `/routes/`
- 17 guides (800 to 1,200 words)

## Recent activity

- 2026-12-06 - UK cookie banner with equal Accept and Reject, Consent Mode v2 defaults denied before GTM, cookie policy at `/cookies`, privacy names Google Ads and GTM. CSP allows ad.doubleclick.net and google.co.uk. `/leicester/same-day` 301s to `/locations/leicester`. Honeypot responses set `spam: true` so the client skips `quote_submit`. `POST /api/quote` accepts urlencoded form posts.
- 2026-12-05 - Installed Google Tag Manager container `GTM-KTV32RG5` site-wide (head snippet plus noscript iframe). Successful quote sends push a `quote_submit` dataLayer event with postcodes and item type only, not email or phone. CSP allows googletagmanager.com, google-analytics.com and googleadservices.com.
- 2026-12-05 - Tests no longer read `GOOGLE_SITE_VERIFICATION` / `BING_SITE_VERIFICATION` from the environment, so the Miragano build passes when real codes are set.
- 2026-12-02 - On-site SEO / AEO / GEO: thicker unique copy, 15+ guides, hubs, corridor pages, 3-level breadcrumbs, related links, WebSite/Article schema, verification metas, HTML cache, favicon.ico, sitemap and llms.txt.
- 2026-12-02 - Removed Onarvo Group, portfolio and supply-chain pages. Old `/group` and supply-chain URLs 301 to `/`. `QUOTE_TO_EMAIL` accepts comma-separated recipients.
- 2026-12-02 - Multi-step quote form above the fold, no public phone or email, generated SEO pages for towns, services and guides, default host `samedaycourier.miragano.app`.
- 2026-12-02 - Rebuild as a conversion-focused same-day courier site with server-side quote email, JSON-LD and `/llms.txt`.
- 2026-06-21 - Launch: static landing page for onarvo.com / onarvo.group.

## Open work

- Keep Miragano App env vars set: `RESEND_API_KEY`, `QUOTE_TO_EMAIL` (one address or a comma-separated list), `QUOTE_FROM_EMAIL`.
- Set `TRADING_ADDRESS` when a Leicester street address is ready.
- Set `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION` when Search Console / Bing tokens are issued. Empty means those meta tags are omitted.

## Stack and how to run

- Node.js 22, no framework. `server.js` serves `public/`, generates SEO pages from `lib/` data, and handles `POST /api/quote`.
- `npm test` (node:test, Resend mocked). `npm start` listens on `0.0.0.0:$PORT`.
- Config: `config.js` plus env vars documented in README.md.

## Hosting note

This repo matched the live HTML at `onarvo-landing.miragano.app` byte-for-byte before the courier rebuild. The product should now be served at `samedaycourier.miragano.app` as a Node 22 app. Quotes need the App runtime described in the README.

## Owner

Terry Enigbonjaiye (terryeni).
