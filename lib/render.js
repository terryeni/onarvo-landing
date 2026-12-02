import { escapeHtml } from "./html.js";
import { quoteFormHtml } from "./quote-form.js";
import { relatedLinks, LOCATIONS, SERVICES, GUIDES, sitemapEntries } from "./pages.js";
import { jsonLd, headTags } from "./seo.js";

function headerHtml(config, { home = false } = {}) {
  const quote = home
    ? ""
    : `<a class="btn btn-primary" href="#quote">Get a quote</a>`;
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
      <p><strong>${escapeHtml(config.brandName)}</strong> is operated by ${escapeHtml(config.legal.name)} (company no. ${escapeHtml(config.legal.companyNumber)}), registered in ${escapeHtml(config.legal.jurisdiction)}. Registered office: ${escapeHtml(config.legal.registeredAddress)}.</p>
    </div>
    <nav class="foot-links" aria-label="Footer">
      <a href="/#quote">Get a quote</a>
      <a href="/privacy">Privacy</a>
      <a href="/terms">Terms</a>
      <a href="/group">Group</a>
    </nav>
  </div>
</footer>
<div class="sticky-cta" aria-label="Quick actions">
  <a class="btn btn-primary" href="#quote">Get a quote</a>
</div>
<script src="/js/site.js"></script>`;
}

function headHtml(path, config, extra = {}) {
  const head = extra.head || headTags(path, config);
  return `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(head.title)}</title>
<meta name="description" content="${escapeHtml(head.description)}" />
<link rel="canonical" href="${escapeHtml(head.canonical)}" />
<link rel="sitemap" href="/sitemap.xml" type="application/xml" />
<meta name="theme-color" content="#0B0C10" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="${escapeHtml(config.brandName)}" />
<meta property="og:title" content="${escapeHtml(head.ogTitle)}" />
<meta property="og:description" content="${escapeHtml(head.ogDescription)}" />
<meta property="og:url" content="${escapeHtml(head.canonical)}" />
<meta property="og:image" content="${escapeHtml(head.ogImage)}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:locale" content="en_GB" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escapeHtml(head.ogTitle)}" />
<meta name="twitter:description" content="${escapeHtml(head.ogDescription)}" />
<meta name="twitter:image" content="${escapeHtml(head.ogImage)}" />
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<link rel="stylesheet" href="/css/site.css" />
<script type="application/ld+json">${JSON.stringify(extra.jsonLd || jsonLd(path, config))}</script>
</head>`;
}

function linkList(title, items) {
  if (!items.length) return "";
  const lis = items
    .map((item) => `<li><a href="${escapeHtml(item.path)}">${escapeHtml(item.h1 || item.name)}</a></li>`)
    .join("");
  return `<nav class="link-block" aria-label="${escapeHtml(title)}">
  <h2>${escapeHtml(title)}</h2>
  <ul class="link-list">${lis}</ul>
</nav>`;
}

function faqHtml(faqs) {
  return faqs
    .map(
      (item) => `<details>
  <summary>${escapeHtml(item.q)}</summary>
  <p>${escapeHtml(item.a)}</p>
</details>`
    )
    .join("\n");
}

function sectionsHtml(sections) {
  return (sections || [])
    .map((section) => {
      const paras = (section.paragraphs || []).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
      return `<section class="prose">
  <h2>${escapeHtml(section.h2)}</h2>
  ${paras}
</section>`;
    })
    .join("\n");
}

export function renderSeoPage(page, config) {
  const related = relatedLinks(page);
  const eyebrow =
    page.kind === "location" ? `${page.name} · ${page.region}` : page.kind === "service" ? "Service" : "Guide";
  const html = `${headHtml(page.path, config)}
<body>
<a class="skip" href="#quote">Skip to quote form</a>
${headerHtml(config)}
<main>
  <article class="wrap seo-hero">
    <p class="eyebrow">${escapeHtml(eyebrow)}</p>
    <h1>${escapeHtml(page.h1)}</h1>
    <p class="lede">${escapeHtml(page.intro)}</p>
  </article>
  <div class="wrap seo-form">
    ${quoteFormHtml()}
  </div>
  <div class="wrap seo-body">
    ${sectionsHtml(page.sections)}
    <section id="faq">
      <p class="eyebrow">Questions</p>
      <h2>Straight answers.</h2>
      <div class="faq-list">
        ${faqHtml(page.faqs)}
      </div>
    </section>
    <section class="related">
      ${linkList("Nearby and related towns", related.locations)}
      ${linkList("Related services", related.services)}
      ${linkList("Guides", related.guides)}
    </section>
  </div>
</main>
${footerHtml(config)}
</body>
</html>`;
  return html;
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

export function llmsTxt(config) {
  const locLines = LOCATIONS.map((page) => `- ${page.h1}: ${config.siteUrl}${page.path}`).join("\n");
  const serviceLines = SERVICES.map((page) => `- ${page.name}: ${config.siteUrl}${page.path}`).join("\n");
  const guideLines = GUIDES.map((page) => `- ${page.name}: ${config.siteUrl}${page.path}`).join("\n");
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

## Location pages

${locLines}

## Service pages

${serviceLines}

## Guides

${guideLines}

## Other pages

- Home and quote: ${config.siteUrl}/
- Privacy: ${config.siteUrl}/privacy
- Terms: ${config.siteUrl}/terms
- Group (holding company overview, not the courier brand): ${config.siteUrl}/group
`;
}
