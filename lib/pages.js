import { escapeHtml } from "./html.js";
import { LOCATIONS } from "./locations.js";
import { SERVICES } from "./services.js";
import { GUIDES } from "./guides.js";

export { LOCATIONS, SERVICES, GUIDES };

export function normalizePath(pathname) {
  if (!pathname) return "/";
  const path = pathname.split("?")[0].split("#")[0];
  if (path === "/") return "/";
  return path.replace(/\/+$/, "") || "/";
}

export function allSeoPages() {
  return [...LOCATIONS, ...SERVICES, ...GUIDES];
}

const PAGE_MAP = new Map(allSeoPages().map((page) => [page.path, page]));
const LOCATION_MAP = new Map(LOCATIONS.map((page) => [page.slug, page]));
const SERVICE_MAP = new Map(SERVICES.map((page) => [page.slug, page]));
const GUIDE_MAP = new Map(GUIDES.map((page) => [page.slug, page]));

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

export function relatedLinks(page) {
  const locations = (page.locations || page.nearby || [])
    .map((slug) => LOCATION_MAP.get(slug))
    .filter(Boolean)
    .filter((item) => item.path !== page.path);
  const services = (page.services || [])
    .map((slug) => SERVICE_MAP.get(slug))
    .filter(Boolean)
    .filter((item) => item.path !== page.path);
  const guides = (page.guides || [])
    .map((slug) => GUIDE_MAP.get(slug))
    .filter(Boolean)
    .filter((item) => item.path !== page.path);
  return { locations, services, guides };
}

export function corePaths() {
  return ["/", "/privacy", "/terms", "/group"];
}

export function sitemapEntries() {
  const lastmod = "2026-12-02";
  const core = [
    { path: "/", changefreq: "weekly", priority: "1.0", lastmod },
    { path: "/privacy", changefreq: "yearly", priority: "0.3", lastmod },
    { path: "/terms", changefreq: "yearly", priority: "0.3", lastmod },
    { path: "/group", changefreq: "monthly", priority: "0.2", lastmod },
  ];
  const generated = allSeoPages().map((page) => ({
    path: page.path,
    changefreq: "weekly",
    priority: page.kind === "guide" ? "0.7" : "0.8",
    lastmod,
  }));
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
