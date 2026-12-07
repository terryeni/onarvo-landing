# Status: same-day courier site

Last updated: 7 Dec 2026

## What this is

Customer-facing same-day courier site for Same Day Courier, a standalone product brand operated by Onarvo Ltd. Quote requests are emailed through Resend. There is no Onarvo Group or portfolio content on this site.

Canonical host: `https://samedaycourier.miragano.app`.

See `HANDOVER.md` for the full record of hosting, tracking, Google Ads, monitoring, open items and how to deploy.

## Current state

**Live** at `samedaycourier.miragano.app` from Miragano App `samedaycourier` (Node.js 22, Miragano/Hetzner). Auto-deploy is Off. The Miragano project is still pointed at branch `cursor/same-day-courier-site-5121` (head `4493a39`). That commit has the same tree as `main` merge `c0e6291` (PR #2, merged 6 Dec 2026 01:53 UK). The redeploy control has no commit picker.

The GitHub repo is `terryeni/same-day-courier` (renamed from `terryeni/onarvo-landing` on 6 Dec 2026). The old URL redirects. The repository description is "Same Day Courier marketing and quote site".

Courier landing page with a three-step quote form, generated location, service, route and guide pages, hub indexes, quote API, and SEO/AEO assets. Group and supply-chain pages have been removed; old URLs 301 to `/`.

## Page counts

Before 7 Dec 2026: 77 URLs. After branch `feat/seo-scale`: 1,609 URLs.

- Home, privacy, cookies, terms
- Hubs: `/locations`, `/services`, `/guides`, `/routes`
- 46 location pages (30 hand-written, 16 generated core towns)
- 10 service pages, plus 32 service-by-town pages (`/services/<service>/<town>`)
- 1,465 route pages (12 hand-written corridors, 1,453 generated), plus 31 route hubs (`/routes/from/<town>`)
- 17 guides (800 to 1,200 words)
- Sitemap index at `/sitemap.xml`, split into five sitemaps under `/sitemaps/`

## Recent activity

- 2026-12-07 - SEO at scale (branch `feat/seo-scale`, PR open, not merged or deployed): route pages for every core town pair and to 15 major UK cities and ports, 13 further destinations from the six main origins, origin hubs, 16 generated town pages, 32 service-by-town pages, split sitemaps, llms.txt with hubs and how to get a price. Distances and drive times are computed estimates (method on `/routes#how-we-estimate`). Prices: `npm run prices:snapshot` is ready, but the HaulageBoard partner price endpoint is not live yet, so the snapshot is empty and no page shows a price. These pages are the targets of the 301s from the WILD Axis courier pages (thewildaxisgroup PR #30), so deploy this before that PR merges.
- 2026-12-07 - Branch `feat/instant-booking` (PR open, not merged, not deployed): instant price on the quote form, book and pay by Stripe Checkout on the courier brand's own Stripe account, and every paid job covered automatically through the supply partner (book now load at the middle of the fair band, three price steps to a 10% margin floor, inbox alert before the last step, withdraw and full refund at 90 minutes). Partner callbacks email the customer at booked (tracking link), collected and delivered (POD on our own domain). Bookings in Postgres (`DATABASE_URL`). Booking terms added to `/terms`. Everything is off until the env vars in README.md are set; without them the site is the emailed quote, as before.
- 2026-12-06 - Handover note added (`HANDOVER.md`). GitHub repo renamed from `terryeni/onarvo-landing` to `terryeni/same-day-courier`; old URL redirects; description set to "Same Day Courier marketing and quote site". Google Ads campaign "SDC Leicester Search" (24606283147) optimised: ad strength Good, 33 or more negatives, 36 enabled keywords, headline aligned to the van types on the site, sitelinks, callouts and a services snippet. Account verified and taken off the advertiser-verification pause. Twice-daily ads monitoring set for 9:00 AM and 4:00 PM UK. PR #2 merged to `main`. Live tree matches `main`.
- 2026-12-06 - UK cookie banner with equal Accept and Reject, Consent Mode v2 defaults denied before GTM, cookie policy at `/cookies`, privacy names Google Ads and GTM. CSP allows ad.doubleclick.net and google.co.uk. `/leicester/same-day` 301s to `/locations/leicester`. Honeypot responses set `spam: true` so the client skips `quote_submit`. `POST /api/quote` accepts urlencoded form posts.
- 2026-12-05 - Installed Google Tag Manager container `GTM-KTV32RG5` site-wide (head snippet plus noscript iframe). Successful quote sends push a `quote_submit` dataLayer event with postcodes and item type only, not email or phone. CSP allows googletagmanager.com, google-analytics.com and googleadservices.com.
- 2026-12-05 - Tests no longer read `GOOGLE_SITE_VERIFICATION` / `BING_SITE_VERIFICATION` from the environment, so the Miragano build passes when real codes are set.
- 2026-12-02 - On-site SEO / AEO / GEO: thicker unique copy, 15+ guides, hubs, corridor pages, 3-level breadcrumbs, related links, WebSite/Article schema, verification metas, HTML cache, favicon.ico, sitemap and llms.txt.
- 2026-12-02 - Removed Onarvo Group, portfolio and supply-chain pages. Old `/group` and supply-chain URLs 301 to `/`. `QUOTE_TO_EMAIL` accepts comma-separated recipients.
- 2026-12-02 - Multi-step quote form above the fold, no public phone or email, generated SEO pages for towns, services and guides, default host `samedaycourier.miragano.app`.
- 2026-12-02 - Rebuild as a conversion-focused same-day courier site with server-side quote email, JSON-LD and `/llms.txt`.
- 2026-06-21 - Launch: static landing page for onarvo.com / onarvo.group.

## Open work

- Prices not live: when the HaulageBoard endpoint (`POST /api/v1/price`) ships, set `HB_API_URL` and `HB_API_KEY` where the snapshot is built, run `npm run prices:snapshot`, check a few figures, commit `lib/data/prices-snapshot.json` and redeploy. Until then route pages show no price, by design.
- Deploy order: deploy `feat/seo-scale` first, then merge thewildaxisgroup PR #30 (its 301s point here).
- After deploy: submit `/sitemap.xml` in Search Console and Bing, and watch indexing of `/sitemaps/routes.xml`. Roll back to fewer routes if Google indexes few of them after a few weeks.
- **Booking terms on `/terms` are a draft and need Terry's solicitor's review before bookings go live**: cancellation charges (up to 50% after a driver is booked), the goods in transit limit (`SDC_LIABILITY_LIMIT`, default £500), the cooling off wording, the prohibited goods list, and liability wording. Marked in `lib/seo.js` next to the `LIABILITY_LIMIT` token.
- Before switching booking on: is Onarvo Ltd VAT registered? Prices are shown and charged inc VAT at 20%. If not registered, set `SDC_VAT_RATE=0` and change the price wording.
- Before switching booking on: new Stripe account for the courier brand, Pay by Bank switched on there if wanted, webhook endpoint `<SITE_URL>/api/stripe/webhook`; a Postgres for `DATABASE_URL`; partner API key, callback secret and the callback URL `<SITE_URL>/api/hb/webhook` registered with the partner.
- Partner contract: price, price change and withdraw endpoints are coded to the 7 Dec brief in `lib/hb.js` (price change `PATCH /api/v1/loads/{id}`, withdraw `POST /api/v1/loads/{id}/cancel`, addresses and contacts sent as `paperwork`). Check against the real endpoints when they land, including that addresses and contacts are shown to the booked carrier only.
- Site copy (FAQ "How do I get a price?", "How it works") still says every price is emailed. Update once booking is live.
- Keep Miragano App env vars set: `RESEND_API_KEY`, `QUOTE_TO_EMAIL` (one address or a comma-separated list), `QUOTE_FROM_EMAIL`.
- Confirm the Miragano git link still resolves after the GitHub rename. Do not change the Miragano project or redeploy.
- `site.js` and `site.css` are cached for 24 hours (`max-age=86400`) with no cache-busting.
- Consider pointing the Miragano project at `main` now that the trees match. Not done yet. Auto-deploy is still Off.
- `samedaycourier.onarvo.com` has no DNS.
- Set `TRADING_ADDRESS` when a Leicester street address is ready.
- Set `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION` when Search Console / Bing tokens are issued. Empty means those meta tags are omitted.
- Waiting on Terry: switch the campaign to Maximize conversions after 15 to 30 conversions; set the account-level AI call-lead goal to Secondary; whether to add a second quote inbox.
- Bing Places pin reminder: 9 Dec 2026 at 9:00 AM UK.

## Stack and how to run

- Node.js 22, no framework. `server.js` serves `public/`, generates SEO pages from `lib/` data, handles `POST /api/quote`, and (when configured) the instant price, booking, Stripe and partner webhook routes, plus a once a minute worker for paid jobs.
- Dependency: `pg` (Postgres for bookings, loaded only when `DATABASE_URL` is set).
- `npm test` (node:test, Resend mocked). `npm start` listens on `0.0.0.0:$PORT`.
- Config: `config.js` plus env vars documented in README.md.

## Hosting note

Live host is `samedaycourier.miragano.app`, a Node 22 Miragano App. Quotes need the App runtime and Resend env vars described in the README. Auto-deploy is Off, so go to the Miragano dashboard and Redeploy after a merge. Do not merge to `main` or redeploy production without approval.

This repo matched the live HTML at `onarvo-landing.miragano.app` byte-for-byte before the courier rebuild. That older Miragano project was left untouched when the courier app was created.

The WILD - Fox Vercel project named `onarvo` is a different, stale site. It is not this product.

## Owner

Terry Enigbonjaiye (terryeni).
