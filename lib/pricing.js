/**
 * Instant price rules: where and when the site prices a job on the spot, what
 * the customer pays, and how far the cover price can rise before the margin
 * floor stops it.
 *
 * Everything here is pure, so the tests can pin every rule to a clock.
 */
import { RECORDS as A } from "./data/locations-a.js";
import { RECORDS as B } from "./data/locations-b.js";
import { RECORDS as C } from "./data/locations-c.js";
import { addDays, hhmmToMinutes, ukInstant, ukParts } from "./time.js";

/**
 * The postcode areas behind each East Midlands location page. Only towns the
 * locations data puts in the East Midlands count towards the standard area,
 * so adding a town there (with its codes here) widens the instant price area.
 * Chesterfield shares the S area with Sheffield, so it is listed by district.
 */
export const POSTCODES_BY_LOCATION = {
  leicester: ["LE"],
  loughborough: ["LE"],
  hinckley: ["LE"],
  nottingham: ["NG"],
  mansfield: ["NG"],
  derby: ["DE"],
  northampton: ["NN"],
  kettering: ["NN"],
  lincoln: ["LN"],
  chesterfield: ["S40", "S41", "S42", "S43", "S44", "S45"],
};

export const STANDARD_REGION = "East Midlands";

export const STANDARD_AREA_LOCATIONS = [...A, ...B, ...C].filter((r) => r.region === STANDARD_REGION).map((r) => r.slug);

export const STANDARD_AREA = [
  ...new Set(STANDARD_AREA_LOCATIONS.flatMap((slug) => POSTCODES_BY_LOCATION[slug] || [])),
];

export function outcodeOf(postcode) {
  const compact = String(postcode || "").toUpperCase().replace(/\s+/g, "");
  return compact.length > 3 ? compact.slice(0, -3) : compact;
}

/** Whether a collection postcode sits in the standard (instant price) area. */
export function inStandardArea(postcode) {
  const outcode = outcodeOf(postcode);
  const area = outcode.replace(/\d.*$/, "");
  return STANDARD_AREA.some((code) => (/\d/.test(code) ? code === outcode : code === area));
}

export const VEHICLE_OPTIONS = [
  { value: "not_sure", label: "Not sure, choose for me" },
  { value: "small_van", label: "Small van" },
  { value: "swb", label: "SWB van" },
  { value: "lwb", label: "LWB van" },
  { value: "luton", label: "Luton" },
];

/** Vehicles the site prices on the spot. A Luton is priced by a person. */
export const INSTANT_VEHICLES = new Set(["small_van", "swb", "lwb"]);

export function vehicleLabel(value) {
  return VEHICLE_OPTIONS.find((v) => v.value === value)?.label || value;
}

/** A sensible vehicle when the customer is not sure. */
export function suggestVehicle(itemType, weightBand) {
  if (itemType === "pallet" || itemType === "house_item" || weightBand === "over_100") return "luton";
  if (weightBand === "50_100") return "lwb";
  if (itemType === "large_parcel" || weightBand === "25_50" || itemType === "other") return "swb";
  return "small_van";
}

export function resolveVehicle(data) {
  const chosen = String(data.vehicle || "not_sure");
  if (chosen === "not_sure" || !VEHICLE_OPTIONS.some((v) => v.value === chosen)) {
    return suggestVehicle(data.itemType, data.weightBand);
  }
  return chosen;
}

/**
 * When the job runs, as the partner API and the cache see it.
 * sameDay is true for ASAP, today by a time, and a scheduled date of today.
 */
export function whenPlan(data, now = new Date()) {
  const today = ukParts(now).date;
  if (data.whenNeeded === "asap") {
    return { sameDay: true, collectDate: today, hbWhen: "now", bucket: `${today}:now` };
  }
  if (data.whenNeeded === "today_by") {
    return { sameDay: true, collectDate: today, hbWhen: "today", bucket: `${today}:today`, deliverBy: data.whenTime };
  }
  const date = data.whenDate;
  const sameDay = date === today;
  return { sameDay, collectDate: date, hbWhen: sameDay ? "today" : date, bucket: `${date}:${sameDay ? "today" : "day"}`, collectBy: data.whenTime || null };
}

/**
 * Whether this job gets a price on the spot, and why not when it does not.
 *
 * reason: "vehicle" (Luton), "area" (collection outside the East Midlands),
 * "after_cutoff" (same day asked for after the cut off; next day is offered),
 * "too_soon" (a today-by time too close to price safely), "too_far" (more than
 * 30 days out).
 */
export function instantEligibility(data, config, now = new Date()) {
  const b = config.booking;
  const vehicle = resolveVehicle(data);
  const plan = whenPlan(data, now);
  if (!INSTANT_VEHICLES.has(vehicle)) return { instant: false, reason: "vehicle", vehicle, plan };
  if (!inStandardArea(data.collectionPostcode)) return { instant: false, reason: "area", vehicle, plan };

  const { date: today, minutes } = ukParts(now);
  if (plan.sameDay) {
    const cutoff = hhmmToMinutes(b.sameDayCutoff) ?? 14 * 60;
    if (minutes >= cutoff) return { instant: false, reason: "after_cutoff", vehicle, plan, nextDay: addDays(today, 1) };
    if (data.whenNeeded === "today_by") {
      const by = hhmmToMinutes(data.whenTime);
      if (by == null || by - minutes < b.todayByMinHours * 60) return { instant: false, reason: "too_soon", vehicle, plan };
    }
  } else if (plan.collectDate > addDays(today, 30)) {
    return { instant: false, reason: "too_far", vehicle, plan };
  }
  return { instant: true, vehicle, plan };
}

/** Round pence up to the next 50p. An exact 50p stays where it is. */
export function roundUpTo50(pence) {
  return Math.ceil(Math.round(pence) / 50) * 50;
}

/**
 * What the customer pays: the top of the fair band, plus the markup, rounded
 * up to the next 50p. VAT on top. All in pence.
 */
export function customerPrice(highPence, config) {
  const b = config.booking;
  const exVat = roundUpTo50(highPence * b.markup);
  const vat = Math.round(exVat * b.vatRate);
  return { exVat, vat, incVat: exVat + vat };
}

/** The most the job may ever be offered for: customer price excl VAT less the margin floor. */
export function coverCap(exVatPence, config) {
  return Math.floor(exVatPence * config.booking.marginFloor);
}

function roundDownTo50(pence) {
  return Math.floor(pence / 50) * 50;
}

/**
 * The escalation plan for one paid job, as a list of timed actions:
 *   raise    put the book now price up to `pence`
 *   alert    tell the inbox the last step is next
 *   withdraw take the load down, refund the customer, apologise
 *
 * Same day: first raise 20 minutes after posting, then every 20 minutes,
 * three steps, withdrawn 90 minutes after payment. Scheduled work gets longer
 * gaps, squeezed so everything happens by 07:00 on the collection day.
 * Never above the cap.
 */
export function coverPlan({ startAt, sameDay, collectDate, middle, cap, config }) {
  const b = config.booking;
  const start = new Date(startAt).getTime();
  let first = sameDay ? b.firstStepMinutes : b.scheduledFirstStepMinutes;
  let gap = sameDay ? b.stepMinutes : b.scheduledStepMinutes;
  let cutoff = sameDay ? b.sameDayCoverCutoffMinutes : b.scheduledCoverCutoffMinutes;

  if (!sameDay && collectDate) {
    const latest = (ukInstant(collectDate, 7 * 60).getTime() - start) / 60_000;
    const allowed = Math.max(b.sameDayCoverCutoffMinutes, Math.floor(latest));
    if (allowed < cutoff) {
      const scale = allowed / cutoff;
      first *= scale;
      gap *= scale;
      cutoff = allowed;
    }
  }

  const initial = Math.min(middle, cap);
  const at = (mins) => new Date(start + Math.round(mins * 60_000)).toISOString();
  const raises = [];
  let last = initial;
  for (let i = 0; i < b.steps; i += 1) {
    const isLast = i === b.steps - 1;
    const pence = isLast ? cap : Math.min(cap, roundDownTo50(initial + ((cap - initial) * (i + 1)) / b.steps));
    if (pence > last) {
      raises.push({ kind: "raise", at: at(first + gap * i), pence, step: i + 1 });
      last = pence;
    }
  }

  const actions = [...raises];
  const finalRaise = raises[raises.length - 1];
  const alertMins = finalRaise
    ? Math.max(0, (new Date(finalRaise.at).getTime() - start) / 60_000 - Math.min(10, gap / 2))
    : Math.max(0, cutoff - 30);
  actions.push({ kind: "alert", at: at(alertMins) });
  actions.push({ kind: "withdraw", at: at(cutoff) });
  actions.sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0));
  return { initial, cap, actions };
}

export function formatPence(pence) {
  return `£${(pence / 100).toFixed(2)}`;
}
