/**
 * The customer's own booking page, opened from the payment success redirect
 * and from links in their emails. Private: no-store and noindex.
 */
import { escapeHtml } from "./html.js";
import { statusWords } from "./booking.js";
import { formatPence, vehicleLabel } from "./pricing.js";
import { whenSummary } from "./quote.js";

function shell(config, title, inner) {
  return `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta name="robots" content="noindex, nofollow" />
<title>${escapeHtml(title)} | ${escapeHtml(config.brandName)}</title>
<link rel="icon" href="/favicon.ico" sizes="48x48" />
<link rel="stylesheet" href="/css/site.css" />
</head>
<body>
<header class="site-header">
  <div class="nav-row">
    <a class="brand" href="/">${escapeHtml(config.brandName)}</a>
  </div>
</header>
<main class="wrap page">
${inner}
</main>
</body>
</html>`;
}

export function bookingPageHtml(config, booking, links = {}, justPaid = false) {
  if (!booking) {
    return shell(
      config,
      "Booking not found",
      `  <p class="eyebrow">Booking</p>
  <h1>We could not find that booking</h1>
  <p class="lead">Open the link in your booking email again. If it still does not work, reply to that email.</p>
  <p><a class="btn btn-primary" href="/">Back to the home page</a></p>`
    );
  }
  const words = statusWords(booking.status);
  const waiting = justPaid && booking.status === "pending_payment";
  const title = waiting ? "Payment received: confirming" : words.title;
  const lead = waiting
    ? "Thanks. Your payment is being confirmed. You will get a confirmation email within a few minutes. You can refresh this page."
    : words.body;
  const d = booking.details;
  const rows = [
    ["Reference", booking.ref],
    ["Collection", `${d.collectionAddress}, ${booking.job.collectionPostcode}`],
    ["Delivery", `${d.deliveryAddress}, ${booking.job.deliveryPostcode}`],
    ["When", whenSummary(booking.job)],
    ["Vehicle", vehicleLabel(booking.job.vehicle)],
    ["Price", `${formatPence(booking.price.incVat)} inc VAT (${formatPence(booking.price.exVat)} excl VAT)`],
  ];
  const actions = [];
  if (links.tracking && ["booked", "collected"].includes(booking.status)) {
    actions.push(`<a class="btn btn-primary" href="${escapeHtml(links.tracking)}" rel="noopener">Track your delivery</a>`);
  }
  if (links.pod && booking.status === "delivered") {
    actions.push(`<a class="btn btn-primary" href="${escapeHtml(links.pod)}">Proof of delivery</a>`);
  }
  return shell(
    config,
    title,
    `  <p class="eyebrow">Booking ${escapeHtml(booking.ref)}</p>
  <h1>${escapeHtml(title)}</h1>
  <p class="lead">${escapeHtml(lead)}</p>
  <table class="booking-table">
    ${rows.map(([l, v]) => `<tr><th scope="row">${escapeHtml(l)}</th><td>${escapeHtml(v)}</td></tr>`).join("\n    ")}
  </table>
  ${actions.length ? `<p class="booking-actions">${actions.join(" ")}</p>` : ""}
  <p class="fineprint">Questions about this booking: reply to any of your booking emails. See the <a href="/terms">booking terms</a>.</p>`
  );
}

function ukTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
}

/**
 * Our own tracking page on the courier domain, drawn from the partner's
 * tracking feed. Shows the steps and the expected time only: never the
 * partner, the carrier firm or the driver.
 */
export function trackingPageHtml(config, booking, tracking, links = {}) {
  const words = statusWords(booking.status);
  const steps = Array.isArray(tracking?.steps) ? tracking.steps : [];
  const list = steps.length
    ? `<ol class="track-steps">
    ${steps
      .map(
        (st) =>
          `<li class="${st.done ? "is-done" : ""}"><span class="track-dot" aria-hidden="true"></span><span>${escapeHtml(String(st.label || ""))}</span>${st.done && st.at ? ` <span class="track-at">${escapeHtml(ukTime(st.at))}</span>` : ""}</li>`
      )
      .join("\n    ")}
  </ol>`
    : `<p>${escapeHtml(words.body)}</p>`;
  const eta = tracking?.etaAt ? `<p class="lead">Expected delivery: ${escapeHtml(ukTime(tracking.etaAt))}</p>` : tracking?.eta ? `<p class="lead">${escapeHtml(String(tracking.eta))}</p>` : "";
  return shell(
    config,
    `Track ${booking.ref}`,
    `  <p class="eyebrow">Tracking ${escapeHtml(booking.ref)}</p>
  <h1>${escapeHtml(words.title)}</h1>
  <p>${escapeHtml(booking.job.collectionPostcode)} to ${escapeHtml(booking.job.deliveryPostcode)}</p>
  ${eta}
  ${list}
  <p class="booking-actions">${links.view ? `<a class="btn btn-secondary" href="${escapeHtml(links.view)}">Booking details</a>` : ""}${links.pod && booking.status === "delivered" ? ` <a class="btn btn-primary" href="${escapeHtml(links.pod)}">Proof of delivery</a>` : ""}</p>
  <p class="fineprint">Refresh this page for the latest. Questions: reply to any of your booking emails.</p>`
  );
}
