/**
 * Adapter for the supply partner's API (the load exchange the courier uses to
 * cover paid jobs). Every call to the partner goes through this file: the
 * live instant price and cover (lib/booking.js) and the route page price
 * snapshot (scripts/prices-snapshot.js).
 *
 * Customer-facing text must never name the partner or the carrier firm. This
 * file only talks to the partner; nothing here is shown to a customer as is.
 *
 * Contract (live 7 Dec 2026, partner commit eeb3691). Bearer key, money in whole pence:
 *   GET    /api/v1/price?from&to&vehicleClass&when        -> {price:{lowPence,middlePence,highPence,miles,estimated,...}}
 *   POST   /api/v1/loads                                   -> {load:{id,ref,externalRef,bookNowPence,trackingUrl,...}}
 *   POST   /api/v1/loads/{id}/price {bookNowPence,ceilingPence}  200 {load,previousPence} | {unchanged:true};
 *          409 code booked|quoted|not_open; 422 code above_ceiling
 *   DELETE /api/v1/loads/{id}?reason=                      200 {load:{status:"CANCELLED"}, already?}; 409 code booked
 *   GET    /api/v1/loads/{id}/tracking                     -> {tracking:{url,unbranded,status,steps,eta,etaAt,live}}
 *   GET    /api/v1/loads/{id}/pod (podDocumentUrl)         the signed POD, fetched with our key
 * Callbacks: header hb-signature "t=<unix>,v1=<hex hmac sha256 of `${t}.${raw body}`>" (300 s window),
 * hb-event, hb-event-id; body {id, event, sentAt, data:{loadId, ref, externalRef, status, ...}}.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export const PATHS = {
  price: "/api/v1/price",
  loads: "/api/v1/loads",
  load: (id) => `/api/v1/loads/${encodeURIComponent(id)}`,
  price_change: (id) => `/api/v1/loads/${encodeURIComponent(id)}/price`,
  tracking: (id) => `/api/v1/loads/${encodeURIComponent(id)}/tracking`,
};

/** The partner's vehicleClass enum, for the vans the site offers. */
export const VEHICLE_CLASS = {
  small_van: "SMALL_VAN",
  swb: "SWB_VAN",
  lwb: "LWB_VAN",
  luton: "LUTON",
};

/** Collect now windows the partner accepts, in minutes. */
export const COLLECT_NOW_MINUTES = [30, 60, 90, 120, 180];

/**
 * The collect now window to post a same day job with. A collect now load
 * expires when its window passes, so the window must outlast our own refund
 * cut off: the smallest window longer than the cut off (90 minutes gives 120).
 */
export function collectWindowFor(cutoffMinutes) {
  return COLLECT_NOW_MINUTES.find((m) => m > cutoffMinutes) ?? COLLECT_NOW_MINUTES[COLLECT_NOW_MINUTES.length - 1];
}

/** Upper bound of each weight band, for the paperwork's gross weight. */
const WEIGHT_KG = { up_to_10: 10, "10_25": 25, "25_50": 50, "50_100": 100 };

const PARTNER_WEIGHT_BAND = {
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

const ITEM_WORDS = {
  documents: "Documents",
  small_parcel: "Small parcel",
  large_parcel: "Large parcel",
  pallet: "Pallet",
  house_item: "House item",
  other: "Goods",
};

/** Callback signatures older than this are refused, so a captured call cannot be replayed. */
export const TOLERANCE_S = 300;

export class HbError extends Error {
  constructor(message, status, { code = null, body = null, retryAfter = null } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.body = body;
    this.retryAfter = retryAfter;
  }
}

export function createHbClient({ apiUrl, apiKey, fetchImpl = fetch, timeoutMs = 8000 }) {
  const base = String(apiUrl || "").replace(/\/+$/, "");

  async function call(method, path, body, { idempotencyKey } = {}) {
    if (!base || !apiKey) throw new HbError("Partner API is not configured.", 0);
    const headers = { Authorization: `Bearer ${apiKey}`, Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;
    let res;
    try {
      res = await fetchImpl(`${base}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      throw new HbError(`Partner API unreachable: ${err.message}`, 0);
    }
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const retry = res.headers?.get?.("retry-after");
      throw new HbError(json?.error || `HTTP ${res.status}`, res.status, {
        code: json?.code || null,
        body: json,
        retryAfter: retry ? Number(retry) : null,
      });
    }
    return json;
  }

  return {
    /**
     * The fair band for a run, in pence excl VAT, as {low, middle, high,
     * distanceMiles, estimated}. `vehicle` is ours (small_van) or the
     * partner's class (SMALL_VAN). `when` is "now" or a date.
     */
    async price({ from, to, vehicle, when }) {
      const q = new URLSearchParams({ from, to, vehicleClass: VEHICLE_CLASS[vehicle] || vehicle });
      if (when) q.set("when", when);
      const json = await call("GET", `${PATHS.price}?${q}`);
      const p = json?.price || {};
      const out = {
        low: Math.round(Number(p.lowPence)),
        middle: Math.round(Number(p.middlePence)),
        high: Math.round(Number(p.highPence)),
        distanceMiles: Number.isFinite(Number(p.miles)) && p.miles !== null ? Number(p.miles) : null,
      };
      if (p.estimated) out.estimated = true;
      if (![out.low, out.middle, out.high].every((n) => Number.isFinite(n) && n > 0) || !(out.low <= out.middle && out.middle <= out.high)) {
        throw new HbError("unexpected response shape", 502);
      }
      return out;
    },

    /** Post a paid job as a book now load. Asking twice posts once (Idempotency-Key). */
    async postLoad(booking, { collectWithinMins }) {
      const json = await call("POST", PATHS.loads, loadBody(booking, { collectWithinMins }), { idempotencyKey: `sdc-booking/${booking.ref}` });
      const load = json.load || {};
      if (!load.id) throw new HbError("Partner did not return a load id.", 502);
      return {
        loadId: String(load.id),
        loadRef: load.ref ? String(load.ref) : null,
        bookNowPence: load.bookNowPence ?? null,
        trackingUrl: load.trackingUrl || null,
      };
    },

    /**
     * Change the book now price, refused by the partner above ceilingPence.
     * Throws HbError with code booked | quoted | not_open | above_ceiling.
     */
    async setBookNowPrice(loadId, pence, ceilingPence) {
      const json = await call("POST", PATHS.price_change(loadId), { bookNowPence: pence, ceilingPence });
      return { unchanged: Boolean(json.unchanged), bookNowPence: json.load?.bookNowPence ?? pence };
    },

    /**
     * Take the load down. Resolves {withdrawn:true} when it is off the board
     * (including already cancelled or expired). Throws HbError code "booked"
     * when a carrier has it.
     */
    async withdrawLoad(loadId, reason = "Not covered in time") {
      try {
        const json = await call("DELETE", `${PATHS.load(loadId)}?${new URLSearchParams({ reason })}`);
        return { withdrawn: true, already: Boolean(json.already) };
      } catch (err) {
        // A load that already expired is answered like a booked one; its status says which.
        if (err.status === 409 && ["EXPIRED", "CANCELLED"].includes(err.body?.status)) return { withdrawn: true, already: true };
        throw err;
      }
    },

    /** The tracking feed for our own tracking page. */
    async tracking(loadId) {
      const json = await call("GET", PATHS.tracking(loadId));
      return json.tracking || null;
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

/** "Unit 4, Mill Lane, Leicester" to at most four lines of 120 characters. */
function addressLines(address) {
  const parts = String(address || "")
    .split(/[,\n]/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length > 4) parts.splice(3, parts.length - 3, parts.slice(3).join(", "));
  return parts.map((p) => p.slice(0, 120));
}

function site({ name, address, contact, phone }) {
  const out = { lines: addressLines(address) };
  if (name) out.name = String(name).slice(0, 60);
  if (contact) out.contact = String(contact).slice(0, 60);
  if (phone) out.phone = String(phone).slice(0, 30);
  return out;
}

/**
 * The load we post. Postcodes, vehicle and timing go on the board; the
 * addresses, contacts and goods go in `paperwork`, which the partner shows
 * only to the two firms once a carrier has booked.
 */
export function loadBody(booking, { collectWithinMins }) {
  const d = booking.details;
  const job = booking.job;
  const sameDay = booking.plan.sameDay;
  const weight = WEIGHT_KG[job.weightBand];
  const body = {
    type: LOAD_TYPE[job.itemType] || "PART_LOAD",
    vehicleClass: VEHICLE_CLASS[job.vehicle],
    weightBand: PARTNER_WEIGHT_BAND[job.weightBand] || "UNDER_50KG",
    fromPostcode: job.collectionPostcode,
    toPostcode: job.deliveryPostcode,
    collectDate: booking.plan.collectDate,
    pricingMode: "BOOK_NOW",
    bookNowPence: booking.cover.currentPence,
    externalRef: booking.ref,
    collectionRef: d.collectionRef || null,
    deliveryRef: d.deliveryRef || null,
    podInstructions: "Signature and printed name at delivery.",
    notes: ITEM_WORDS[job.itemType] || null,
    unbrandedTracking: true,
    paperwork: {
      collect: site({ name: d.company, address: d.collectionAddress, contact: d.collectionContactName, phone: d.collectionContactPhone }),
      drops: [site({ address: d.deliveryAddress, contact: d.deliveryContactName, phone: d.deliveryContactPhone })],
      goods: [{ description: String(d.goods || ITEM_WORDS[job.itemType] || "Goods").slice(0, 120), quantity: 1, unit: "items", ...(weight ? { weightKg: weight } : {}) }],
      ...(weight ? { grossWeightKg: weight } : {}),
      showCarrierName: false,
    },
  };
  if (sameDay) {
    // Collect now: the window from posting, longer than our refund cut off.
    body.collectWithinMins = collectWithinMins;
  } else if (booking.plan.collectBy) {
    body.collectByTime = booking.plan.collectBy;
  }
  if (job.whenNeeded === "today_by" && booking.plan.deliverBy) {
    body.deliverDate = booking.plan.collectDate;
    body.deliverByTime = booking.plan.deliverBy;
  }
  return body;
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
 * kind: booked | collected | delivered | cancelled | expired | tracking | pod | other
 */
export function readCallback(payload, headerEventId = null) {
  const event = String(payload?.event || "");
  const data = payload?.data || {};
  const kinds = {
    "load.booked": "booked",
    "load.collected": "collected",
    "load.delivered": "delivered",
    "load.confirmed": "delivered",
    "load.cancelled": "cancelled",
    "load.expired": "expired",
    "tracking.available": "tracking",
  };
  let kind = kinds[event] || "other";
  if (event === "document.added" && String(data.kind || "").toUpperCase() === "POD") kind = "pod";
  return {
    id: payload?.id ? String(payload.id) : headerEventId ? String(headerEventId) : null,
    kind,
    event,
    loadId: data.loadId ? String(data.loadId) : null,
    externalRef: data.externalRef ? String(data.externalRef) : null,
    trackingUrl: data.trackingUrl || null,
    podUrl: data.podDocumentUrl || (kind === "pod" ? data.url : null) || null,
    receivedBy: data.receivedBy || null,
    deliveryEtaAt: data.deliveryEtaAt || null,
  };
}
