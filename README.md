# Same-day courier site

Conversion-focused same-day courier website. A customer who needs something moved today fills in a quote request, and the request is emailed to operations.

The product host is `https://samedaycourier.miragano.app`. This site is the Same Day Courier product only.

## Brand

The courier is a standalone product brand, owned and operated by Onarvo Ltd. The public name is **not** Onarvo.

Set it in one place:

- Env: `BRAND_NAME`
- Default in `config.js`: `Same Day Courier`

Change `BRAND_NAME` (and, when you have a domain, `SITE_URL`) to rebrand. Do not put Onarvo in `BRAND_NAME`, titles, OG tags or JSON-LD `name`. Onarvo Ltd appears only as the legal operator (footer, privacy, terms, JSON-LD `legalName` / `parentOrganization`).

The quote form is the only customer contact path. The site does not publish a phone number or email address.

## Domain assumed for canonical URLs

`SITE_URL` defaults to `https://samedaycourier.miragano.app`.

Canonical, Open Graph, sitemap, JSON-LD and `/llms.txt` all read from it. Set `SITE_URL` when the product moves to its own domain, no trailing slash.

## How this is hosted (Miragano)

Miragano is Onarvo's own prepaid host (`*.miragano.app`). This project was a **static HTML** site (repo root `index.html`, leftover `vercel.json` from an earlier Vercel attempt, no `package.json` or Dockerfile). Miragano still serves static sites that way.

The quote form needs a server. Miragano apps are **Node.js 22 or Python 3.12**, not Dockerfiles (Dockerfile builds are not available yet) and not serverless functions. Outbound port 25 is blocked, so email has to go through an HTTP email API.

This repo is now a small Node.js 22 app:

1. In the Miragano project, set kind to **App**, runtime **Node.js 22**.
2. Install command: `npm ci`
3. Build command: `npm test`
4. Start command: `npm start`
5. Port: `8080` (the app also honours `$PORT` and listens on `0.0.0.0`)

Static files live in `public/`. `server.js` serves them, generates location, service, route and guide pages from `lib/` data, and handles `POST /api/quote`, plus the booking routes below (`/api/price`, `/api/booking`, `/api/stripe/webhook`, `/api/hb/webhook`, `/booking/<ref>`). Public HTML is cached with `Cache-Control: public, max-age=300, stale-while-revalidate=86400`. `/api/quote` is not cached.

## Run locally

```bash
cp .env.example .env   # optional; defaults work for looking at the pages
npm test
PORT=8080 npm start
```

Open `http://127.0.0.1:8080/`. Quote sending needs the Resend env vars below.

## Env vars to set on Miragano

Required for quotes to send:

| Name | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Resend API key. Never commit it. |
| `QUOTE_TO_EMAIL` | Inbox that receives every quote. One address, or several separated by commas. |
| `QUOTE_FROM_EMAIL` | Verified Resend from address, `Name <email@domain>` or `email@domain`. |

Set these for a real public site:

| Name | Purpose |
| --- | --- |
| `BRAND_NAME` | Public courier name. Default `Same Day Courier`. |
| `SITE_URL` | Canonical origin. Default `https://samedaycourier.miragano.app`. |
| `TRADING_ADDRESS` | Leicester street address for JSON-LD. Empty publishes city only. |
| `LEGAL_NAME` | Default `Onarvo Ltd`. |
| `COMPANY_NUMBER` | Default `17040899`. |
| `REGISTERED_ADDRESS` | Registered office. Default is the published Stratford-upon-Avon office. |
| `SEND_CUSTOMER_CONFIRMATION` | `true` to email the customer a short acknowledgement. Default `false`. |
| `GOOGLE_SITE_VERIFICATION` | Optional. When set, pages include `<meta name="google-site-verification">`. |
| `BING_SITE_VERIFICATION` | Optional. When set, pages include `<meta name="msvalidate.01">`. |
| `PORT` | Injected by Miragano. Default `8080`. |

## Instant price, book and pay (off until configured)

Each part switches itself on only when its keys are set, so the live site keeps working as the emailed quote until everything is in place.

1. **Instant price.** After postcodes, item, weight band, vehicle and when, `POST /api/price` asks the supply partner's price endpoint (`lib/hb.js`) for the fair band and shows the customer `high x 1.25`, rounded up to the next 50p, excl VAT, plus VAT at 20%. Prices are cached in memory per route, vehicle and when bucket for at least 30 minutes. Only the browser calls it, after step 2, so page renders and crawlers never reach the partner. Instant prices only for a collection in the East Midlands (the towns `lib/data/locations-*.js` puts in that region, mapped to postcode areas in `lib/pricing.js`), small van, SWB or LWB, and same day work only before the cut off (2pm by default). Otherwise the form says "We'll send your price within 15 minutes" and sends the emailed quote; after the cut off it offers to price the job for tomorrow.
2. **Book and pay.** "Book at this price" collects addresses, a contact at each end, the goods and references, then opens a Stripe Checkout Session on the courier brand's own Stripe account for exactly the price shown (signed into a token, held 30 minutes). 3D Secure is requested on every card. Payment methods are the account's dynamic ones, so Pay by Bank appears once it is switched on in that Stripe dashboard.
3. **Cover.** On `checkout.session.completed` the booking is confirmed (emails to the customer and `QUOTE_TO_EMAIL`) and posted to the partner as a book now load at the middle of the fair band. If nobody takes it, a worker inside `server.js` (one indexed query a minute) raises the price at 20, 40 and 60 minutes, never above customer price excl VAT x 0.9, alerts `QUOTE_TO_EMAIL` before the last step, and at 90 minutes after payment withdraws the load, refunds in full through Stripe and emails the customer an apology. The plan is stored with the booking, so restarts and deploys do not lose it.
4. **Partner callbacks** (`POST /api/hb/webhook`, signed with `HB_WEBHOOK_SECRET`, deduped on the event id): booked, collected, delivered with POD, cancelled, expired, tracking available. The customer is emailed at booked (with our tracking page), collected and delivered (with the POD, served through `/booking/<ref>/pod` on our own domain), always as the courier brand. `load.expired` counts as uncovered: refund and apology.
5. **Customer pages:** `/booking/<ref>?t=<token>` (linked from the emails and the Stripe success redirect) and `/booking/<ref>/track?t=<token>`, our own tracking page drawn from the partner's tracking feed (held a minute), falling back to the partner's unbranded page only if the feed fails. Private, `no-store`, `noindex`.

Same day jobs are posted as collect now with a 120 minute window, the smallest the partner accepts that outlasts the 90 minute refund cut off, because a collect now load expires when its window passes. Price steps send `ceilingPence` (customer price excl VAT x 0.9) so the partner refuses anything above the margin floor. A withdraw refused because a carrier booked it is never refunded; the inbox is alerted.

### Storage

Bookings live in Postgres (`DATABASE_URL`). Miragano apps get no persistent disk: each deploy is a fresh checkout and the old and new versions run side by side while one takes over, so a SQLite file would be lost on every deploy. Any Postgres 14+ works (Quotura when it is live). The app creates its one table (`sdc_bookings`) on start. It refuses a `prisma.io` host. Tests use the in-memory store; `TEST_DATABASE_URL=postgres://localhost:5432/<db> npm test` also runs the paid job path on a local Postgres.

### Env vars for booking

Instant price needs the first two. Book and pay needs all of these plus the Resend vars above; if any is missing the booking step is hidden.

| Name | Purpose |
| --- | --- |
| `HB_API_URL` | Supply partner API origin, no trailing slash. |
| `HB_API_KEY` | Partner API key (Bearer). Never commit it. |
| `HB_WEBHOOK_SECRET` | Secret the partner signs callbacks with. Callback URL: `<SITE_URL>/api/hb/webhook`. |
| `SDC_STRIPE_SECRET_KEY` | Secret key of the courier brand's own Stripe account (not any other company's). |
| `SDC_STRIPE_WEBHOOK_SECRET` | Signing secret of the Stripe webhook endpoint `<SITE_URL>/api/stripe/webhook`, sending `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed` and `checkout.session.expired`. |
| `DATABASE_URL` | Postgres for bookings. Never a prisma.io host. |
| `SDC_LINK_SECRET` | Optional. Signs price tokens and customer links. Defaults to a value derived from the Stripe key; set it so rotating the Stripe key does not break old email links. |
| `SDC_LIABILITY_LIMIT` | Goods in transit limit shown in the terms. Default `£500`. Draft: solicitor to confirm. |

Tuning, all optional: `SDC_SAME_DAY_CUTOFF` (default `14:00`, UK time), `SDC_TODAY_BY_MIN_HOURS` (3), `SDC_PRICE_CACHE_MINUTES` (30, never less), `SDC_MARGIN_FLOOR` (0.9), `SDC_VAT_RATE` (0.2), `SDC_COVER_FIRST_STEP_MINUTES` (20), `SDC_COVER_STEP_MINUTES` (20), `SDC_COVER_STEPS` (3), `SDC_COVER_CUTOFF_MINUTES` (90), and for scheduled jobs `SDC_SCHEDULED_FIRST_STEP_MINUTES` (120), `SDC_SCHEDULED_STEP_MINUTES` (120), `SDC_SCHEDULED_COVER_CUTOFF_MINUTES` (480, always finished by 07:00 on the collection day).

The partner contract (live 7 Dec 2026) is in `lib/hb.js`, the one adapter used by both the booking flow and `npm run prices:snapshot`: `GET /api/v1/price`, `POST /api/v1/loads`, `POST /api/v1/loads/{id}/price`, `DELETE /api/v1/loads/{id}`, `GET /api/v1/loads/{id}/tracking`. The customer price rule (top of the band x 1.25, rounded up to 50p) is one function, `customerFromPence` in `lib/prices.js`, used by route pages and instant prices alike.

## Placeholders that still need real values

Until these are set, the site stays honest and does not invent them:

- Trading street address in Leicester (`TRADING_ADDRESS`)
- Resend from/to addresses and API key

Do not invent testimonials, logos, ratings, prices, job counts, insurance amounts or accreditations.

## Quote handler

`POST /api/quote` validates the form on the server, ignores honeypot fills, rate-limits by IP, and sends a summary email through Resend's HTTP API. Reply-To is the customer. Tests mock Resend and never send real mail. If sending fails, the form keeps the customer's entries and asks them to try again.

## SEO pages (route, town and service-by-town)

About 1,600 pages are generated in memory at start-up from `lib/` data and served by `server.js` with the same HTML cache header as before. Nothing is fetched while a page renders.

- `lib/data/places.js`: every town and city, with postcodes.io coordinates and hand-written facts (roads, collection and delivery notes, emission zones, ports). Tiers: `core` (31 East Midlands and nearby towns we collect from), `major` (15 UK cities and ports) and `secondary` (13 further destinations from the six main origins).
- `lib/geo.js`: road miles and drive times. Straight line between town centres x a road factor (1.38 short hops down to 1.19 long runs), drive time from typical free-flow van speeds plus 30 per cent for traffic. Calibrated against 413 OpenStreetMap road routes; the method is in the file and on `/routes#how-we-estimate`.
- `lib/route-gen.js`: `/routes/<from>-to-<to>` for every core pair at least 10 road miles apart (both directions), every core town to every major city, and the main origins to the secondary list. The 12 hand-written corridors in `lib/data/routes.js` keep their copy.
- `lib/route-hubs.js`: `/routes/from/<town>`, one hub per origin, listed on `/routes`.
- `lib/town-gen.js`: `/locations/<town>` for core towns with no hand-written page.
- `lib/service-town-gen.js`: `/services/<service>/<town>` for urgent, document, pallet and business-to-business work in the eight main towns. No medical courier pages: the courier does not run one.
- Sitemaps: `/sitemap.xml` is an index of `/sitemaps/{pages,locations,services,routes,guides}.xml`. `robots.txt` is unchanged and still points at `/sitemap.xml`.

## Prices on route pages

Route pages show a "from" price only when `lib/data/prices-snapshot.json` has an entry for that route. The committed file is empty, so no price shows today.

```bash
HB_API_URL=https://... HB_API_KEY=... npm run prices:snapshot
```

The script posts `{from, to, vehicleClass: "SMALL_VAN", when}` (central postcodes of the two towns, next weekday 10:00 UK unless `PRICE_WHEN` is set) to `{HB_API_URL}/api/v1/price` for every route, and stores the engine's `{low, middle, high, distanceMiles}` (pence excluding VAT). The page shows `high x 1.25`, rounded up to 50p, as "from £X excluding VAT, small van", with the snapshot date. A failed route is left out; if every request fails, the old snapshot is kept. Run it at build or deploy time and ship the file; never call the endpoint from a page.

