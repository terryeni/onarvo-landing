/**
 * "From" prices on route pages.
 *
 * Prices are never fetched while a page renders. `npm run prices:snapshot`
 * (scripts/prices-snapshot.js) asks the HaulageBoard partner price endpoint
 * for every route at build or deploy time and writes
 * lib/data/prices-snapshot.json. Pages read that file once at start-up.
 *
 * A route with no entry in the snapshot shows no price at all. We never
 * estimate, interpolate or carry a price over from a nearby route.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SNAPSHOT_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), "data", "prices-snapshot.json");

/** Customer "from" price: the engine's high figure x 1.25, rounded up to 50p. Pence, excluding VAT. */
export function customerFromPence(highPence) {
  const n = Number(highPence);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.ceil((n * 1.25) / 50) * 50;
}

export function formatPounds(pence) {
  const pounds = pence / 100;
  return Number.isInteger(pounds) ? `£${pounds}` : `£${pounds.toFixed(2)}`;
}

export function loadSnapshot(file = SNAPSHOT_FILE) {
  try {
    const data = JSON.parse(fs.readFileSync(file, "utf8"));
    return { generatedAt: data.generatedAt || null, vehicleClass: data.vehicleClass || "SMALL_VAN", routes: data.routes || {} };
  } catch {
    return { generatedAt: null, vehicleClass: "SMALL_VAN", routes: {} };
  }
}

const SNAPSHOT = loadSnapshot();

/**
 * { fromPence, label, asOf } for a route slug, or null when the snapshot has
 * no usable entry. `asOf` is the snapshot date (YYYY-MM-DD).
 */
export function routePrice(slug, snapshot = SNAPSHOT) {
  const entry = snapshot.routes[slug];
  if (!entry || !snapshot.generatedAt) return null;
  const fromPence = customerFromPence(entry.high);
  if (!fromPence) return null;
  return {
    fromPence,
    label: formatPounds(fromPence),
    asOf: String(snapshot.generatedAt).slice(0, 10),
  };
}
