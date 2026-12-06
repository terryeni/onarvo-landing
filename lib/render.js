import { courierFooterLegal, courierFooterNav, escapeHtml } from "./html.js";
import { quoteFormHtml } from "./quote-form.js";
import {
  GUIDES,
  HUBS,
  LOCATIONS,
  ROUTES,
  SERVICES,
  hubChildren,
  relatedLinks,
  sitemapEntries,
} from "./pages.js";
import { cookieBannerHtml } from "./consent.js";
import { gtmHeadSnippet, gtmNoscript } from "./gtm.js";
import { breadcrumbItems, jsonLd, headTags, pageMeta, verificationTags } from "./seo.js";

export const HTML_CACHE_CONTROL = "public, max-age=300, stale-while-revalidate=86400";

function headerHtml(config, { home = false } = {}) {
  const quote = home ? "" : `<a class="btn btn-primary" href="#quote">Get a quote</a>`;
  return `<header class="site-header">
  <div class="nav-row">
    <a class="brand" href="/">${escapeHtml(config.brandName)}</a>
    ${quote}
  </div>
</header>`;
}

function footerHtml(config) {
  return `<footer class="site-footer">
  <div class="wrap foot">
    <div class="legal">
      ${courierFooterLegal(config)}
    </div>
    ${courierFooterNav()}
  </div>
</footer>
<div class="sticky-cta" aria-label="Quick actions">
  <a class="btn btn-primary" href="#quote">Get a quote</a>
</div>
${cookieBannerHtml()}
<script src="/js/site.js"></script>`;
}

export function headHtml(path, config, extra = {}) {
  const head = extra.head || headTags(path, config);
  const verify = verificationTags(config);
  return `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
${gtmHeadSnippet()}
<title>${escapeHtml(head.title)}</title>
<meta name="description" content="${escapeHtml(head.description)}" />
<link rel="canonical" href="${escapeHtml(head.canonical)}" />
<link rel="alternate" hreflang="en-GB" href="${escapeHtml(head.canonical)}" />
<link rel="sitemap" href="/sitemap.xml" type="application/xml" />
<meta name="theme-color" content="#0B0C10" />
${verify}
<meta property="og:type" content="${escapeHtml(head.ogType || "website")}" />
<meta property="og:site_name" content="${escapeHtml(config.brandName)}" />
<meta property="og:title" content="${escapeHtml(head.ogTitle)}" />
<meta property="og:description" content="${escapeHtml(head.ogDescription)}" />
<meta property="og:url" content="${escapeHtml(head.canonical)}" />
<meta property="og:image" content="${escapeHtml(head.ogImage)}" />
<meta property="og:image:alt" content="${escapeHtml(head.ogImageAlt)}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:locale" content="en_GB" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escapeHtml(head.ogTitle)}" />
<meta name="twitter:description" content="${escapeHtml(head.ogDescription)}" />
<meta name="twitter:image" content="${escapeHtml(head.ogImage)}" />
<link rel="icon" href="/favicon.ico" sizes="48x48" />
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<link rel="stylesheet" href="/css/site.css" />
<script type="application/ld+json">${JSON.stringify(extra.jsonLd || jsonLd(path, config))}</script>
</head>`;
}

function crumbsHtml(page, config) {
  const meta = pageMeta(page.path, config);
  const items = breadcrumbItems(page.path, config, meta);
  const last = items.length - 1;
  const lis = items
    .map((crumb, index) => {
      if (index === last) {
        return `<li aria-current="page">${escapeHtml(crumb.name)}</li>`;
      }
      const href = crumb.item.replace(config.siteUrl, "") || "/";
      return `<li><a href="${escapeHtml(href)}">${escapeHtml(crumb.name)}</a></li>`;
    })
    .join("");
  return `<nav class="crumbs" aria-label="Breadcrumb"><ol>${lis}</ol></nav>`;
}

function linkList(title, items, labelFn) {
  if (!items.length) return "";
  const lis = items
    .map((item) => {
      const label = labelFn ? labelFn(item) : item.h1 || item.name;
      return `<li><a href="${escapeHtml(item.path)}">${escapeHtml(label)}</a></li>`;
    })
    .join("");
  return `<nav class="link-block" aria-label="${escapeHtml(title)}">
  <h2>${escapeHtml(title)}</h2>
  <ul class="link-list">${lis}</ul>
</nav>`;
}

function relatedHtml(page) {
  const related = relatedLinks(page);
  return `<section class="related">
      ${linkList("Nearby and related towns", related.locations)}
      ${linkList("Related services", related.services)}
      ${linkList("Guides", related.guides)}
      ${linkList("Same-day routes", related.routes)}
      ${linkList("Also browse", related.hubs)}
    </section>`;
}

function faqHtml(faqs) {
  return (faqs || [])
    .map(
      (item) => `<details>
  <summary>${escapeHtml(item.q)}</summary>
  <p>${escapeHtml(item.a)}</p>
</details>`
    )
    .join("\n");
}

function tableHtml(table) {
  if (!table) return "";
  const caption = table.caption ? `<caption>${escapeHtml(table.caption)}</caption>` : "";
  const head = (table.headers || []).map((cell) => `<th scope="col">${escapeHtml(cell)}</th>`).join("");
  const rows = (table.rows || [])
    .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`)
    .join("");
  return `<div class="table-wrap"><table>${caption}<thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
}

function sectionsHtml(sections) {
  return (sections || [])
    .map((section) => {
      const paras = (section.paragraphs || []).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
      return `<section class="prose">
  <h2>${escapeHtml(section.h2)}</h2>
  ${paras}
  ${tableHtml(section.table)}
</section>`;
    })
    .join("\n");
}

function faqSection(page) {
  if (!page.faqs?.length) return "";
  return `<section id="faq">
      <p class="eyebrow">Questions</p>
      <h2>Straight answers.</h2>
      <div class="faq-list">
        ${faqHtml(page.faqs)}
      </div>
    </section>`;
}

function eyebrowFor(page) {
  if (page.kind === "location") return `${page.name} · ${page.region}`;
  if (page.kind === "service") return "Service";
  if (page.kind === "guide") return "Guide";
  if (page.kind === "route") return "Route";
  if (page.kind === "hub") return "Directory";
  return "Same Day Courier";
}

export function renderSeoPage(page, config) {
  if (page.kind === "hub") return renderHubPage(page, config);
  const drive =
    page.kind === "route" && page.driveTime
      ? `<p class="lead">Typical drive time (approximate, off-peak): ${escapeHtml(page.driveTime)}</p>`
      : "";
  const html = `${headHtml(page.path, config)}
<body>
${gtmNoscript()}
<a class="skip" href="#quote">Skip to quote form</a>
${headerHtml(config)}
<main>
  <article class="wrap seo-hero">
    ${crumbsHtml(page, config)}
    <p class="eyebrow">${escapeHtml(eyebrowFor(page))}</p>
    <h1>${escapeHtml(page.h1)}</h1>
    <p class="lede">${escapeHtml(page.intro)}</p>
    ${drive}
  </article>
  <div class="wrap seo-form">
    ${quoteFormHtml()}
  </div>
  <div class="wrap seo-body">
    ${sectionsHtml(page.sections)}
    ${faqSection(page)}
    ${relatedHtml(page)}
  </div>
</main>
${footerHtml(config)}
</body>
</html>`;
  return html;
}

function renderHubPage(page, config) {
  const children = hubChildren(page);
  const items = children
    .map((child) => {
      const summary = child.summary || child.description;
      return `<li><a href="${escapeHtml(child.path)}"><h3>${escapeHtml(child.name)}</h3><p>${escapeHtml(summary)}</p></a></li>`;
    })
    .join("");
  return `${headHtml(page.path, config)}
<body>
${gtmNoscript()}
<a class="skip" href="#quote">Skip to quote form</a>
${headerHtml(config)}
<main>
  <article class="wrap seo-hero">
    ${crumbsHtml(page, config)}
    <p class="eyebrow">${escapeHtml(eyebrowFor(page))}</p>
    <h1>${escapeHtml(page.h1)}</h1>
    <p class="lede">${escapeHtml(page.intro)}</p>
  </article>
  <div class="wrap seo-form">
    ${quoteFormHtml()}
  </div>
  <div class="wrap seo-body">
    ${sectionsHtml(page.sections)}
    <section>
      <h2>Browse</h2>
      <ul class="hub-list">${items}</ul>
    </section>
    ${faqSection(page)}
    ${relatedHtml(page)}
  </div>
</main>
${footerHtml(config)}
</body>
</html>`;
}

export function sitemapXml(config) {
  const urls = sitemapEntries().map((entry) => {
    const loc = entry.path === "/" ? `${config.siteUrl}/` : `${config.siteUrl}${entry.path}`;
    return `  <url>
    <loc>${escapeHtml(loc)}</loc>
    <lastmod>${entry.lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;
}

function llmsLine(page, config) {
  const summary = page.summary || page.description;
  return `- ${page.name}: ${config.siteUrl}${page.path}. ${summary}`;
}

export function llmsTxt(config) {
  const hubLines = HUBS.map((page) => llmsLine(page, config)).join("\n");
  const locLines = LOCATIONS.map((page) => llmsLine(page, config)).join("\n");
  const serviceLines = SERVICES.map((page) => llmsLine(page, config)).join("\n");
  const routeLines = ROUTES.map((page) => llmsLine(page, config)).join("\n");
  const guideLines = GUIDES.map((page) => llmsLine(page, config)).join("\n");
  return `# ${config.brandName}

> ${config.brandName} is a UK same-day courier service based in Leicester. Customers who need something moved today send a quote request. The team replies with a quote, or says if the job cannot be done today.

Site: ${config.siteUrl}/
Quote form: ${config.siteUrl}/#quote

## Service

Same-day courier collection and delivery in the United Kingdom. Based in Leicester, covering the East Midlands and UK-wide same-day runs for documents, parcels, pallets, retail and trade, and house items.

Vehicles: small van, SWB (short-wheelbase), LWB (long-wheelbase), Luton.

There is no public price list. Every job is quoted from the postcodes, item, weight band and timing the customer supplies. A quote is not a booking until the customer accepts. The quote form is the only contact path. No public phone or email is published.

## Area

Based in Leicester. East Midlands same-day as standard. UK-wide same-day according to collection time and destination.

## How to book

1. Submit the form at ${config.siteUrl}/#quote with collection postcode, delivery postcode, item type, weight band, when needed (ASAP, today by a time, or scheduled), name, email, phone and notes.
2. The request is emailed to the operator.
3. The team replies with a quote or an honest no for that day.
4. Collection and delivery follow only after the customer accepts.

## Operator

${config.brandName} is operated by ${config.legal.name} (company no. ${config.legal.companyNumber}), registered in ${config.legal.jurisdiction}.
Registered office: ${config.legal.registeredAddress}.

## Hubs

${hubLines}

## Services

${serviceLines}

## Locations

${locLines}

## Routes

${routeLines}

## Guides

${guideLines}

## Other pages

- Home and quote: ${config.siteUrl}/
- Privacy: ${config.siteUrl}/privacy
- Cookie policy: ${config.siteUrl}/cookies
- Terms: ${config.siteUrl}/terms
`;
}
