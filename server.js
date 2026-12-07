import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadConfig } from "./config.js";
import { tokensFor } from "./lib/seo.js";
import { replaceTokens } from "./lib/html.js";
import { getSeoPage, normalizePath } from "./lib/pages.js";
import { HTML_CACHE_CONTROL, childSitemapXml, llmsTxt, renderSeoPage, sitemapXml } from "./lib/render.js";
import { validateQuote, newQuoteId, quoteThanksHtml, quoteFormErrorHtml } from "./lib/quote.js";
import { sendQuoteEmails } from "./lib/mail.js";
import { clientIp, createRateLimiter } from "./lib/rate-limit.js";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, "public");
const MAX_BODY = 16 * 1024;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".pdf": "application/pdf",
  ".ico": "image/x-icon",
  ".webp": "image/webp",
};

const PAGES = new Map([
  ["/", { file: "index.html", path: "/" }],
  ["/index.html", { file: "index.html", path: "/" }],
  ["/privacy", { file: "privacy/index.html", path: "/privacy" }],
  ["/privacy/", { file: "privacy/index.html", path: "/privacy" }],
  ["/privacy/index.html", { file: "privacy/index.html", path: "/privacy" }],
  ["/cookies", { file: "cookies/index.html", path: "/cookies" }],
  ["/cookies/", { file: "cookies/index.html", path: "/cookies" }],
  ["/cookies/index.html", { file: "cookies/index.html", path: "/cookies" }],
  ["/terms", { file: "terms/index.html", path: "/terms" }],
  ["/terms/", { file: "terms/index.html", path: "/terms" }],
  ["/terms/index.html", { file: "terms/index.html", path: "/terms" }],
]);

const REDIRECTS = new Map([
  ["/group", "/"],
  ["/group/", "/"],
  ["/group/index.html", "/"],
  ["/supply-chain-payment-plan", "/"],
  ["/supply-chain-payment-plan.html", "/"],
  ["/supply-chain-payment-plan.pdf", "/"],
  ["/leicester/same-day", "/locations/leicester"],
  ["/leicester/same-day/", "/locations/leicester"],
]);

const TEMPLATE_FILES = new Set([".html", ".txt", ".xml"]);

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://www.googleadservices.com https://www.google.com https://www.google.co.uk https://googleads.g.doubleclick.net",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://www.googletagmanager.com https://www.google-analytics.com https://www.googleadservices.com https://www.google.com https://www.google.co.uk https://googleads.g.doubleclick.net https://ad.doubleclick.net",
  "connect-src 'self' https://www.googletagmanager.com https://www.google-analytics.com https://www.googleadservices.com https://analytics.google.com https://region1.google-analytics.com https://stats.g.doubleclick.net https://www.google.com https://www.google.co.uk https://googleads.g.doubleclick.net https://ad.doubleclick.net",
  "frame-src https://www.googletagmanager.com https://www.google.com https://www.google.co.uk https://googleads.g.doubleclick.net",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

function securityHeaders(extra = {}) {
  return {
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "DENY",
    "Content-Security-Policy": CONTENT_SECURITY_POLICY,
    "Permissions-Policy": "geolocation=(), camera=(), microphone=()",
    ...extra,
  };
}

function send(res, status, body, headers = {}) {
  const payload = typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  res.writeHead(status, {
    ...securityHeaders(headers),
    "Content-Length": Buffer.byteLength(payload),
  });
  res.end(payload);
}

function json(res, status, body, extra = {}) {
  send(res, status, body, { "Content-Type": "application/json; charset=utf-8", ...extra });
}

export function prefersJson(req) {
  const accept = String(req.headers.accept || "").toLowerCase();
  const type = String(req.headers["content-type"] || "").toLowerCase();
  if (accept.includes("application/json")) return true;
  if (type.includes("application/json")) return true;
  if (type.includes("application/x-www-form-urlencoded")) return false;
  if (accept.includes("text/html")) return false;
  return true;
}

export function parseQuoteBody(raw, contentType) {
  const type = String(contentType || "").toLowerCase();
  const text = String(raw || "").trim();
  if (!text) return {};
  if (type.includes("application/x-www-form-urlencoded")) {
    return Object.fromEntries(new URLSearchParams(text));
  }
  if (type.includes("application/json") || text.startsWith("{") || text.startsWith("[")) {
    return JSON.parse(text);
  }
  if (text.includes("=")) {
    return Object.fromEntries(new URLSearchParams(text));
  }
  return JSON.parse(text);
}

function replyQuote(req, res, status, payload, extra = {}) {
  if (prefersJson(req)) {
    json(res, status, payload, extra);
    return;
  }
  const html =
    payload.ok
      ? quoteThanksHtml()
      : quoteFormErrorHtml(payload.error || "Please check the form and try again.");
  send(res, payload.ok ? 200 : status, html, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    ...extra,
  });
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) {
      const err = new Error("Payload too large");
      err.status = 413;
      throw err;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function safeJoin(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0].split("#")[0]);
  const rel = decoded.replace(/^\/+/, "");
  const abs = path.normalize(path.join(PUBLIC, rel));
  if (!abs.startsWith(PUBLIC)) return null;
  return abs;
}

export function createApp({ config = loadConfig(), sendEmail, limiter = createRateLimiter(), fetchImpl } = {}) {
  async function handleQuote(req, res) {
    if (req.method === "GET") {
      json(res, 405, { ok: false, error: "Use POST to send a quote request." });
      return;
    }
    if (req.method !== "POST") {
      json(res, 405, { ok: false, error: "Method not allowed." });
      return;
    }

    const ip = clientIp(req);

    let raw;
    try {
      raw = await readBody(req);
    } catch (err) {
      json(res, err.status || 400, { ok: false, error: err.message || "Could not read the request." });
      return;
    }

    let body;
    try {
      body = parseQuoteBody(raw, req.headers["content-type"]);
    } catch {
      replyQuote(req, res, 400, { ok: false, error: "Send the quote as JSON or a form post." });
      return;
    }

    const result = validateQuote(body);
    if (result.honeypot) {
      replyQuote(req, res, 200, { ok: true, spam: true });
      return;
    }
    if (!result.ok) {
      replyQuote(req, res, 400, { ok: false, error: "Please check the highlighted fields.", errors: result.errors });
      return;
    }

    const limit = limiter.check(ip);
    if (!limit.ok) {
      replyQuote(
        req,
        res,
        429,
        { ok: false, error: "Too many quote requests. Your details are still here. Wait a few minutes and try sending again." },
        { "Retry-After": String(limit.retryAfterSec) }
      );
      return;
    }

    const id = newQuoteId();
    const mail = sendEmail
      ? await sendEmail({ config, data: result.data, id, fetchImpl })
      : await sendQuoteEmails({ config, data: result.data, id, fetchImpl });

    if (!mail.ok) {
      replyQuote(req, res, 502, {
        ok: false,
        error: "We could not send that just now. Your details are still here. Try sending again.",
      });
      return;
    }

    replyQuote(req, res, 200, { ok: true, warning: mail.warning || undefined });
  }

  async function serveFile(req, res, urlPath) {
    const page = PAGES.get(urlPath);
    let filePath;
    let pagePath = null;
    if (page) {
      filePath = path.join(PUBLIC, page.file);
      pagePath = page.path;
    } else {
      filePath = safeJoin(urlPath);
      if (!filePath) {
        send(res, 400, "Bad request", { "Content-Type": "text/plain; charset=utf-8" });
        return;
      }
      try {
        const st = await fs.stat(filePath);
        if (st.isDirectory()) filePath = path.join(filePath, "index.html");
      } catch {
        const withIndex = path.join(filePath, "index.html");
        try {
          await fs.stat(withIndex);
          filePath = withIndex;
        } catch {
          const notFound = await fs.readFile(path.join(PUBLIC, "404.html"), "utf8").catch(() => "Not found");
          send(res, 404, replaceTokens(notFound, tokensFor("/", config)), { "Content-Type": "text/html; charset=utf-8" });
          return;
        }
      }
    }

    const ext = path.extname(filePath).toLowerCase();
    const type = TYPES[ext] || "application/octet-stream";
    try {
      if (TEMPLATE_FILES.has(ext) || pagePath) {
        const raw = await fs.readFile(filePath, "utf8");
        const html = replaceTokens(raw, tokensFor(pagePath || "/", config));
        send(res, 200, html, {
          "Content-Type": type,
          "Cache-Control": ext === ".html" ? HTML_CACHE_CONTROL : "public, max-age=300",
        });
        return;
      }
      const buf = await fs.readFile(filePath);
      send(res, 200, buf, { "Content-Type": type, "Cache-Control": "public, max-age=86400" });
    } catch {
      const notFound = await fs.readFile(path.join(PUBLIC, "404.html"), "utf8").catch(() => "Not found");
      send(res, 404, replaceTokens(notFound, tokensFor("/", config)), { "Content-Type": "text/html; charset=utf-8" });
    }
  }

  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
      const urlPath = url.pathname;

      if (urlPath === "/api/quote") {
        await handleQuote(req, res);
        return;
      }
      if (urlPath === "/health") {
        json(res, 200, { ok: true });
        return;
      }
      const redirectTo = REDIRECTS.get(urlPath);
      if (redirectTo) {
        send(res, 301, "", { Location: redirectTo, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" });
        return;
      }
      if (urlPath === "/sitemap.xml") {
        send(res, 200, sitemapXml(config), { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300" });
        return;
      }
      const childSitemap = urlPath.match(/^\/sitemaps\/([a-z]+)\.xml$/);
      if (childSitemap) {
        const xml = childSitemapXml(childSitemap[1], config);
        if (xml) {
          send(res, 200, xml, { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300" });
          return;
        }
      }
      if (urlPath === "/llms.txt") {
        send(res, 200, llmsTxt(config), { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300" });
        return;
      }
      const seoPage = getSeoPage(normalizePath(urlPath));
      if (seoPage) {
        send(res, 200, renderSeoPage(seoPage, config), {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": HTML_CACHE_CONTROL,
        });
        return;
      }
      if (req.method !== "GET" && req.method !== "HEAD") {
        send(res, 405, "Method not allowed", { "Content-Type": "text/plain; charset=utf-8" });
        return;
      }
      await serveFile(req, res, urlPath);
    } catch (err) {
      console.error(err);
      json(res, 500, { ok: false, error: "Something went wrong." });
    }
  });
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  const port = Number(process.env.PORT || 8080);
  const host = "0.0.0.0";
  createApp().listen(port, host, () => {
    console.log(`Same-day courier site listening on ${host}:${port}`);
  });
}
