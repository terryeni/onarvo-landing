import { CONTENT_DATE } from "./copy.js";
import { escapeHtml } from "./html.js";
import { GUIDES } from "./guides.js";
import { HUBS } from "./hubs.js";
import { LOCATIONS } from "./locations.js";
import { ROUTES } from "./routes.js";
import { SERVICES } from "./services.js";

export { GUIDES, HUBS, LOCATIONS, ROUTES, SERVICES };

export function normalizePath(pathname) {
  if (!pathname) return "/";
  const path = pathname.split("?")[0].split("#")[0];
  if (path === "/") return "/";
  return path.replace(/\/+$/, "") || "/";
}

export function allSeoPages() {
  return [...HUBS, ...LOCATIONS, ...SERVICES, ...ROUTES, ...GUIDES];
}

const PAGE_MAP = new Map(allSeoPages().map((page) => [page.path, page]));
const LOCATION_MAP = new Map(LOCATIONS.map((page) => [page.slug, page]));
const SERVICE_MAP = new Map(SERVICES.map((page) => [page.slug, page]));
const GUIDE_MAP = new Map(GUIDES.map((page) => [page.slug, page]));
const ROUTE_MAP = new Map(ROUTES.map((page) => [page.slug, page]));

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

export function hubChildren(page) {
  if (page.listKind === "locations") return LOCATIONS;
  if (page.listKind === "services") return SERVICES;
  if (page.listKind === "guides") return GUIDES;
  if (page.listKind === "routes") return ROUTES;
  return [];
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
  for (const slug of page.services || []) {
    addRelated(collected, seen, SERVICE_MAP.get(slug));
  }
  for (const slug of page.guides || []) {
    addRelated(collected, seen, GUIDE_MAP.get(slug));
  }
  for (const slug of page.routes || []) {
    addRelated(collected, seen, ROUTE_MAP.get(slug));
  }

  if (page.kind === "location") {
    for (const route of ROUTES) {
      if (route.fromSlug === page.slug || route.toSlug === page.slug) {
        addRelated(collected, seen, route);
      }
    }
  }
  if (page.kind === "route") {
    addRelated(collected, seen, LOCATION_MAP.get(page.fromSlug));
    addRelated(collected, seen, LOCATION_MAP.get(page.toSlug));
  }
  if (page.kind === "hub") {
    for (const hub of HUBS) addRelated(collected, seen, hub);
    for (const item of hubChildren(page).slice(0, 6)) addRelated(collected, seen, item);
  }

  const pads = [...SERVICES, ...GUIDES, ...ROUTES, ...LOCATIONS, ...HUBS];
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
    services: items.filter((item) => item.kind === "service"),
    guides: items.filter((item) => item.kind === "guide"),
    routes: items.filter((item) => item.kind === "route"),
    hubs: items.filter((item) => item.kind === "hub"),
    all: items,
  };
}

export function corePaths() {
  return ["/", "/privacy", "/cookies", "/terms"];
}

export function sitemapEntries() {
  const lastmod = CONTENT_DATE;
  const core = [
    { path: "/", changefreq: "weekly", priority: "1.0", lastmod },
    { path: "/privacy", changefreq: "yearly", priority: "0.3", lastmod },
    { path: "/cookies", changefreq: "yearly", priority: "0.3", lastmod },
    { path: "/terms", changefreq: "yearly", priority: "0.3", lastmod },
  ];
  const generated = allSeoPages().map((page) => {
    let priority = "0.8";
    if (page.kind === "hub") priority = "0.9";
    else if (page.kind === "guide") priority = "0.7";
    else if (page.kind === "route") priority = "0.75";
    return {
      path: page.path,
      changefreq: "weekly",
      priority,
      lastmod: page.dateModified || lastmod,
    };
  });
  return [...core, ...generated];
}

export function locationIndexHtml() {
  return LOCATIONS.map(
    (page) => `<li><a href="${escapeHtml(page.path)}">Same-day courier in ${escapeHtml(page.name)}</a></li>`
  ).join("");
}

export function serviceIndexHtml() {
  return SERVICES.map((page) => `<li><a href="${escapeHtml(page.path)}">${escapeHtml(page.name)}</a></li>`).join("");
}

export function guideIndexHtml() {
  return GUIDES.map((page) => `<li><a href="${escapeHtml(page.path)}">${escapeHtml(page.name)}</a></li>`).join("");
}

export function routeIndexHtml() {
  return ROUTES.map((page) => `<li><a href="${escapeHtml(page.path)}">${escapeHtml(page.name)}</a></li>`).join("");
}
