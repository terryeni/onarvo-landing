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

Static files live in `public/`. `server.js` serves them, generates location, service, route and guide pages from `lib/` data, and handles `POST /api/quote`. Public HTML is cached with `Cache-Control: public, max-age=300, stale-while-revalidate=86400`. `/api/quote` is not cached.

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

## Placeholders that still need real values

Until these are set, the site stays honest and does not invent them:

- Trading street address in Leicester (`TRADING_ADDRESS`)
- Resend from/to addresses and API key

Do not invent testimonials, logos, ratings, prices, job counts, insurance amounts or accreditations.

## Quote handler

`POST /api/quote` validates the form on the server, ignores honeypot fills, rate-limits by IP, and sends a summary email through Resend's HTTP API. Reply-To is the customer. Tests mock Resend and never send real mail. If sending fails, the form keeps the customer's entries and asks them to try again.
