import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { loadConfig } from "../config.js";
import { pageBodyWordCount } from "../lib/copy.js";
import { jsonLd } from "../lib/seo.js";
import { HTML_CACHE_CONTROL } from "../lib/render.js";
import {
  allSeoPages,
  GUIDES,
  HUBS,
  LOCATIONS,
  ROUTE_HUBS,
  ROUTES,
  SERVICE_LOCATIONS,
  SERVICES,
  sitemapEntries,
} from "../lib/pages.js";
import { createApp } from "../server.js";

const cfg = loadConfig({
  brandName: "Same Day Courier",
  siteUrl: "https://example.test",
  legal: {
    name: "Onarvo Ltd",
    companyNumber: "17040899",
    jurisdiction: "England and Wales",
    registeredAddress: "Unit 30 The Mansley Centre, Timothy's Bridge Road, Stratford-Upon-Avon, CV37 9NQ",
  },
  quote: { toEmail: "ops@example.test", fromEmail: "quotes@example.test", sendCustomerConfirmation: false },
  resendApiKey: "re_test",
  // Not read from the environment: the host sets real codes in production.
  googleSiteVerification: "",
  bingSiteVerification: "",
});

let server;
let base;

before(async () => {
  server = createApp({ config: cfg, sendEmail: async () => ({ ok: true }) });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

async function get(pathname) {
  const res = await fetch(base + pathname);
  const text = await res.text();
  return { res, text };
}

function parseLd(html) {
  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(match, "JSON-LD script missing");
  return JSON.parse(match[1]);
}

function graphTypes(doc) {
  return doc["@graph"].flatMap((n) => (Array.isArray(n["@type"]) ? n["@type"] : [n["@type"]]));
}

function courierPaths() {
  return ["/", "/privacy", "/cookies", "/terms", ...allSeoPages().map((page) => page.path)];
}

test("default SITE_URL is the courier host", () => {
  const prev = process.env.SITE_URL;
  delete process.env.SITE_URL;
  try {
    assert.equal(loadConfig().siteUrl, "https://samedaycourier.miragano.app");
  } finally {
    if (prev === undefined) delete process.env.SITE_URL;
    else process.env.SITE_URL = prev;
  }
});

test("page data includes hand-written and generated locations, services, guides, routes and hubs", () => {
  assert.equal(LOCATIONS.filter((page) => !page.generated).length, 30);
  assert.equal(LOCATIONS.filter((page) => page.generated).length, 16);
  assert.equal(SERVICES.length, 10);
  assert.equal(SERVICE_LOCATIONS.length, 32);
  assert.equal(GUIDES.length, 17);
  assert.equal(ROUTES.filter((page) => !page.generated).length, 12);
  assert.equal(ROUTES.length, 1465);
  assert.equal(HUBS.length, 4);
  assert.equal(ROUTE_HUBS.length, 31);
  for (const name of [
    "Leicester",
    "Nottingham",
    "Derby",
    "Birmingham",
    "Coventry",
    "Northampton",
    "Loughborough",
    "Peterborough",
    "Leeds",
    "Sheffield",
    "Manchester",
    "London",
    "Milton Keynes",
    "Cambridge",
    "Oxford",
    "Bristol",
    "Liverpool",
    "Market Harborough",
    "Melton Mowbray",
    "Corby",
    "Burton upon Trent",
    "Leamington Spa",
    "Solihull",
    "Lichfield",
  ]) {
    assert.ok(LOCATIONS.some((page) => page.name === name), `missing ${name}`);
  }
  assert.ok(SERVICES.some((page) => page.slug === "urgent-same-day-courier"));
  assert.ok(GUIDES.some((page) => page.slug === "what-affects-a-same-day-courier-quote"));
  assert.ok(GUIDES.some((page) => page.slug === "what-size-van-do-i-need" && page.sections.some((s) => s.table)));
});

test("body word counts: hand pages as before, generated pages are not thin", () => {
  for (const page of LOCATIONS) {
    const n = pageBodyWordCount(page);
    const min = page.generated ? 400 : 500;
    assert.ok(n >= min, `${page.path} has ${n} body words`);
    assert.ok(n <= 900, `${page.path} has ${n} body words (unexpectedly long)`);
  }
  for (const page of SERVICES) {
    const n = pageBodyWordCount(page);
    assert.ok(n >= 500, `${page.path} has ${n} body words`);
  }
  for (const page of SERVICE_LOCATIONS) {
    const n = pageBodyWordCount(page);
    assert.ok(n >= 350, `${page.path} has ${n} body words`);
  }
  for (const page of ROUTES.filter((route) => route.generated)) {
    const n = pageBodyWordCount(page);
    assert.ok(n >= 400, `${page.path} has ${n} body words`);
  }
  for (const page of GUIDES) {
    const n = pageBodyWordCount(page);
    assert.ok(n >= 800, `${page.path} has ${n} body words`);
    assert.ok(n <= 1200, `${page.path} has ${n} body words`);
  }
});

test("every sitemap URL returns 200 with unique title, unique meta, one H1, canonical and valid JSON-LD", async () => {
  const index = await get("/sitemap.xml");
  assert.equal(index.res.status, 200);
  assert.match(index.text, /<sitemapindex /);
  const children = [...index.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(children.length >= 5);
  const sitemap = { text: "" };
  for (const child of children) {
    const res = await get(new URL(child).pathname);
    assert.equal(res.res.status, 200, child);
    assert.match(res.text, /<urlset /);
    sitemap.text += res.text;
  }
  const locs = [...sitemap.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const expected = sitemapEntries().map((entry) =>
    entry.path === "/" ? "https://example.test/" : `https://example.test${entry.path}`
  );
  assert.deepEqual(locs.sort(), expected.sort());
  assert.match(sitemap.text, /<lastmod>2026-12-02<\/lastmod>/);

  const titles = new Set();
  const metas = new Set();
  const h1s = new Set();
  for (const loc of locs) {
    const pathname = new URL(loc).pathname.replace(/\/$/, "") || "/";
    const { res, text } = await get(pathname);
    assert.equal(res.status, 200, pathname);
    assert.equal(res.headers.get("cache-control"), HTML_CACHE_CONTROL, pathname);
    const title = text.match(/<title>([^<]+)<\/title>/)[1];
    const h1Matches = [...text.matchAll(/<h1>([^<]+)<\/h1>/g)];
    assert.equal(h1Matches.length, 1, `H1 count on ${pathname}`);
    const h1 = h1Matches[0][1];
    const meta = text.match(/<meta name="description" content="([^"]+)"/)[1];
    const canonical = text.match(/<link rel="canonical" href="([^"]+)"/)[1];
    assert.equal(canonical, loc, pathname);
    assert.match(text, /hreflang="en-GB"/);
    assert.match(text, /og:image:alt/);
    assert.ok(!titles.has(title), `duplicate title ${title}`);
    assert.ok(!metas.has(meta), `duplicate meta ${meta}`);
    assert.ok(!h1s.has(h1), `duplicate h1 ${h1}`);
    titles.add(title);
    metas.add(meta);
    h1s.add(h1);
    const doc = parseLd(text);
    assert.equal(doc["@context"], "https://schema.org");
    assert.ok(Array.isArray(doc["@graph"]));
    const blob = JSON.stringify(doc);
    assert.doesNotMatch(blob, /aggregateRating/);
    assert.doesNotMatch(blob, /"review"/);
    assert.doesNotMatch(blob, /"telephone"/);
    assert.doesNotMatch(blob, /SearchAction/);
    jsonLd(pathname, cfg);
  }
});

test("generated pages have unique intros and keep the quote form", async () => {
  const intros = new Set();
  for (const page of allSeoPages()) {
    const { res, text } = await get(page.path);
    assert.equal(res.status, 200, page.path);
    intros.add(page.intro);
    assert.doesNotMatch(text, /\u2014/);
    assert.match(text, /id="quote"/);
    assert.match(text, /Step 1 of 3: from and to/);
    assert.doesNotMatch(text, /href="tel:/);
    assert.doesNotMatch(text, /href="mailto:/);
    const related = [...text.matchAll(/<section class="related">[\s\S]*?<\/section>/g)];
    assert.ok(related.length, `related missing on ${page.path}`);
    const hrefs = [...related[0][0].matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(hrefs.length >= 6, `${page.path} related ${hrefs.length}`);
    assert.ok(hrefs.length <= 10, `${page.path} related ${hrefs.length}`);
  }
  assert.equal(intros.size, allSeoPages().length);
});

test("location intros stay unique after swapping the city name", () => {
  const stems = LOCATIONS.map((page) => page.intro.split(page.name).join("CITY"));
  assert.equal(new Set(stems).size, stems.length);
});

test("JSON-LD types match page kind, with 3-level breadcrumbs on inner pages", async () => {
  const loc = parseLd((await get("/locations/leicester")).text);
  const locTypes = graphTypes(loc);
  assert.ok(locTypes.includes("Service"));
  assert.ok(locTypes.includes("FAQPage"));
  assert.ok(locTypes.includes("BreadcrumbList"));
  const locCrumbs = loc["@graph"].find((n) => n["@type"] === "BreadcrumbList").itemListElement;
  assert.equal(locCrumbs.length, 3);
  assert.equal(locCrumbs[1].item, "https://example.test/locations");
  assert.equal(locCrumbs[2].item, "https://example.test/locations/leicester");

  const service = parseLd((await get("/services/urgent-same-day-courier")).text);
  assert.ok(graphTypes(service).includes("Service"));
  const serviceCrumbs = service["@graph"].find((n) => n["@type"] === "BreadcrumbList").itemListElement;
  assert.equal(serviceCrumbs.length, 3);
  assert.equal(serviceCrumbs[1].item, "https://example.test/services");

  const guide = parseLd((await get("/guides/what-affects-a-same-day-courier-quote")).text);
  const guideTypes = graphTypes(guide);
  assert.ok(guideTypes.includes("Article"));
  assert.ok(guideTypes.includes("BlogPosting"));
  assert.ok(guideTypes.includes("FAQPage"));
  assert.ok(!guideTypes.includes("Service"));
  const article = guide["@graph"].find((n) => Array.isArray(n["@type"]) && n["@type"].includes("BlogPosting"));
  assert.equal(article.author.name, "Same Day Courier");
  assert.ok(article.datePublished);
  assert.ok(article.dateModified);
  const guideCrumbs = guide["@graph"].find((n) => n["@type"] === "BreadcrumbList").itemListElement;
  assert.equal(guideCrumbs.length, 3);
  assert.equal(guideCrumbs[1].item, "https://example.test/guides");

  const route = parseLd((await get("/routes/leicester-to-london")).text);
  assert.ok(graphTypes(route).includes("Service"));
  const routeCrumbs = route["@graph"].find((n) => n["@type"] === "BreadcrumbList").itemListElement;
  assert.equal(routeCrumbs.length, 4);
  assert.equal(routeCrumbs[1].item, "https://example.test/routes");
  assert.equal(routeCrumbs[2].item, "https://example.test/routes/from/leicester");
  assert.equal(routeCrumbs[3].item, "https://example.test/routes/leicester-to-london");

  const generatedRoute = parseLd((await get("/routes/corby-to-felixstowe")).text);
  assert.ok(graphTypes(generatedRoute).includes("Service"));
  assert.ok(graphTypes(generatedRoute).includes("FAQPage"));
  const genCrumbs = generatedRoute["@graph"].find((n) => n["@type"] === "BreadcrumbList").itemListElement;
  assert.deepEqual(
    genCrumbs.map((c) => c.item),
    [
      "https://example.test/",
      "https://example.test/routes",
      "https://example.test/routes/from/corby",
      "https://example.test/routes/corby-to-felixstowe",
    ]
  );

  const serviceTown = parseLd((await get("/services/document-courier/nottingham")).text);
  assert.ok(graphTypes(serviceTown).includes("Service"));
  assert.ok(graphTypes(serviceTown).includes("FAQPage"));
  const stCrumbs = serviceTown["@graph"].find((n) => n["@type"] === "BreadcrumbList").itemListElement;
  assert.deepEqual(
    stCrumbs.map((c) => c.item),
    [
      "https://example.test/",
      "https://example.test/services",
      "https://example.test/services/document-courier",
      "https://example.test/services/document-courier/nottingham",
    ]
  );
  const stService = serviceTown["@graph"].find((n) => n["@type"] === "Service");
  assert.deepEqual(stService.areaServed, { "@type": "City", name: "Nottingham" });

  const originHub = parseLd((await get("/routes/from/leicester")).text);
  assert.ok(graphTypes(originHub).includes("CollectionPage"));
  const hubCrumbs = originHub["@graph"].find((n) => n["@type"] === "BreadcrumbList").itemListElement;
  assert.equal(hubCrumbs.length, 3);
  assert.equal(hubCrumbs[1].item, "https://example.test/routes");

  const hub = parseLd((await get("/locations")).text);
  assert.ok(graphTypes(hub).includes("CollectionPage"));
  assert.ok(!graphTypes(hub).includes("Service"));
});

test("sitemap and llms.txt list hubs, services, locations, routes and guides", async () => {
  const index = await get("/sitemap.xml");
  assert.equal(index.res.status, 200);
  const sitemap = { text: "" };
  for (const name of ["pages", "locations", "services", "routes", "guides"]) {
    assert.match(index.text, new RegExp(`https://example.test/sitemaps/${name}.xml`));
    sitemap.text += (await get(`/sitemaps/${name}.xml`)).text;
  }
  const llms = await get("/llms.txt");
  assert.match(sitemap.text, /https:\/\/example.test\/locations\/leicester/);
  assert.match(sitemap.text, /https:\/\/example.test\/services\/urgent-same-day-courier/);
  assert.match(sitemap.text, /https:\/\/example.test\/guides\/how-much-does-a-same-day-courier-cost/);
  assert.match(sitemap.text, /https:\/\/example.test\/routes\/leicester-to-london/);
  assert.match(sitemap.text, /https:\/\/example.test\/locations</);
  assert.match(sitemap.text, /https:\/\/example.test\/services</);
  assert.match(sitemap.text, /https:\/\/example.test\/guides</);
  assert.match(sitemap.text, /https:\/\/example.test\/routes</);
  assert.match(sitemap.text, /https:\/\/example.test\/cookies</);
  for (const page of allSeoPages()) {
    assert.ok(sitemap.text.includes(`<loc>https://example.test${page.path}</loc>`), page.path);
  }
  assert.match(llms.text, /only contact path/);
  assert.match(llms.text, /## Hubs/);
  assert.match(llms.text, /## Services/);
  assert.match(llms.text, /## Locations/);
  assert.match(llms.text, /## Routes/);
  assert.match(llms.text, /## Guides/);
  assert.match(llms.text, /\/locations\/leicester/);
  assert.match(llms.text, /\/routes\/leicester-to-london/);
  assert.doesNotMatch(llms.text, /Use the phone and email published/);
  assert.doesNotMatch(sitemap.text, /\/group/);
  assert.doesNotMatch(llms.text, /Onarvo Group/);
  assert.doesNotMatch(llms.text, /\u2014/);
});

test("courier pages do not publish phone, email or click-to-call", async () => {
  for (const path of courierPaths()) {
    const { text } = await get(path);
    assert.doesNotMatch(text, /href="tel:/, path);
    assert.doesNotMatch(text, /href="mailto:/, path);
    assert.doesNotMatch(text, /Call us/, path);
    assert.doesNotMatch(text, /0116 000 0000/, path);
    assert.doesNotMatch(text, /hello@example.test/, path);
    assert.doesNotMatch(text, /Onarvo Group/, path);
    assert.doesNotMatch(text, /href="\/group"/, path);
  }
});

test("verification metas appear only when env values are set", async () => {
  const { text: plain } = await get("/");
  assert.doesNotMatch(plain, /google-site-verification/);
  assert.doesNotMatch(plain, /msvalidate\.01/);

  const withKeys = createApp({
    config: { ...cfg, googleSiteVerification: "google-token", bingSiteVerification: "bing-token" },
    sendEmail: async () => ({ ok: true }),
  });
  await new Promise((resolve) => withKeys.listen(0, "127.0.0.1", resolve));
  const keyedBase = `http://127.0.0.1:${withKeys.address().port}`;
  try {
    const html = await (await fetch(keyedBase + "/")).text();
    assert.match(html, /<meta name="google-site-verification" content="google-token"/);
    assert.match(html, /<meta name="msvalidate.01" content="bing-token"/);
    const loc = await (await fetch(keyedBase + "/locations/leicester")).text();
    assert.match(loc, /google-site-verification/);
  } finally {
    await new Promise((resolve) => withKeys.close(resolve));
  }
});

test("favicon.ico is served", async () => {
  const res = await fetch(base + "/favicon.ico");
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type"), /icon|octet-stream/);
});

test("quote API is not given the public HTML cache policy", async () => {
  const res = await fetch(base + "/api/quote", { method: "GET" });
  assert.equal(res.status, 405);
  const cache = res.headers.get("cache-control") || "";
  assert.doesNotMatch(cache, /stale-while-revalidate/);
});

function assertGtmOnce(text, path) {
  const ids = text.match(/GTM-KTV32RG5/g) || [];
  assert.equal(ids.length, 2, `GTM id count on ${path}`);
  const loaders = text.match(/googletagmanager\.com\/gtm\.js\?id=/g) || [];
  assert.equal(loaders.length, 1, `gtm.js loader count on ${path}`);
  const noscript = text.match(/googletagmanager\.com\/ns\.html\?id=GTM-KTV32RG5/g) || [];
  assert.equal(noscript.length, 1, `GTM noscript count on ${path}`);
  const head = text.split("</head>")[0];
  const body = text.split(/<body[^>]*>/)[1] || "";
  assert.match(head, /gtag\('consent', 'default'/, path);
  assert.match(head, /'ad_storage': 'denied'/, path);
  assert.match(head, /'ad_user_data': 'denied'/, path);
  assert.match(head, /'ad_personalization': 'denied'/, path);
  assert.match(head, /'analytics_storage': 'denied'/, path);
  assert.match(head, /'functionality_storage': 'granted'/, path);
  assert.match(head, /'security_storage': 'granted'/, path);
  assert.match(head, /'wait_for_update': 500/, path);
  assert.ok(head.indexOf("gtag('consent', 'default'") < head.indexOf("gtm.js?id="), `consent default before GTM on ${path}`);
  assert.match(head, /dataLayer','GTM-KTV32RG5'\)/, path);
  assert.match(body.slice(0, 500), /ns\.html\?id=GTM-KTV32RG5/, path);
  assert.match(text, /id="cookie-banner"/, path);
  assert.match(text, /data-cookie-accept/, path);
  assert.match(text, /data-cookie-reject/, path);
  assert.match(text, /href="\/cookies"/, path);
  assert.match(text, /data-cookie-settings/, path);
}

test("GTM-KTV32RG5 is installed once on home, generated, legal and 404 pages", async () => {
  for (const path of ["/", "/privacy", "/cookies", "/terms", "/locations/leicester", "/guides/how-much-does-a-same-day-courier-cost", "/missing-page"]) {
    const { res, text } = await get(path);
    assert.ok(res.status === 200 || res.status === 404, path);
    assertGtmOnce(text, path);
    const csp = res.headers.get("content-security-policy") || "";
    assert.match(csp, /googletagmanager\.com/);
    assert.match(csp, /google-analytics\.com/);
    assert.match(csp, /googleadservices\.com/);
    assert.match(csp, /connect-src[^;]*https:\/\/www\.google\.com/);
    assert.match(csp, /connect-src[^;]*https:\/\/www\.google\.co\.uk/);
    assert.match(csp, /connect-src[^;]*https:\/\/ad\.doubleclick\.net/);
    assert.match(csp, /connect-src[^;]*https:\/\/googleads\.g\.doubleclick\.net/);
    assert.match(csp, /img-src[^;]*https:\/\/www\.google\.com/);
    assert.match(csp, /img-src[^;]*https:\/\/www\.google\.co\.uk/);
    assert.match(csp, /img-src[^;]*https:\/\/ad\.doubleclick\.net/);
    assert.match(csp, /img-src[^;]*https:\/\/googleads\.g\.doubleclick\.net/);
    assert.match(csp, /script-src[^;]*https:\/\/www\.google\.com/);
    assert.match(csp, /script-src[^;]*https:\/\/www\.google\.co\.uk/);
    assert.match(csp, /frame-src[^;]*https:\/\/www\.googletagmanager\.com/);
    assert.match(csp, /frame-src[^;]*https:\/\/www\.google\.com/);
    assert.match(csp, /frame-src[^;]*https:\/\/www\.google\.co\.uk/);
    assert.match(csp, /frame-src[^;]*https:\/\/googleads\.g\.doubleclick\.net/);
  }
});
