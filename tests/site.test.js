import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { loadConfig } from "../config.js";
import { jsonLd } from "../lib/seo.js";
import { createApp } from "../server.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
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

test("home page uses the courier brand, not Onarvo, in title and OG", async () => {
  const { res, text } = await get("/");
  assert.equal(res.status, 200);
  assert.match(text, /<title>Same Day Courier Leicester \| Urgent same-day delivery UK<\/title>/);
  assert.match(text, /<h1>Same-day courier from Leicester<\/h1>/);
  assert.match(text, /Need it moved today\?/);
  assert.match(text, /og:site_name" content="Same Day Courier"/);
  assert.match(text, /og:image:alt/);
  assert.match(text, /hreflang="en-GB"/);
  assert.doesNotMatch(text, /<title>[^<]*Onarvo/);
  assert.doesNotMatch(text, /og:site_name" content="Onarvo/);
  assert.match(text, /operated by Onarvo Ltd \(company no\. 17040899\), registered in England and Wales/);
  assert.doesNotMatch(text, /\u2014/);
});

test("JSON-LD names the brand and uses Onarvo Ltd only as legalName / parent", async () => {
  const { text } = await get("/");
  const doc = parseLd(text);
  const org = doc["@graph"].find((n) => n["@type"] === "Organization" && n.name === "Same Day Courier");
  const website = doc["@graph"].find((n) => n["@type"] === "WebSite");
  const local = doc["@graph"].find((n) => Array.isArray(n["@type"]) && n["@type"].includes("CourierService"));
  const faq = doc["@graph"].find((n) => n["@type"] === "FAQPage");
  const crumbs = doc["@graph"].find((n) => n["@type"] === "BreadcrumbList");
  const service = doc["@graph"].find((n) => n["@type"] === "Service");
  const parent = doc["@graph"].find((n) => n.legalName === "Onarvo Ltd" && n.name === "Onarvo Ltd");
  assert.ok(org);
  assert.equal(org.legalName, "Onarvo Ltd");
  assert.ok(org.logo);
  assert.ok(website);
  assert.equal(website.url, "https://example.test");
  assert.ok(!JSON.stringify(doc).includes("SearchAction"));
  assert.ok(local);
  assert.equal(local.name, "Same Day Courier");
  assert.ok(local.logo);
  assert.ok(!local.streetAddress);
  assert.ok(!local.telephone);
  assert.ok(!local.aggregateRating);
  assert.ok(!local.review);
  assert.ok(faq.mainEntity.length >= 4);
  assert.ok(crumbs);
  assert.ok(service);
  assert.ok(parent);
  assert.equal(parent.identifier.value, "17040899");
});

test("jsonLd helper matches served markup types", () => {
  const doc = jsonLd("/", cfg);
  const types = doc["@graph"].flatMap((n) => (Array.isArray(n["@type"]) ? n["@type"] : [n["@type"]]));
  for (const needed of ["WebSite", "Organization", "LocalBusiness", "CourierService", "Service", "FAQPage", "BreadcrumbList"]) {
    assert.ok(types.includes(needed), `missing ${needed}`);
  }
  assert.ok(!types.includes("SearchAction"));
});

test("robots allow major AI crawlers and llms.txt describes the service", async () => {
  const robots = await get("/robots.txt");
  assert.equal(robots.res.status, 200);
  assert.match(robots.text, /GPTBot/);
  assert.match(robots.text, /ClaudeBot/);
  assert.match(robots.text, /PerplexityBot/);
  assert.match(robots.text, /Sitemap: https:\/\/example.test\/sitemap.xml/);
  const llms = await get("/llms.txt");
  assert.match(llms.text, /Same Day Courier is a UK same-day courier/);
  assert.match(llms.text, /Leicester/);
  const sitemap = await get("/sitemap.xml");
  assert.doesNotMatch(sitemap.text, /\/group/);
  assert.doesNotMatch(sitemap.text, /supply-chain-payment-plan/);
  assert.doesNotMatch(llms.text, /\/group/);
});

test("home is courier-only and does not show Onarvo Group", async () => {
  const home = await get("/");
  const header = home.text.split("<header")[1].split("</header>")[0];
  assert.doesNotMatch(header, /Onarvo/);
  assert.doesNotMatch(home.text, /Call us/);
  assert.match(home.text, /Step 1 of 3: from and to/);
  assert.doesNotMatch(home.text, /Onarvo Group/);
  assert.doesNotMatch(home.text, /Loaditude/);
  assert.doesNotMatch(home.text, /Digital Garage/);
  assert.doesNotMatch(home.text, /WILD Axis/);
  assert.doesNotMatch(home.text, /href="\/group"/);
  assert.match(home.text, /id="services"/);
  assert.match(home.text, /id="locations"/);
  assert.match(home.text, /id="guides"/);
  assert.match(home.text, /href="\/services"/);
  assert.match(home.text, /href="\/locations"/);
  assert.match(home.text, /href="\/guides"/);
  assert.match(home.text, /href="\/routes"/);
});

test("legacy Leicester URL 301s to the location page", async () => {
  for (const path of ["/leicester/same-day", "/leicester/same-day/"]) {
    const res = await fetch(base + path, { redirect: "manual" });
    assert.equal(res.status, 301, path);
    assert.equal(res.headers.get("location"), "/locations/leicester", path);
  }
  const page = await get("/locations/leicester");
  assert.equal(page.res.status, 200);
});

test("retired group and supply-chain URLs 301 to home", async () => {
  for (const path of [
    "/group",
    "/group/",
    "/group/index.html",
    "/supply-chain-payment-plan",
    "/supply-chain-payment-plan.html",
    "/supply-chain-payment-plan.pdf",
  ]) {
    const res = await fetch(base + path, { redirect: "manual" });
    assert.equal(res.status, 301, path);
    assert.equal(res.headers.get("location"), "/", path);
  }
});

test("privacy and terms name the legal operator", async () => {
  const privacy = await get("/privacy");
  const terms = await get("/terms");
  const cookies = await get("/cookies");
  assert.match(privacy.text, /operated by Onarvo Ltd \(company no\. 17040899\), registered in England and Wales/);
  assert.match(privacy.text, /Google Tag Manager and Google Ads/);
  assert.match(privacy.text, /href="\/cookies"/);
  assert.match(terms.text, /operated by Onarvo Ltd \(company no\. 17040899\), registered in England and Wales/);
  assert.equal(cookies.res.status, 200);
  assert.match(cookies.text, /<h1>Cookie policy<\/h1>/);
  assert.match(cookies.text, /sdc_consent/);
  assert.match(cookies.text, /_gcl_au/);
  assert.match(cookies.text, /policies\.google\.com\/privacy/);
  assert.match(cookies.text, /Cookie settings/);
});

test("copy files do not contain em dashes", () => {
  const files = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(html|txt|js|md|xml)$/.test(entry.name)) files.push(full);
    }
  }
  walk(path.join(ROOT, "public"));
  walk(path.join(ROOT, "lib"));
  for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    assert.equal(text.includes("\u2014"), false, `em dash in ${file}`);
  }
});
