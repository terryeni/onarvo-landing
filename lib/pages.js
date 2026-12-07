import { CONTENT_DATE } from "./copy.js";
import { escapeHtml } from "./html.js";
import { GUIDES } from "./guides.js";
import { HUBS } from "./hubs.js";
import { LOCATIONS } from "./locations.js";
import { ROUTE_HUBS } from "./route-hubs.js";
import { ROUTES } from "./routes.js";
import { SERVICE_LOCATIONS, SERVICES } from "./services.js";

export { GUIDES, HUBS, LOCATIONS, ROUTE_HUBS, ROUTES, SERVICE_LOCATIONS, SERVICES };

export function normalizePath(pathname) {
  if (!pathname) return "/";
  const path = pathname.split("?")[0].split("#")[0];
  if (path === "/") return "/";
  return path.replace(/\/+$/, "") || "/";
}

export function allSeoPages() {
  return [...HUBS, ...ROUTE_HUBS, ...LOCATIONS, ...SERVICES, ...SERVICE_LOCATIONS, ...ROUTES, ...GUIDES];
}

const PAGE_MAP = new Map(allSeoPages().map((page) => [page.path, page]));
const LOCATION_MAP = new Map(LOCATIONS.map((page) => [page.slug, page]));
const SERVICE_MAP = new Map(SERVICES.map((page) => [page.slug, page]));
const GUIDE_MAP = new Map(GUIDES.map((page) => [page.slug, page]));
const ROUTE_MAP = new Map(ROUTES.map((page) => [page.slug, page]));

const byMiles = (a, b) => (a.facts?.miles ?? 0) - (b.facts?.miles ?? 0) || a.name.localeCompare(b.name);
const ROUTES_FROM = new Map();
const ROUTES_INTO = new Map();
for (const route of ROUTES) {
  if (!ROUTES_FROM.has(route.fromSlug)) ROUTES_FROM.set(route.fromSlug, []);
  if (!ROUTES_INTO.has(route.toSlug)) ROUTES_INTO.set(route.toSlug, []);
  ROUTES_FROM.get(route.fromSlug).push(route);
  ROUTES_INTO.get(route.toSlug).push(route);
}
for (const list of [...ROUTES_FROM.values(), ...ROUTES_INTO.values()]) list.sort(byMiles);

export function getSeoPage(pathname) {
  return PAGE_MAP.get(normalizePath(pathname)) || null;
}

export function locationBySlug(slug) {
  return LOCATION_MAP.get(slug) || null;
}

export function serviceBySlug(slug) {
  return SERVICE_MAP.get(slug) || null;
}

export function guideBySlug(slug) {
  return GUIDE_MAP.get(slug) || null;
}

export function routeBySlug(slug) {
  return ROUTE_MAP.get(slug) || null;
}

export function routesFrom(slug) {
  return ROUTES_FROM.get(slug) || [];
}

export function routesInto(slug) {
  return ROUTES_INTO.get(slug) || [];
}

export function routeHubFor(slug) {
  return PAGE_MAP.get(`/routes/from/${slug}`) || null;
}

export function serviceLocationsFor({ serviceSlug, townSlug }) {
  return SERVICE_LOCATIONS.filter(
    (page) => (serviceSlug && page.serviceSlug === serviceSlug) || (townSlug && page.townSlug === townSlug)
  );
}

export function hubChildren(page) {
  if (page.listKind === "locations") return LOCATIONS;
  if (page.listKind === "services") return SERVICES;
  if (page.listKind === "guides") return GUIDES;
  if (page.listKind === "routes") return ROUTE_HUBS;
  if (page.listKind === "routes-from") return routesFrom(page.originSlug);
  return [];
}

/** A second list on a hub page: routes into the town on an origin hub. */
export function hubSecondary(page) {
  if (page.listKind === "routes-from") {
    return { title: `Routes into ${page.originName}`, items: routesInto(page.originSlug) };
  }
  if (page.listKind === "routes") {
    return { title: "Hand-written corridor guides", items: ROUTES.filter((route) => !route.generated) };
  }
  return null;
}

function addRelated(collected, seen, item) {
  if (!item || seen.has(item.path)) return;
  seen.add(item.path);
  collected.push(item);
}

export function relatedPages(page) {
  const collected = [];
  const seen = new Set([page.path]);

  for (const slug of page.nearby || page.locations || []) {
    addRelated(collected, seen, LOCATION_MAP.get(slug));
  }
  for (const path of page.relatedPaths || []) {
    addRelated(collected, seen, PAGE_MAP.get(path));
  }
  for (const slug of page.services || []) {
    addRelated(collected, seen, SERVICE_MAP.get(slug));
  }
  for (const slug of page.guides || []) {
    addRelated(collected, seen, GUIDE_MAP.get(slug));
  }
  for (const slug of page.routes || []) {
    addRelated(collected, seen, ROUTE_MAP.get(slug));
  }
  for (const path of page.hubPaths || []) {
    addRelated(collected, seen, PAGE_MAP.get(path));
  }

  if (page.kind === "location") {
    addRelated(collected, seen, routeHubFor(page.slug));
    for (const route of routesFrom(page.slug).filter((r) => !r.generated)) addRelated(collected, seen, route);
    for (const route of routesFrom(page.slug).slice(0, 3)) addRelated(collected, seen, route);
    for (const route of routesInto(page.slug).filter((r) => !r.generated)) addRelated(collected, seen, route);
  }
  if (page.kind === "route") {
    addRelated(collected, seen, LOCATION_MAP.get(page.fromSlug));
    addRelated(collected, seen, LOCATION_MAP.get(page.toSlug));
  }
  if (page.kind === "hub") {
    if (page.parent) addRelated(collected, seen, PAGE_MAP.get(page.parent.path));
    if (page.originSlug) addRelated(collected, seen, LOCATION_MAP.get(page.originSlug));
    for (const hub of HUBS) addRelated(collected, seen, hub);
    for (const item of hubChildren(page).slice(0, 6)) addRelated(collected, seen, item);
  }

  const pads = [...SERVICES, ...GUIDES, ...ROUTES.filter((r) => !r.generated), ...LOCATIONS, ...HUBS];
  for (const item of pads) {
    if (collected.length >= 8) break;
    addRelated(collected, seen, item);
  }

  return collected.slice(0, 10);
}

export function relatedLinks(page) {
  const items = relatedPages(page);
  return {
    locations: items.filter((item) => item.kind === "location"),
    services: items.filter((item) => item.kind === "service" || item.kind === "service-location"),
    guides: items.filter((item) => item.kind === "guide"),
    routes: items.filter((item) => item.kind === "route"),
    hubs: items.filter((item) => item.kind === "hub"),
    all: items,
  };
}

export function corePaths() {
  return ["/", "/privacy", "/cookies", "/terms"];
}

function entryFor(page) {
  let priority = "0.8";
  if (page.kind === "hub") priority = page.parent ? "0.7" : "0.9";
  else if (page.kind === "guide") priority = "0.7";
  else if (page.kind === "route") priority = page.generated ? "0.6" : "0.75";
  else if (page.kind === "service-location") priority = "0.7";
  return { path: page.path, changefreq: "weekly", priority, lastmod: page.dateModified || CONTENT_DATE };
}

/**
 * The sitemap is split by page family (lib/render.js serves /sitemap.xml as
 * an index of these). Each file stays far below the 50,000 URL limit.
 */
export function sitemapGroups() {
  const lastmod = CONTENT_DATE;
  return {
    pages: [
      { path: "/", changefreq: "weekly", priority: "1.0", lastmod },
      { path: "/privacy", changefreq: "yearly", priority: "0.3", lastmod },
      { path: "/cookies", changefreq: "yearly", priority: "0.3", lastmod },
      { path: "/terms", changefreq: "yearly", priority: "0.3", lastmod },
      ...HUBS.map(entryFor),
    ],
    locations: LOCATIONS.map(entryFor),
    services: [...SERVICES, ...SERVICE_LOCATIONS].map(entryFor),
    routes: [...ROUTE_HUBS, ...ROUTES].map(entryFor),
    guides: GUIDES.map(entryFor),
  };
}

export function sitemapEntries() {
  return Object.values(sitemapGroups()).flat();
}

export function locationIndexHtml() {
  return LOCATIONS.map(
    (page) => `<li><a href="${escapeHtml(page.path)}">Same-day courier in ${escapeHtml(page.name)}</a></li>`
  ).join("");
}

/** Home page: the core towns only, so the quote stays the focus; every town is one click away on /locations. */
const HOME_TOWNS = ["leicester", "nottingham", "derby", "coventry", "northampton", "birmingham", "loughborough", "milton-keynes"];

export function homeLocationsHtml() {
  return HOME_TOWNS.map((slug) => LOCATIONS.find((page) => page.path === `/locations/${slug}`))
    .filter(Boolean)
    .map((page) => `<li><a href="${escapeHtml(page.path)}">Same-day courier in ${escapeHtml(page.name)}</a></li>`)
    .join("");
}

export function serviceIndexHtml() {
  return SERVICES.map((page) => `<li><a href="${escapeHtml(page.path)}">${escapeHtml(page.name)}</a></li>`).join("");
}

export function guideIndexHtml() {
  return GUIDES.map((page) => `<li><a href="${escapeHtml(page.path)}">${escapeHtml(page.name)}</a></li>`).join("");
}

/** Home page: the hand-written corridors only; every other route is one click away on /routes. */
export function routeIndexHtml() {
  return ROUTES.filter((page) => !page.generated)
    .map((page) => `<li><a href="${escapeHtml(page.path)}">${escapeHtml(page.name)}</a></li>`)
    .join("");
}
