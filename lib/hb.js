/**
 * Adapter for the supply partner's API (the load exchange the courier uses to
 * cover paid jobs). Every call to the partner goes through this file, so when
 * the real contract lands only this file changes.
 *
 * Customer-facing text must never name the partner or the carrier firm. This
 * file only talks to the partner; nothing here is shown to a customer.
 *
 * Contract as briefed on 7 Dec 2026 (some endpoints still being built):
 *   POST  {HB_API_URL}/api/v1/price          {from,to,vehicleClass,when} -> {low,middle,high,distanceMiles} pence excl VAT
 *   POST  {HB_API_URL}/api/v1/loads          the load (documented PostLoad shape) -> {load:{id,ref,externalRef}}
 *   PATCH {HB_API_URL}/api/v1/loads/{id}     {bookNowPence}        (price change; assumed path)
 *   POST  {HB_API_URL}/api/v1/loads/{id}/cancel {reason}           (withdraw; assumed path)
 * Callbacks are signed like Stripe's: header hb-signature "t=<unix>,v1=<hex hmac sha256 of `${t}.${body}`>",
 * body {event, sentAt, data:{loadId, ref, externalRef, status, ...}}.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export const PATHS = {
  price: "/api/v1/price",
  loads: "/api/v1/loads",
  load: (id) => `/api/v1/loads/${encodeURIComponent(id)}`,
  cancel: (id) => `/api/v1/loads/${encodeURIComponent(id)}/cancel`,
};

export const VEHICLE_CLASS = {
  small_van: "SMALL_VAN",
  swb: "SWB_VAN",
  lwb: "LWB_VAN",
  luton: "LUTON",
};

const WEIGHT_BAND = {
  up_to_10: "UNDER_50KG",
  "10_25": "UNDER_50KG",
  "25_50": "UNDER_50KG",
  "50_100": "KG_50_250",
  over_100: "KG_250_1000",
};

const LOAD_TYPE = {
  documents: "PARCELS",
  small_parcel: "PARCELS",
  large_parcel: "PARCELS",
  pallet: "PALLETS",
  house_item: "PART_LOAD",
  other: "PART_LOAD",
};

/** Callback signatures older than this are refused, so a captured call cannot be replayed. */
export const TOLERANCE_S = 300;

export class HbError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export function createHbClient({ apiUrl, apiKey, fetchImpl = fetch, timeoutMs = 8000 }) {
  apiUrl = String(apiUrl || "").replace(/\/+$/, "");
  async function call(method, path, body, { idempotencyKey } = {}) {
    if (!apiUrl || !apiKey) throw new HbError("Partner API is not configured.", 0);
    const headers = { Authorization: `Bearer ${apiKey}`, Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
    let res;
    try {
      res = await fetchImpl(`${apiUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      throw new HbError(`Partner API unreachable: ${err.message}`, 0);
    }
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new HbError(json?.error || `Partner API HTTP ${res.status}`, res.status);
    return json;
  }

  return {
    /**
     * The fair band for a run, in pence excl VAT. Shared by the live instant
     * price (lib/booking.js) and the route page snapshot (scripts/prices-snapshot.js).
     */
    async price({ from, to, vehicle, when }) {
      const json = await call("POST", PATHS.price, { from, to, vehicleClass: VEHICLE_CLASS[vehicle] || vehicle, when });
      const band = json.price || json;
      const out = {
        low: Math.round(Number(band.low)),
        middle: Math.round(Number(band.middle)),
        high: Math.round(Number(band.high)),
        distanceMiles: Number.isFinite(Number(band.distanceMiles)) && band.distanceMiles !== null ? Number(band.distanceMiles) : null,
      };
      if (![out.low, out.middle, out.high].every((n) => Number.isFinite(n) && n > 0) || !(out.low <= out.middle && out.middle <= out.high)) {
        throw new HbError("Partner price came back without a usable band.", 502);
      }
      return out;
    },

    /** Post a paid job as a book now load. Asking twice posts once (Idempotency-Key). */
    async postLoad(booking) {
      const json = await call("POST", PATHS.loads, loadBody(booking), { idempotencyKey: `sdc-booking/${booking.ref}` });
      const load = json.load || json;
      if (!load?.id) throw new HbError("Partner did not return a load id.", 502);
      return { loadId: String(load.id), loadRef: load.ref ? String(load.ref) : null };
    },

    async setBookNowPrice(loadId, pence) {
      await call("PATCH", PATHS.load(loadId), { bookNowPence: pence });
    },

    async withdrawLoad(loadId, reason = "Not covered in time") {
      await call("POST", PATHS.cancel(loadId), { reason });
    },

    /** A file the partner holds (the signed POD), fetched with our key so the customer link stays on our domain. */
    async fetchFile(url) {
      if (!apiKey) throw new HbError("Partner API is not configured.", 0);
      const res = await fetchImpl(url, { headers: { Authorization: `Bearer ${apiKey}` }, signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) throw new HbError(`File HTTP ${res.status}`, res.status);
      const type = res.headers.get("content-type") || "application/octet-stream";
      return { type, body: Buffer.from(await res.arrayBuffer()) };
    },
  };
}

/** The load we post, in the partner's documented PostLoad shape plus the job's paperwork. */
export function loadBody(booking) {
  const d = booking.details;
  const sameDay = booking.plan.sameDay;
  return {
    type: LOAD_TYPE[booking.job.itemType] || "PART_LOAD",
    vehicleClass: VEHICLE_CLASS[booking.job.vehicle],
    weightBand: WEIGHT_BAND[booking.job.weightBand] || "UNDER_50KG",
    fromPostcode: booking.job.collectionPostcode,
    toPostcode: booking.job.deliveryPostcode,
    collectDate: booking.plan.collectDate,
    collectWithinMins: booking.job.whenNeeded === "asap" ? 60 : null,
    collectByTime: booking.plan.collectBy || null,
    deliverDate: booking.job.whenNeeded === "today_by" ? booking.plan.collectDate : null,
    deliverByTime: booking.plan.deliverBy || null,
    pricingMode: "BOOK_NOW",
    bookNowPence: booking.cover.currentPence,
    externalRef: booking.ref,
    source: "same-day-courier",
    collectionRef: d.collectionRef || null,
    deliveryRef: d.deliveryRef || null,
    notes: [d.goods, sameDay ? "Same day job." : null].filter(Boolean).join(" ").slice(0, 1000),
    // Full addresses and contacts. Meant for the booked carrier only; see the
    // open question in STATUS.md about where the partner shows these.
    paperwork: {
      collection: { address: d.collectionAddress, postcode: booking.job.collectionPostcode, contactName: d.collectionContactName, contactPhone: d.collectionContactPhone },
      delivery: { address: d.deliveryAddress, postcode: booking.job.deliveryPostcode, contactName: d.deliveryContactName, contactPhone: d.deliveryContactPhone },
      goods: d.goods,
    },
  };
}

export function signHbPayload(secret, timestamp, body) {
  return createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
}

export function verifyHbSignature(secret, header, body, nowSeconds = Math.floor(Date.now() / 1000)) {
  if (!secret || !header) return false;
  const parts = Object.fromEntries(
    String(header)
      .split(",")
      .map((p) => p.trim().split("="))
      .filter((p) => p.length === 2)
  );
  const timestamp = Number(parts.t);
  if (!Number.isFinite(timestamp) || Math.abs(nowSeconds - timestamp) > TOLERANCE_S) return false;
  const want = Buffer.from(signHbPayload(secret, timestamp, body), "hex");
  const got = Buffer.from(parts.v1 || "", "hex");
  return want.length === got.length && timingSafeEqual(want, got);
}

/**
 * One callback, read into what the courier cares about.
 * kind: booked | collected | delivered | cancelled | tracking | pod | other
 */
export function readCallback(payload) {
  const event = String(payload?.event || "");
  const data = payload?.data || {};
  const kinds = {
    "load.booked": "booked",
    "load.collected": "collected",
    "load.delivered": "delivered",
    "load.confirmed": "delivered",
    "load.cancelled": "cancelled",
    "load.tracking": "tracking",
  };
  let kind = kinds[event] || "other";
  if (event === "document.added" && String(data.kind || "").toUpperCase() === "POD") kind = "pod";
  return {
    kind,
    event,
    loadId: data.loadId ? String(data.loadId) : null,
    externalRef: data.externalRef ? String(data.externalRef) : null,
    trackingUrl: data.trackingUrl || data.tracking_url || null,
    podUrl: data.podUrl || (kind === "pod" ? data.url : null) || null,
  };
}
