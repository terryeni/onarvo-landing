/**
 * Signed values the browser carries for us.
 *
 * The price token holds the price a customer was shown, so "Book at this
 * price" charges exactly that, and nobody can edit the figure on the way
 * back. The view token lets a customer open their own booking page and POD
 * from an email without an account.
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const PROCESS_SECRET = randomBytes(32).toString("hex");

export function linkSecret(config) {
  const b = config.booking || {};
  if (b.linkSecret) return b.linkSecret;
  if (b.stripeSecretKey) return createHash("sha256").update(`sdc-link:${b.stripeSecretKey}`).digest("hex");
  return PROCESS_SECRET;
}

function mac(secret, value) {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

function same(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

export function signToken(payload, secret) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${mac(secret, `price:${body}`)}`;
}

/** The payload, or null when the token is forged, damaged or out of date. */
export function verifyToken(token, secret, now = new Date()) {
  const [body, sig] = String(token || "").split(".");
  if (!body || !sig || !same(sig, mac(secret, `price:${body}`))) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!payload.exp || payload.exp < now.getTime()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function viewToken(ref, secret) {
  return mac(secret, `view:${ref}`).slice(0, 32);
}

export function checkViewToken(ref, token, secret) {
  return Boolean(token) && same(viewToken(ref, secret), token);
}
