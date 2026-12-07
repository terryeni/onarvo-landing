/**
 * Distance and drive time estimates for route pages.
 *
 * How the numbers are made (and why they are estimates):
 *
 * 1. Straight-line distance between the two town centres, by the haversine
 *    formula, from postcodes.io coordinates in lib/data/places.js.
 * 2. Road miles = straight line x a road factor. Roads wind, so a short hop
 *    winds proportionally more than a motorway run. The factors below were
 *    calibrated on 7 Dec 2026 against 413 OpenStreetMap (OSRM) road routes
 *    between the same kind of UK towns: median road/straight ratio was 1.41
 *    under 15 miles, 1.33 at 15 to 30, 1.28 at 30 to 60, 1.23 at 60 to 120 and
 *    1.19 beyond 120.
 * 3. Drive time = road miles / a typical free-flow van speed for that length
 *    of run (median OSRM speeds: 39 mph under 15 miles rising to 53 mph on
 *    long motorway runs). That is the low end. The high end adds 30 per cent
 *    for ordinary traffic. Both are rounded to the nearest 5 minutes (15
 *    minutes on runs over 3 hours) and are approximate, off-peak, driving
 *    only: no loading, no waiting, no breaks.
 *
 * Pages always say "about" and never present these as a delivery promise.
 */

const EARTH_MILES = 3958.8;

const BANDS = [
  // up to straight-line miles, road factor, free-flow mph
  { upTo: 15, factor: 1.38, mph: 39 },
  { upTo: 30, factor: 1.33, mph: 44 },
  { upTo: 60, factor: 1.28, mph: 47 },
  { upTo: 120, factor: 1.23, mph: 50 },
  { upTo: Infinity, factor: 1.19, mph: 53 },
];

export const TRAFFIC_ALLOWANCE = 1.3;

function rad(deg) {
  return (deg * Math.PI) / 180;
}

export function straightMiles(a, b) {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_MILES * Math.asin(Math.sqrt(h));
}

function bandFor(straight) {
  return BANDS.find((band) => straight <= band.upTo);
}

/** Rounded estimate of road miles: nearest mile under 30, nearest 5 beyond. */
export function roadMiles(a, b) {
  const straight = straightMiles(a, b);
  const raw = straight * bandFor(straight).factor;
  return raw < 30 ? Math.max(1, Math.round(raw)) : Math.round(raw / 5) * 5;
}

function roundMinutes(minutes) {
  const step = minutes > 180 ? 15 : 5;
  return Math.max(step, Math.round(minutes / step) * step);
}

/** { low, high } driving minutes, off-peak. */
export function driveMinutes(a, b) {
  const straight = straightMiles(a, b);
  const band = bandFor(straight);
  const miles = straight * band.factor;
  const low = (miles / band.mph) * 60;
  return { low: roundMinutes(low), high: roundMinutes(low * TRAFFIC_ALLOWANCE) };
}

export function formatMinutes(total) {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  const h = hours === 1 ? "1 hour" : `${hours} hours`;
  const m = `${minutes} minutes`;
  if (!hours) return m;
  if (!minutes) return h;
  return `${h} ${m}`;
}

export function formatRange({ low, high }) {
  if (low === high) return `about ${formatMinutes(low)}`;
  return `about ${formatMinutes(low)} to ${formatMinutes(high)}`;
}

const POINTS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];

/** Compass direction of travel from a to b, eight points. */
export function direction(a, b) {
  const y = Math.sin(rad(b.lng - a.lng)) * Math.cos(rad(b.lat));
  const x =
    Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lng - a.lng));
  const bearing = (Math.atan2(y, x) * 180) / Math.PI;
  const index = Math.round(((bearing + 360) % 360) / 45) % 8;
  return POINTS[index];
}

/**
 * Distance band by road miles. Copy on route pages is chosen by band, so
 * a 15 mile hop and a 300 mile run do not read the same.
 */
export function distanceBand(miles) {
  if (miles < 30) return "local";
  if (miles < 70) return "regional";
  if (miles < 150) return "cross-country";
  if (miles < 250) return "long";
  return "very-long";
}

/**
 * Rough latest collection time for a 5pm delivery: 17:00 minus the high
 * drive time, minus 30 minutes for loading and the last few streets, rounded
 * down to the quarter hour. Returns null when it would be before 7am, which
 * means the run is really a first-thing-in-the-morning job.
 */
export function latestCollectionFor5pm({ high }) {
  const minutes = 17 * 60 - high - 30;
  if (minutes < 7 * 60) return null;
  const rounded = Math.floor(minutes / 15) * 15;
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  const hour12 = h > 12 ? h - 12 : h;
  const suffix = h >= 12 ? "pm" : "am";
  return m ? `${hour12}:${String(m).padStart(2, "0")}${suffix}` : `${hour12}${suffix}`;
}
