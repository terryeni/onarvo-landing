#!/usr/bin/env node
/**
 * npm run prices:snapshot
 *
 * Asks the HaulageBoard partner price endpoint for a small-van price on every
 * route page and writes lib/data/prices-snapshot.json. Run it at build or
 * deploy time, then commit or ship the file. Pages read the file at start-up
 * and never call the endpoint while rendering.
 *
 *   HB_API_URL   base URL, for example https://haulageboard.com (required)
 *   HB_API_KEY   partner key, sent as a Bearer token (required, never commit it)
 *   PRICE_WHEN   optional ISO date-time for the "when" field. Default: the next
 *                weekday at 10:00 UK time, so prices are ordinary daytime ones.
 *   PRICE_CONCURRENCY  optional, default 4 requests at a time.
 *
 * Request:  POST {HB_API_URL}/api/v1/price
 *           { from, to, vehicleClass: "SMALL_VAN", when }
 *           from and to are the central postcodes of the two towns
 *           (lib/data/places.js).
 * Response: { low, middle, high, distanceMiles }, pence excluding VAT.
 *
 * The customer "from" price is high x 1.25 rounded up to 50p
 * (customerFromPence in lib/prices.js), worked out when the page renders, so
 * the snapshot keeps the engine's raw figures.
 *
 * A route whose request fails is left out of the snapshot and shows no price.
 * If every request fails the existing snapshot is kept and the script exits
 * non-zero, so a broken endpoint never wipes prices that were good.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { routePairs, routeSlug } from "../lib/route-gen.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const SNAPSHOT_FILE = path.join(ROOT, "lib", "data", "prices-snapshot.json");
export const VEHICLE_CLASS = "SMALL_VAN";

/** Next weekday at 10:00 Europe/London, as an ISO string. */
export function defaultWhen(now = new Date()) {
  const d = new Date(now);
  d.setUTCDate(d.getUTCDate() + 1);
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6) d.setUTCDate(d.getUTCDate() + 1);
  const day = d.toISOString().slice(0, 10);
  // 10:00 in London is 10:00Z in winter and 09:00Z in summer.
  const probe = new Date(`${day}T12:00:00Z`);
  const londonHour = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", hour12: false }).format(probe)
  );
  const offset = londonHour - 12;
  return new Date(`${day}T${String(10 - offset).padStart(2, "0")}:00:00Z`).toISOString();
}

function validPrice(body) {
  if (!body || typeof body !== "object") return null;
  const { low, middle, high, distanceMiles } = body;
  if (![low, middle, high].every((n) => Number.isFinite(n) && n > 0)) return null;
  if (!(low <= middle && middle <= high)) return null;
  return { low, middle, high, distanceMiles: Number.isFinite(distanceMiles) ? distanceMiles : null };
}

export async function fetchPrice({ apiUrl, apiKey, from, to, when, fetchImpl = fetch }) {
  const res = await fetchImpl(`${apiUrl.replace(/\/+$/, "")}/api/v1/price`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ from, to, vehicleClass: VEHICLE_CLASS, when }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const price = validPrice(await res.json());
  if (!price) throw new Error("unexpected response shape");
  return price;
}

/** Builds the snapshot object. Returns { snapshot, failures }. */
export async function buildSnapshot({ apiUrl, apiKey, when = defaultWhen(), concurrency = 4, fetchImpl = fetch, pairs = routePairs(), now = new Date() }) {
  const routes = {};
  const failures = [];
  let next = 0;
  async function worker() {
    while (next < pairs.length) {
      const [from, to] = pairs[next++];
      const slug = routeSlug(from, to);
      try {
        routes[slug] = await fetchPrice({ apiUrl, apiKey, from: from.postcode, to: to.postcode, when, fetchImpl });
      } catch (err) {
        failures.push({ slug, error: err.message });
      }
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, concurrency) }, worker));
  const sorted = Object.fromEntries(Object.keys(routes).sort().map((k) => [k, routes[k]]));
  return {
    snapshot: {
      generatedAt: now.toISOString(),
      source: "HaulageBoard partner price endpoint (POST /api/v1/price), small van, pence excluding VAT",
      vehicleClass: VEHICLE_CLASS,
      when,
      routes: sorted,
    },
    failures,
  };
}

async function main() {
  const apiUrl = process.env.HB_API_URL;
  const apiKey = process.env.HB_API_KEY;
  if (!apiUrl || !apiKey) {
    console.error("Set HB_API_URL and HB_API_KEY. The snapshot was not changed.");
    process.exit(2);
  }
  const when = process.env.PRICE_WHEN || defaultWhen();
  const concurrency = Number(process.env.PRICE_CONCURRENCY || 4);
  const { snapshot, failures } = await buildSnapshot({ apiUrl, apiKey, when, concurrency });
  const ok = Object.keys(snapshot.routes).length;
  if (!ok) {
    console.error(`No prices came back (${failures.length} failures, first: ${failures[0]?.error}). The snapshot was not changed.`);
    process.exit(1);
  }
  fs.writeFileSync(SNAPSHOT_FILE, `${JSON.stringify(snapshot, null, 2)}\n`);
  console.log(`Wrote ${ok} route prices to ${path.relative(ROOT, SNAPSHOT_FILE)} (${failures.length} failed).`);
  for (const f of failures.slice(0, 10)) console.log(`  failed ${f.slug}: ${f.error}`);
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
