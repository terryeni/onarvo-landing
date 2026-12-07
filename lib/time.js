/**
 * UK clock helpers. The server may run in any time zone, so every rule about
 * "today" and "before 2pm" is worked out in Europe/London.
 */

const ZONE = "Europe/London";

const FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** { date: "2026-12-07", minutes: 815 } for the instant given, in UK time. */
export function ukParts(at = new Date()) {
  const parts = Object.fromEntries(FORMAT.formatToParts(at).map((p) => [p.type, p.value]));
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

/** "14:00" to 840. Bad input gives null. */
export function hhmmToMinutes(value) {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(value || ""));
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

/** The UK date one day on from a "YYYY-MM-DD". */
export function addDays(date, days) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * The instant a UK wall clock time happens, for example 07:00 on a date.
 * Works across the clock change by checking the offset on that day.
 */
export function ukInstant(date, minutes) {
  const guess = new Date(`${date}T00:00:00Z`).getTime() + minutes * 60_000;
  // UK is UTC or UTC+1. Find the offset that maps back to the wall time asked for.
  for (const offset of [0, 60]) {
    const at = new Date(guess - offset * 60_000);
    const p = ukParts(at);
    if (p.date === date && p.minutes === minutes) return at;
  }
  return new Date(guess);
}

/** "14:05" for a Date, in UK time. */
export function ukClock(at) {
  const { minutes } = ukParts(at);
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}
