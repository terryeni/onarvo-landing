import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { loadConfig } from "../config.js";
import { jsonLd } from "../lib/seo.js";
import { allSeoPages, GUIDES, LOCATIONS, SERVICES } from "../lib/pages.js";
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

function courierPaths() {
  return ["/", "/privacy", "/terms", ...allSeoPages().map((page) => page.path)];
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

test("page data includes about 25 locations, the listed services and three guides", () => {
  assert.equal(LOCATIONS.length, 25);
  assert.equal(SERVICES.length, 9);
  assert.equal(GUIDES.length, 3);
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
  ]) {
    assert.ok(LOCATIONS.some((page) => page.name === name), `missing ${name}`);
  }
});

test("generated pages have unique titles, H1s, metas and intros", async () => {
  const titles = new Set();
  const h1s = new Set();
  const metas = new Set();
  const intros = new Set();
  for (const page of allSeoPages()) {
    const { res, text } = await get(page.path);
    assert.equal(res.status, 200, page.path);
    const title = text.match(/<title>([^<]+)<\/title>/)[1];
    const h1 = text.match(/<h1>([^<]+)<\/h1>/)[1];
    const meta = text.match(/<meta name="description" content="([^"]+)"/)[1];
    assert.equal(title, page.title);
    assert.equal(h1, page.h1);
    assert.ok(!titles.has(title), `duplicate title ${title}`);
    assert.ok(!h1s.has(h1), `duplicate h1 ${h1}`);
    assert.ok(!metas.has(meta), `duplicate meta ${meta}`);
    titles.add(title);
    h1s.add(h1);
    metas.add(meta);
    intros.add(page.intro);
    assert.doesNotMatch(text, /\u2014/);
    assert.match(text, /id="quote"/);
    assert.match(text, /Step 1 of 3: from and to/);
    assert.doesNotMatch(text, /href="tel:/);
    assert.doesNotMatch(text, /href="mailto:/);
  }
  assert.equal(intros.size, allSeoPages().length);
});

test("location intros stay unique after swapping the city name", () => {
  const stems = LOCATIONS.map((page) => page.intro.split(page.name).join("CITY"));
  assert.equal(new Set(stems).size, stems.length);
});

test("each generated page serves FAQPage, Service and BreadcrumbList JSON-LD", async () => {
  for (const page of allSeoPages()) {
    const { text } = await get(page.path);
    const doc = parseLd(text);
    const types = doc["@graph"].flatMap((n) => (Array.isArray(n["@type"]) ? n["@type"] : [n["@type"]]));
    assert.ok(types.includes("FAQPage"), `FAQPage missing on ${page.path}`);
    assert.ok(types.includes("Service"), `Service missing on ${page.path}`);
    assert.ok(types.includes("BreadcrumbList"), `BreadcrumbList missing on ${page.path}`);
    const service = doc["@graph"].find((n) => n["@type"] === "Service");
    const faq = doc["@graph"].find((n) => n["@type"] === "FAQPage");
    const crumbs = doc["@graph"].find((n) => n["@type"] === "BreadcrumbList");
    assert.equal(service.name, page.serviceName);
    assert.ok(!service.aggregateRating);
    assert.ok(!service.review);
    assert.ok(faq.mainEntity.length >= 3);
    assert.equal(crumbs.itemListElement[0].item, "https://example.test/");
    assert.equal(crumbs.itemListElement[1].item, `https://example.test${page.path}`);
    jsonLd(page.path, cfg);
  }
});

test("sitemap and llms.txt list generated pages", async () => {
  const sitemap = await get("/sitemap.xml");
  const llms = await get("/llms.txt");
  assert.equal(sitemap.res.status, 200);
  assert.match(sitemap.text, /https:\/\/example.test\/locations\/leicester/);
  assert.match(sitemap.text, /https:\/\/example.test\/services\/same-day-van-courier/);
  assert.match(sitemap.text, /https:\/\/example.test\/guides\/how-much-does-a-same-day-courier-cost/);
  for (const page of allSeoPages()) {
    assert.match(sitemap.text, new RegExp(`https://example.test${page.path}`));
  }
  assert.match(llms.text, /only contact path/);
  assert.match(llms.text, /\/locations\/leicester/);
  assert.doesNotMatch(llms.text, /Use the phone and email published/);
  assert.doesNotMatch(sitemap.text, /\/group/);
  assert.doesNotMatch(llms.text, /Onarvo Group/);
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
