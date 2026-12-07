import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { loadConfig } from "../config.js";
import { direction, distanceBand, driveMinutes, formatRange, latestCollectionFor5pm, roadMiles, straightMiles } from "../lib/geo.js";
import { customerFromPence, formatPounds, loadSnapshot, routePrice } from "../lib/prices.js";
import { CORE, MAIN_ORIGINS, MAJOR, MIN_ROUTE_MILES, SECONDARY, place, routePairs, routeSlug } from "../lib/route-gen.js";
import { allSeoPages, getSeoPage, LOCATIONS, ROUTE_HUBS, ROUTES, SERVICE_LOCATIONS, SERVICES, sitemapGroups } from "../lib/pages.js";
import { PLACES } from "../lib/data/places.js";
import { buildSnapshot, defaultWhen } from "../scripts/prices-snapshot.js";
import { createApp } from "../server.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const cfg = loadConfig({
  brandName: "Same Day Courier",
  siteUrl: "https://example.test",
  quote: { toEmail: "ops@example.test", fromEmail: "quotes@example.test", sendCustomerConfirmation: false },
  resendApiKey: "re_test",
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
  return { res, text: await res.text() };
}

function parseLd(html) {
  const match = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  return JSON.parse(match[1]);
}

// ---------- geo ----------

test("distance and drive time estimates are sane and documented as estimates", () => {
  const leicester = place("leicester");
  const london = place("london");
  const glasgow = place("glasgow");
  const straight = straightMiles(leicester, london);
  assert.ok(straight > 85 && straight < 95, `Leicester to London straight line ${straight}`);
  const miles = roadMiles(leicester, london);
  assert.ok(miles >= 100 && miles <= 120, `Leicester to London road ${miles}`);
  assert.ok(roadMiles(leicester, glasgow) > 280);
  assert.equal(roadMiles(leicester, london), roadMiles(london, leicester));
  const drive = driveMinutes(leicester, london);
  assert.ok(drive.low >= 110 && drive.low <= 150, `low ${drive.low}`);
  assert.ok(drive.high > drive.low);
  assert.match(formatRange(drive), /^about \d+ hours?( \d+ minutes)? to \d+ hours?( \d+ minutes)?$/);
  assert.equal(direction(leicester, london), "south-east");
  assert.equal(direction(leicester, glasgow), "north-west");
  assert.equal(distanceBand(15), "local");
  assert.equal(distanceBand(300), "very-long");
  assert.equal(latestCollectionFor5pm({ high: 60 }), "3:30pm");
  assert.equal(latestCollectionFor5pm({ high: 600 }), null);
});

test("every place has coordinates, a central postcode and a tier", () => {
  const slugs = new Set();
  for (const p of PLACES) {
    assert.ok(!slugs.has(p.slug), `duplicate place ${p.slug}`);
    slugs.add(p.slug);
    assert.ok(p.lat > 49 && p.lat < 61 && p.lng > -8 && p.lng < 2, `${p.slug} coordinates`);
    assert.match(p.postcode, /^[A-Z]{1,2}\d[A-Z\d]? \d[A-Z]{2}$/, `${p.slug} postcode`);
    assert.ok(["core", "major", "secondary"].includes(p.tier));
    if (p.tier === "core") assert.ok(p.roads && p.collect && p.deliver && p.area, `${p.slug} core attributes`);
    else assert.ok(p.approach && p.deliver, `${p.slug} destination attributes`);
  }
  assert.equal(CORE.length, 31);
  assert.equal(MAJOR.length, 15);
  assert.equal(SECONDARY.length, 13);
});

// ---------- route set ----------

test("route set: core to core both ways, core to major cities, main origins to secondary", () => {
  const slugs = new Set(ROUTES.map((r) => r.slug));
  assert.equal(slugs.size, ROUTES.length, "route slugs are unique");
  for (const a of CORE) {
    for (const b of CORE) {
      if (a === b) continue;
      const want = roadMiles(a, b) >= MIN_ROUTE_MILES;
      assert.equal(slugs.has(routeSlug(a, b)), want, routeSlug(a, b));
    }
    for (const m of MAJOR) assert.ok(slugs.has(routeSlug(a, m)), routeSlug(a, m));
    for (const s of SECONDARY) assert.equal(slugs.has(routeSlug(a, s)), MAIN_ORIGINS.includes(a.slug), routeSlug(a, s));
  }
  const coreSlugs = new Set(CORE.map((p) => p.slug));
  for (const route of ROUTES) {
    assert.ok(coreSlugs.has(route.fromSlug), `${route.slug} starts outside the core towns`);
    assert.notEqual(route.fromSlug, route.toSlug);
    assert.equal(route.path, `/routes/${route.slug}`);
  }
  assert.equal(routePairs().length, ROUTES.length);
});

test("generated route pages answer first, carry 4 to 6 FAQs and computed facts", () => {
  for (const route of ROUTES) {
    assert.ok(route.facts, `${route.slug} facts`);
    if (!route.generated) continue;
    assert.ok(route.faqs.length >= 4 && route.faqs.length <= 6, `${route.slug} has ${route.faqs.length} FAQs`);
    const firstSentence = route.intro.split(". ")[0];
    assert.match(firstSentence, new RegExp(`${route.from} to ${route.to}`));
    assert.match(firstSentence, new RegExp(`about ${route.facts.miles} road miles`));
    assert.ok(route.intro.includes(route.facts.driveText));
    assert.ok(route.sections.length >= 5);
    assert.ok(route.hubPaths.every((p) => getSeoPage(p)), `${route.slug} hub`);
  }
});

test("copy on route pages differs by real attributes, not only by the town names", () => {
  const stems = new Set();
  for (const route of ROUTES.filter((r) => r.generated)) {
    const body = route.sections
      .flatMap((s) => s.paragraphs)
      .join(" ")
      .split(route.from)
      .join("A")
      .split(route.to)
      .join("B");
    stems.add(body);
  }
  assert.equal(stems.size, ROUTES.filter((r) => r.generated).length);
});

test("a destination with an emission zone, port or crossing says so", () => {
  const london = getSeoPage("/routes/nottingham-to-london");
  assert.match(JSON.stringify(london.sections), /Ultra Low Emission Zone/);
  const felix = getSeoPage("/routes/corby-to-felixstowe");
  assert.match(JSON.stringify(felix.sections), /busiest container port/);
  assert.ok(felix.faqs.some((f) => /port at Felixstowe/.test(f.q)));
  const dover = getSeoPage("/routes/leicester-to-dover");
  assert.match(JSON.stringify(dover.sections), /Dartford Crossing/);
  const local = getSeoPage("/routes/leicester-to-loughborough");
  assert.doesNotMatch(JSON.stringify(local.sections), /Emission Zone|port/i);
});

// ---------- prices ----------

test("customer from price is high x 1.25 rounded up to 50p", () => {
  assert.equal(customerFromPence(1000), 1250);
  assert.equal(customerFromPence(1001), 1300);
  assert.equal(customerFromPence(8000), 10000);
  assert.equal(customerFromPence(0), null);
  assert.equal(customerFromPence("x"), null);
  assert.equal(formatPounds(12500), "£125");
  assert.equal(formatPounds(12550), "£125.50");
});

test("routePrice only returns a price from a dated snapshot entry", () => {
  const empty = { generatedAt: null, routes: { "leicester-to-london": { low: 1, middle: 2, high: 9000 } } };
  assert.equal(routePrice("leicester-to-london", empty), null);
  const snap = { generatedAt: "2026-12-08T09:00:00Z", routes: { "leicester-to-london": { low: 7000, middle: 8000, high: 9000 } } };
  assert.deepEqual(routePrice("leicester-to-london", snap), { fromPence: 11250, label: "£112.50", asOf: "2026-12-08" });
  assert.equal(routePrice("leicester-to-leeds", snap), null);
  assert.deepEqual(loadSnapshot(path.join(os.tmpdir(), "no-such-snapshot.json")).routes, {});
});

test("with the committed snapshot empty, no route shows a pound figure", async () => {
  const snap = JSON.parse(fs.readFileSync(path.join(ROOT, "lib/data/prices-snapshot.json"), "utf8"));
  if (Object.keys(snap.routes).length) return;
  for (const p of ["/routes/leicester-to-london", "/routes/corby-to-felixstowe", "/routes/oakham-to-glasgow"]) {
    const { text } = await get(p);
    const main = text.split("<main>")[1];
    assert.doesNotMatch(main, /£\d/, p);
    assert.doesNotMatch(JSON.stringify(parseLd(text)), /"offers"/, p);
  }
});

test("the snapshot script prices each route and keeps the engine's figures", async () => {
  const calls = [];
  const fakeFetch = async (url, init) => {
    const u = new URL(url);
    const body = Object.fromEntries(u.searchParams);
    calls.push({ url: u.origin + u.pathname, init, body });
    if (body.to === place("glasgow").postcode) return { ok: false, status: 500, json: async () => ({}) };
    return { ok: true, json: async () => ({ price: { currency: "GBP", lowPence: 5000, middlePence: 6000, highPence: 7000, miles: 42, estimated: false } }) };
  };
  const pairs = [
    [place("leicester"), place("london")],
    [place("leicester"), place("glasgow")],
  ];
  const { snapshot, failures } = await buildSnapshot({
    apiUrl: "https://hb.example/",
    apiKey: "k",
    when: "2026-12-08T10:00:00.000Z",
    fetchImpl: fakeFetch,
    pairs,
    now: new Date("2026-12-07T12:00:00Z"),
  });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, "https://hb.example/api/v1/price");
  assert.equal(calls[0].init.headers.Authorization, "Bearer k");
  assert.deepEqual(calls[0].body, { from: "LE1 5BD", to: place("london").postcode, vehicleClass: "SMALL_VAN", when: "2026-12-08T10:00:00.000Z" });
  assert.deepEqual(snapshot.routes, { "leicester-to-london": { low: 5000, middle: 6000, high: 7000, distanceMiles: 42 } });
  assert.equal(failures.length, 1);
  assert.equal(failures[0].slug, "leicester-to-glasgow");
  assert.equal(routePrice("leicester-to-london", snapshot).label, "£87.50");
  // Saturday 5 Dec 2026 rolls to Monday 7 Dec, 10:00 UK (GMT in December).
  assert.equal(defaultWhen(new Date("2026-12-05T12:00:00Z")), "2026-12-07T10:00:00.000Z");
});

test("no page render path calls the price endpoint", () => {
  for (const file of ["lib/prices.js", "lib/route-gen.js", "lib/render.js", "lib/pages.js", "server.js"]) {
    const code = fs
      .readFileSync(path.join(ROOT, file), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^\s*\/\/.*$/gm, "");
    assert.doesNotMatch(code, /api\/v1\/price/, file);
    assert.doesNotMatch(code, /from "\.\.?\/scripts\//, file);
    if (file !== "server.js") assert.doesNotMatch(code, /\bfetch\(/, file);
  }
});

// ---------- metadata, links, sitemaps ----------

test("titles, descriptions and H1s are unique across every page", () => {
  for (const field of ["title", "description", "h1"]) {
    const seen = new Map();
    for (const page of allSeoPages()) {
      assert.ok(page[field], `${page.path} missing ${field}`);
      assert.ok(!seen.has(page[field]), `duplicate ${field} on ${page.path} and ${seen.get(page[field])}`);
      seen.set(page[field], page.path);
    }
  }
  for (const page of allSeoPages()) {
    assert.ok(page.description.length <= 200, `${page.path} description is ${page.description.length} chars`);
  }
});

test("every internal link on every generated page resolves, and nothing links to itself", async () => {
  const known = new Set(["/", "/privacy", "/cookies", "/terms", ...allSeoPages().map((p) => p.path)]);
  for (const page of allSeoPages()) {
    const { text } = await get(page.path);
    assert.doesNotMatch(text, /—/, `${page.path} has an em dash`);
    const main = text.split("<main>")[1].split("</main>")[0];
    for (const [, href] of main.matchAll(/href="(\/[^"#?]*)/g)) {
      const target = href.replace(/\/$/, "") || "/";
      assert.ok(known.has(target), `${page.path} links to missing ${href}`);
      assert.notEqual(target, page.path, `${page.path} links to itself`);
    }
  }
});

test("FAQPage schema matches the questions shown on the page", async () => {
  for (const p of ["/routes/derby-to-cardiff", "/locations/corby", "/services/urgent-pallet-delivery/derby", "/routes/leicester-to-london"]) {
    const { text } = await get(p);
    const shown = [...text.matchAll(/<summary>([^<]+)<\/summary>/g)].map((m) => m[1].replace(/&#39;/g, "'").replace(/&amp;/g, "&"));
    const faq = parseLd(text)["@graph"].find((n) => n["@type"] === "FAQPage");
    assert.deepEqual(faq.mainEntity.map((q) => q.name), shown, p);
    for (const q of faq.mainEntity) assert.ok(q.acceptedAnswer.text.length > 40, `${p}: ${q.name}`);
  }
});

test("no orphans: every route is listed on its origin hub, every hub on /routes", async () => {
  const routesHub = (await get("/routes")).text;
  for (const hub of ROUTE_HUBS) assert.ok(routesHub.includes(`href="${hub.path}"`), hub.path);
  for (const hub of ROUTE_HUBS) {
    const { text } = await get(hub.path);
    for (const route of ROUTES.filter((r) => r.fromSlug === hub.originSlug)) {
      assert.ok(text.includes(`href="${route.path}"`), `${route.path} missing from ${hub.path}`);
    }
  }
  for (const service of SERVICES.filter((s) => SERVICE_LOCATIONS.some((p) => p.serviceSlug === s.slug))) {
    const { text } = await get(service.path);
    for (const child of SERVICE_LOCATIONS.filter((p) => p.serviceSlug === service.slug)) {
      assert.ok(text.includes(`href="${child.path}"`), `${child.path} missing from ${service.path}`);
    }
  }
  // Every town is listed on the /locations hub; the home page keeps only the core towns and links to the hub.
  const hubPage = (await get("/locations")).text;
  for (const loc of LOCATIONS) assert.ok(hubPage.includes(`href="${loc.path}"`), `${loc.path} missing from /locations`);
  const home = (await get("/")).text;
  assert.ok(home.includes('href="/locations"'), "home links to /locations");
});

test("split sitemaps cover every page exactly once and stay under the URL limit", async () => {
  const groups = sitemapGroups();
  const all = Object.values(groups).flat().map((e) => e.path);
  assert.equal(new Set(all).size, all.length, "a URL appears in two sitemaps");
  for (const page of allSeoPages()) assert.ok(all.includes(page.path), page.path);
  for (const [name, entries] of Object.entries(groups)) {
    assert.ok(entries.length < 50000, name);
    const { res, text } = await get(`/sitemaps/${name}.xml`);
    assert.equal(res.status, 200);
    assert.equal((text.match(/<url>/g) || []).length, entries.length, name);
  }
  assert.equal((await get("/sitemaps/nope.xml")).res.status, 404);
  const robots = (await get("/robots.txt")).text;
  assert.match(robots, /Sitemap: https:\/\/example.test\/sitemap.xml/);
});

test("route pages show the facts box and a canonical to themselves", async () => {
  const { res, text } = await get("/routes/oakham-to-glasgow");
  assert.equal(res.status, 200);
  assert.match(text, /<link rel="canonical" href="https:\/\/example.test\/routes\/oakham-to-glasgow" \/>/);
  assert.match(text, /<dl class="facts"/);
  assert.match(text, /Needs an early-morning collection|Loaded in Oakham by about/);
  assert.match(text, /Leicester, about \d+ miles from Oakham/);
  const hand = (await get("/routes/leicester-to-london")).text;
  assert.match(hand, /<dl class="facts"/);
  assert.match(hand, /Typical drive time \(approximate, off-peak\)/);
  assert.doesNotMatch(hand, /<dt>Drive time, off-peak<\/dt>/);
});

test("llms.txt lists the hubs, route hubs and how to get a price", async () => {
  const { text } = await get("/llms.txt");
  assert.match(text, /## How to get a price/);
  assert.match(text, /## Routes by origin town/);
  assert.match(text, /\/routes\/from\/leicester/);
  assert.match(text, /## Services by town/);
  assert.match(text, /\/services\/urgent-same-day-courier\/leicester/);
  assert.doesNotMatch(text, /—/);
  assert.ok(text.length < 60000, `llms.txt is ${text.length} chars`);
});

// ---------- WILD Axis redirects ----------

test("every WILD Axis courier redirect lands on a page this site generates", async () => {
  const redirects = JSON.parse(fs.readFileSync(path.join(ROOT, "tests/fixtures/wildaxis-redirects.json"), "utf8"));
  assert.ok(redirects.length >= 400);
  for (const r of redirects) {
    assert.equal(r.statusCode, 301, r.source);
    const url = new URL(r.destination);
    assert.equal(url.origin, "https://samedaycourier.miragano.app", r.source);
    const p = url.pathname.replace(/\/$/, "") || "/";
    assert.ok(p === "/" || getSeoPage(p), `${r.source} -> ${p} does not exist`);
  }
  const sample = redirects.find((r) => r.source === "/same-day-courier/leicester-to-glasgow.html");
  const { res } = await get(new URL(sample.destination).pathname);
  assert.equal(res.status, 200);
});
