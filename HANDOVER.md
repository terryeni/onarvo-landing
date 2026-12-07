# Same Day Courier handover

Last updated: 7 Dec 2026 (SEO at scale in section 4a; instant price, book and pay in section 12). Previous: 6 Dec 2026, 23:42 UK (Europe/London)
Written by Alex (Group CTO) for Terry.

This note is a factual record of the Same Day Courier product as it stood on the evening of 6 Dec 2026. It does not invent work, and it does not include secrets, passwords, API keys, or payment card numbers.

## 1. What the product is

Same Day Courier is a standalone customer-facing courier brand. It is owned and operated by Onarvo Ltd (company number 17040899, registered in England and Wales). The public site must not carry Onarvo branding on the front end. Onarvo Ltd appears only as the legal operator in the footer, privacy, terms, and JSON-LD `legalName` / `parentOrganization`.

The site is form-only. There is no public phone number or email address. A three-step quote form is the only customer contact path. There is no public price list. The offer is a same-day courier from Leicester, with East Midlands as the standard area and wider UK depending on collection time and destination. Vehicles spoken about on the site are small van, SWB, LWB and Luton.

This used to be the Onarvo group landing page. Group, portfolio and supply-chain pages were removed. Old `/group` and `/supply-chain-payment-plan` (and `.html` / `.pdf`) URLs 301 to `/`.

## 2. Repo

Current GitHub repo:

https://github.com/terryeni/same-day-courier

The repo was renamed from `terryeni/onarvo-landing` on 6 Dec 2026 so the repo matches the product and does not carry an Onarvo product name. The old GitHub URL https://github.com/terryeni/onarvo-landing now redirects. The GitHub repository description was updated on 6 Dec 2026 to "Same Day Courier marketing and quote site".

The repo is public. Default branch is `main`.

A rename was requested on 6 Dec 2026 (Terry, t214u) and has been applied. GitHub redirects the old URL. Some hosts cache the clone URL and may need a reconnect; confirm the Miragano git link still resolves, but do not change the Miragano project or redeploy as part of this note. After the rename, also update this file, `STATUS.md`, and internal notes such as `/workspace/shared/tech-status.md` and `/workspace/shared/agent-coordination.md`.

### Branches (6 Dec 2026)

| Branch | Head | Notes |
| --- | --- | --- |
| `main` | `c0e6291f44a06466e42225e5039bd51036a4b9f7` | Merge commit of PR #2, 6 Dec 2026 at 01:53 UK. Default branch. |
| `cursor/same-day-courier-site-5121` | `4493a39bd71dfa982f37ee6afd7df6ee8df9d5e4` | The branch the live Miragano app is pointed at. Same tree as `main` (tree `ef7f49ecd85355641a6a638c5033d923859d4bfd`). |
| `cursor/guides-a-articles-4568` | `27f50c8` | Leftover work branch. Do not deploy. |
| `cursor/guides-b-articles-4cd7` | `d02bab4` | Leftover work branch. Do not deploy. |
| `cursor/locations-b-copy-a31b` | `ac54cfe` | Leftover work branch. Do not deploy. |
| `cursor/same-day-courier-routes-0aaf` | `44242e3` | Leftover work branch. Do not deploy. |
| `cursor/supply-chain-payment-plan-89f2` | `d2741cd` | Old Onarvo payment-plan work (PR #1). Do not deploy to the courier app. |

### Pull requests

- PR #1, merged 9 Nov 2026: published the old Onarvo supply-chain payment plan. Those pages were later removed from the courier site and now 301 to `/`.
- PR #2, merged 6 Dec 2026 at 01:53 UK: "Same-day courier site with emailed quote requests." This is the live product, including the later cookie consent, CSP, Leicester path, and quote API work.

There were no open pull requests at the time of writing.

## 3. Live URL and hosting

- Live URL: https://samedaycourier.miragano.app
- Host: Miragano App on Miragano/Hetzner (Node.js 22). The public host resolves to `157.180.41.229`.
- Miragano app name: `samedaycourier`
- Deploy branch in the Miragano project: `cursor/same-day-courier-site-5121` (not `main`)
- Auto-deploy: Off
- The Miragano redeploy control has no commit picker
- Live deploy commit: `4493a39`. Identical tree to the `main` merge `c0e6291`
- `samedaycourier.onarvo.com` has no public DNS (NXDOMAIN for A, AAAA and CNAME). Do not use it as a canonical or ads final URL.
- `www.samedaycourier.miragano.app` is not on the TLS certificate (SAN is only `samedaycourier.miragano.app`)
- HTTP to the origin 308s to the HTTPS URL
- An older Miragano project, `onarvo-landing.miragano.app`, was left untouched when the courier app was created
- There is no Vercel project on the WILD - Fox (wildfox) team linked to this GitHub repo (now `terryeni/same-day-courier`, formerly `terryeni/onarvo-landing`). A separate stale Vercel project named `onarvo` (onarvo.vercel.app) belongs to a different Onarvo site and must not be used for this product
- GitHub Actions: none in this repo
- GitHub webhooks: none
- GitHub Pages: not enabled

Canonical, Open Graph, sitemap, JSON-LD and `/llms.txt` read `SITE_URL`, which defaults to `https://samedaycourier.miragano.app`.

## 4. Site structure

Stack: Node.js 22, no framework. `server.js` serves `public/`, generates SEO pages from `lib/` data, and handles `POST /api/quote`. `npm test` (node:test, Resend mocked). `npm start` listens on `0.0.0.0:$PORT` (default 8080). Config lives in `config.js` plus env vars documented in `README.md`.

Public HTML is cached with `Cache-Control: public, max-age=300, stale-while-revalidate=86400`. `/api/quote` is not cached. First-party `/js/site.js` and `/css/site.css` are served with `Cache-Control: public, max-age=86400` (24 hours) and have no cache-busting query or fingerprint in the URL. After a JS or CSS change, some visitors can keep the old file for up to a day.

### Pages (as in STATUS.md on main)

- Home, privacy, cookies, terms
- Hubs: `/locations`, `/services`, `/guides`, `/routes`
- 30 location pages
- 10 service pages (including urgent same-day courier)
- 12 corridor pages under `/routes/`
- 17 guides (800 to 1,200 words)

Home H1 is "Same-day courier from Leicester". Title: "Same Day Courier Leicester | Urgent same-day delivery UK". Inner pages use 3-level breadcrumbs and related links. Location and service bodies are written as unique copy. Guides use Article/BlogPosting JSON-LD. Schema also includes WebSite (no SearchAction) and Organization/LocalBusiness on home, and Service on service, location and route pages. Self-referencing `hreflang="en-GB"` is used. Optional `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION` metas are omitted when those env vars are empty.

`/leicester/same-day` 301s to `/locations/leicester`. `/llms.txt`, `robots.txt` and the sitemap include the product URLs. Robots still allow AI crawlers.

### 4a. SEO at scale (7 Dec 2026, branch `feat/seo-scale`)

The HaulageBoard approach (programmatic pages from real data, answer first, FAQPage schema, hubs, split sitemaps, llms.txt, AI crawlers allowed) applied at the size that fits a Leicester courier. See README "SEO pages" and "Prices on route pages" for the files.

- 1,609 URLs, up from 77: 1,465 route pages, 31 route hubs, 46 locations, 32 service-by-town pages.
- Route pages state road miles, drive time, the drive from Leicester, a rule-of-thumb latest collection for a 5pm delivery, which vans suit, and zone, port or crossing notes. Every figure is computed in `lib/geo.js`. They are estimates and the pages say so.
- No price shows until `lib/data/prices-snapshot.json` is filled by `npm run prices:snapshot` from the HaulageBoard partner endpoint. The endpoint was not live on 7 Dec 2026.
- No medical courier pages, by design.
- The WILD Axis site 301s its 218 old courier pages here (thewildaxisgroup PR #30). `tests/fixtures/wildaxis-redirects.json` holds its redirect list, and `tests/seo-scale.test.js` checks that every target exists. Deploy this branch before that PR merges.

### Quote form and email

The three-step quote form is above the fold on home and is also on the generated pages. `POST /api/quote` accepts JSON and `application/x-www-form-urlencoded`. HTML form posts get a simple thank-you page. Validation covers UK postcodes, item, weight, when needed, name, email and phone. Honeypot fields are present. A honeypot post returns `{ok:true, spam:true}` and the client does not fire `quote_submit`. There is an in-memory rate limit (5 valid quotes per IP per 15 minutes).

Quotes are emailed through Resend. Required Miragano env vars (values are not recorded here):

- `RESEND_API_KEY`
- `QUOTE_TO_EMAIL` (one address, or several separated by commas)
- `QUOTE_FROM_EMAIL` (a verified Resend from address)

Reply-To is the customer. `QUOTE_TO_EMAIL` already supports a second inbox, but that second address has not been set. `SEND_CUSTOMER_CONFIRMATION` defaults to off. `TRADING_ADDRESS` is still empty, so JSON-LD uses the city only (registered office remains Stratford-upon-Avon).

If Resend fails, the API returns 502 and the client does not show success and does not push `quote_submit`.

## 5. Tracking

- Google Tag Manager container `GTM-KTV32RG5` is installed once on every page (head snippet plus noscript iframe), including 404
- Google Ads conversion "Quote form submit" is `AW-18612384628` (configured in GTM, not hardcoded in the repo)
- A successful quote send pushes a `dataLayer` event `quote_submit` with `collection_postcode`, `delivery_postcode`, `item_type`, `weight_band` and `when_needed` only. Email, phone and name are not included
- UK cookie banner with equal Accept and Reject, a `/cookies` policy, and footer Cookie settings. Choice is stored in `sdc_consent` (cookie and localStorage) for six months
- Google Consent Mode v2 defaults `ad_storage`, `ad_user_data`, `ad_personalization` and `analytics_storage` to denied before GTM loads (`wait_for_update` 500). Accept grants those four; Reject keeps them denied. GTM still loads. The quote form works either way
- `/privacy` names Google Tag Manager and Google Ads as processors for advertising measurement
- CSP allows the Google hosts the tags need, including `googletagmanager.com`, `google-analytics.com`, `googleadservices.com`, `www.google.com`, `www.google.co.uk`, `googleads.g.doubleclick.net` and `ad.doubleclick.net`

A first-pass ads funnel audit early on 6 Dec 2026 (live commit was then `2989638`, before the cookie and CSP fix) found consent, CSP and ad-copy issues. The consent banner, cookie policy, CSP update, form-encoded quote posts, Leicester 301 and honeypot `spam` flag were then shipped in `4493a39` and merged in PR #2. The ad copy was later changed to match the site (see below). Do not treat that early audit as the current state.

## 6. Google Ads

- Account: `753-474-6195`
- Campaign: "SDC Leicester Search", id `24606283147`
- Ad id: `833792908512`
- Daily budget: £10
- Bidding: Maximize clicks, with a £2.50 CPC cap
- Location: Leicester plus 20 miles, presence targeting
- The account was paused for advertiser verification, then verified on 6 Dec 2026. Google confirmed account `753-474-6195` is verified
- Ad preview showed the ad serving at 16:17 UK on 6 Dec 2026
- At the last check on 6 Dec there were 0 impressions, with Google reporting lag
- A "Missing enough relevant keywords" warning was still showing. That is mostly low-volume local terms, not a sign the ad is off

### Optimisations made on 6 Dec 2026

- Ad strength brought to Good
- 33 or more negative keywords added
- 36 enabled keywords: 26 Eligible, 10 low search volume, and 1 paused (`leicester to luton courier`)
- Headline changed to "Small, SWB, LWB and Luton Vans" so the ad matches the site and does not promise instant or fixed-price quotes
- Sitelinks added (quote, services, locations/leicester, guides), plus callouts and a services snippet

### Recommendations not applied (waiting on Terry)

- Once there are 15 to 30 conversions, switch bidding to Maximize conversions
- Set the account-level AI call-lead goal to Secondary
- Do not change budget, bid strategy or the CPC cap without Terry's approval

The Google Ads connector in this workspace still needs auth. Campaign checks are done in the existing signed-in browser session, not through that connector.

## 7. Monitoring and routines

- SDC Google Ads tracker: twice a day, 9:00 AM and 4:00 PM UK, every day, delivered in Terry's chat. The 9am run is a full read of yesterday. The 4pm run is meant to catch today's issues while there is still time to fix them. Each run should report impressions, clicks, CTR, CPC, cost, conversions, search terms, status and diagnostics, and any disapprovals or billing issues. Recommend changes; do not apply any change that affects spend
- Site uptime monitor: hourly
- Weekly PageSpeed check: Monday 8:00 AM UK
- Bing Places pin reminder: one-off, 9 Dec 2026 at 9:00 AM UK

## 8. Directory listings

A one-off reminder is scheduled for 9 Dec 2026 at 9:00 AM UK to pin the Bing Places listing. I did not find a written completions log for other directories in the repo, `STATUS.md`, or the shared coordination file, so I am not listing other directory work as done.

Optional Search Console and Bing site-verification env vars are still empty, so those meta tags are omitted.

## 9. Known issues and open items

- `/js/site.js` and `/css/site.css` are cached for 24 hours with no cache-busting. After a front-end change, retest in a fresh/incognito session, not only a tab that may be holding the old file. Cache-busting was offered and has not been applied
- The Miragano project still points at `cursor/same-day-courier-site-5121`, not `main`, even though the trees match. Pointing the app at `main` was offered and has not been applied. Auto-deploy is Off, so a `main` push would not go live by itself today
- `samedaycourier.onarvo.com` has no DNS
- `TRADING_ADDRESS` is not set
- `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION` are not set
- Customer quote confirmation email is off by default
- GitHub repo rename to `terryeni/same-day-courier` is done (6 Dec 2026). Old URL redirects. Description is "Same Day Courier marketing and quote site". Confirm the Miragano git link still resolves. Do not change the Miragano project or redeploy
- Leftover `cursor/` branches from earlier page work are still on the remote
- Waiting on Terry: switch to Maximize conversions after 15 to 30 conversions; set the AI call-lead goal to Secondary; whether to add a second quote inbox
- Do not merge to production, and do not redeploy the live app, without Terry's yes or an agreed standing rule (Jamal may give a delegated merge yes). This handover does not include a live redeploy

## 10. How to deploy

1. Change the code on a branch and open a pull request against `main`. Update `STATUS.md` in the same change. Do not merge without approval.
2. After a merge (or to ship a commit already on the deploy branch), open the Miragano dashboard, go to the `samedaycourier` App, and use Redeploy. Auto-deploy is Off, so a git push does not go live on its own. There is no commit picker, and the project is still set to branch `cursor/same-day-courier-site-5121`.
3. Miragano build settings: kind App, runtime Node.js 22, install `npm ci`, build `npm test`, start `npm start`, port `8080`.
4. Keep `RESEND_API_KEY`, `QUOTE_TO_EMAIL` and `QUOTE_FROM_EMAIL` set on the app. Never commit those values.
5. After redeploy, check the live host, then recheck `/js/site.js` and `/css/site.css` in a fresh session because of the 24-hour cache.
6. Do not point a deploy at leftover `cursor/` branches, and do not use the old `onarvo-landing` Miragano project or the stale Vercel `onarvo` project for this product.

## 11. What was done, in order

- 21 Jun 2026: repo created as a static Onarvo landing page.
- 9 Nov 2026: PR #1 published the supply-chain payment plan (later removed from this product site).
- 2 Dec 2026: rebuild as the Same Day Courier site (cloud agent, then PR #2). Quote emails wired through Resend. Live app created at `samedaycourier.miragano.app` from branch `cursor/same-day-courier-site-5121`. Onarvo group and portfolio pages removed.
- 5 Dec 2026: GTM-KTV32RG5 installed site-wide. `quote_submit` added. CSP opened for the first set of Google hosts. Tests stopped reading verification env vars so the Miragano build still passes when those values are set. Auto-deploy was already Off, so the live app had to be redeployed from the Miragano dashboard.
- 6 Dec 2026, early morning: ads landing funnel audit (read-only). Cookie consent, CSP gap, form-encoded posts, Leicester display path, and honeypot conversion pollution were then fixed in `4493a39`. PR #2 was merged to `main` at 01:53 UK. Live tree matches `main`.
- 6 Dec 2026, later: Google Ads campaign "SDC Leicester Search" optimised (see section 6). Advertiser verification completed and the account was taken off the pause. Ad preview confirmed the ad was showing. Twice-daily ads monitoring was set at 9:00 AM and 4:00 PM UK after Terry asked for twice-a-day tracking.
- 6 Dec 2026, evening: GitHub repo renamed from `terryeni/onarvo-landing` to `terryeni/same-day-courier`. The old URL redirects. Description set to "Same Day Courier marketing and quote site". No Miragano project change and no redeploy.

## 12. Instant price, book and pay (7 Dec 2026)

Terry decided on 7 Dec 2026 that the site must work as a courier business in its own right: instant price, book and pay by card, and every paid job covered automatically through the supply partner. Built on branch `feat/instant-booking` (PR open against `main`, not merged, not deployed). Details and env vars are in `README.md` under "Instant price, book and pay".

- Off until configured. With no partner key the form behaves exactly as before. With a partner key but no Stripe, database or callback secret, it shows instant prices and still sends the emailed quote.
- Customer price is the top of the partner's fair band x 1.25, rounded up to the next 50p, plus VAT at 20%. The book now price paid to cover a job starts at the middle of the band and never goes above customer price excl VAT x 0.9.
- Storage is Postgres (`DATABASE_URL`), because Miragano apps have no persistent disk.
- Customer emails come from the courier brand and never name the partner or the carrier firm.
- Booking terms on `/terms` are a draft for Terry's solicitor (see STATUS.md, open work).

## 13. Owner and contacts

Owner: Terry Enigbonjaiye (`terryeni`). Technical direction: Alex, Group CTO. Coding on this repo has been done by Cursor cloud agents and reviewed by Alex. Do not send external messages or change ad spend without Terry's yes.
