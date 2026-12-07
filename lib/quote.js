import { randomUUID } from "node:crypto";
import { ITEM_TYPES, WEIGHT_BANDS, WHEN_NEEDED } from "./content.js";
import { escapeHtml } from "./html.js";

const ITEM_VALUES = new Set(ITEM_TYPES.map((x) => x.value));
const WEIGHT_VALUES = new Set(WEIGHT_BANDS.map((x) => x.value));
const WHEN_VALUES = new Set(WHEN_NEEDED.map((x) => x.value));

const VEHICLE_LABELS = {
  not_sure: "Not sure, choose for me",
  small_van: "Small van",
  swb: "SWB van",
  lwb: "LWB van",
  luton: "Luton",
};

const POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NOTES = 2000;
const MAX_NAME = 80;

export function normalisePostcode(value) {
  const compact = String(value || "").toUpperCase().replace(/\s+/g, "");
  if (compact.length < 5) return compact;
  return `${compact.slice(0, -3)} ${compact.slice(-3)}`;
}

export const NAME_IS_PHONE = "That looks like a phone number. Put your name here and the number in the phone field.";

/** A name box holding a phone number: five or more digits, and more digits than letters. */
export function looksLikePhone(value) {
  const text = String(value || "");
  const digits = (text.match(/\d/g) || []).length;
  const letters = (text.match(/\p{L}/gu) || []).length;
  return digits >= 5 && digits > letters;
}

export function digitsOnly(value) {
  return String(value || "").replace(/\D/g, "");
}

function labelOf(list, value) {
  return list.find((x) => x.value === value)?.label || value;
}

function clean(value, max) {
  return String(value ?? "").trim().slice(0, max);
}

export function validateQuote(body) {
  const errors = {};
  if (!body || typeof body !== "object") {
    return { ok: false, errors: { form: "Send the quote as JSON." } };
  }

  if (String(body.website || body.company_website || "").trim()) {
    return { ok: true, honeypot: true };
  }

  const collectionPostcode = normalisePostcode(body.collectionPostcode);
  const deliveryPostcode = normalisePostcode(body.deliveryPostcode);
  const itemType = String(body.itemType || "").trim();
  const weightBand = String(body.weightBand || "").trim();
  const whenNeeded = String(body.whenNeeded || "").trim();
  const whenTime = String(body.whenTime || "").trim();
  const whenDate = String(body.whenDate || "").trim();
  const name = clean(body.name, MAX_NAME);
  const email = clean(body.email, 254).toLowerCase();
  const phone = clean(body.phone, 40);
  const notes = clean(body.notes, MAX_NOTES);
  const vehicle = VEHICLE_LABELS[String(body.vehicle || "")] ? String(body.vehicle) : "";
  const shownPrice = clean(body.shownPrice, 60);

  if (!POSTCODE.test(collectionPostcode)) errors.collectionPostcode = "Enter a full UK collection postcode.";
  if (!POSTCODE.test(deliveryPostcode)) errors.deliveryPostcode = "Enter a full UK delivery postcode.";
  if (!ITEM_VALUES.has(itemType)) errors.itemType = "Choose an item type.";
  if (!WEIGHT_VALUES.has(weightBand)) errors.weightBand = "Choose a weight band.";
  if (!WHEN_VALUES.has(whenNeeded)) errors.whenNeeded = "Choose when you need it.";

  if (whenNeeded === "today_by") {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(whenTime)) {
      errors.whenTime = "Enter a time today, for example 16:30.";
    }
  }
  if (whenNeeded === "scheduled") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(whenDate)) {
      errors.whenDate = "Enter the date you need the collection.";
    } else {
      const day = new Date(`${whenDate}T00:00:00Z`);
      const today = new Date();
      const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
      if (Number.isNaN(day.getTime()) || day.getTime() < todayUtc - 24 * 60 * 60 * 1000) {
        errors.whenDate = "Enter today or a future date.";
      }
    }
    if (whenTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(whenTime)) {
      errors.whenTime = "Enter a time, for example 09:00, or leave it blank.";
    }
  }

  if (name.length < 2) errors.name = "Enter your name.";
  else if (looksLikePhone(name)) errors.name = NAME_IS_PHONE;
  if (!EMAIL.test(email)) errors.email = "Enter a valid email address.";
  if (digitsOnly(phone).length < 10) errors.phone = "Enter a UK phone number.";

  if (Object.keys(errors).length) return { ok: false, errors };

  return {
    ok: true,
    honeypot: false,
    data: {
      collectionPostcode,
      deliveryPostcode,
      itemType,
      itemTypeLabel: labelOf(ITEM_TYPES, itemType),
      weightBand,
      weightBandLabel: labelOf(WEIGHT_BANDS, weightBand),
      whenNeeded,
      whenNeededLabel: labelOf(WHEN_NEEDED, whenNeeded),
      whenTime,
      whenDate,
      name,
      email,
      phone,
      notes,
      vehicle,
      vehicleLabel: vehicle ? VEHICLE_LABELS[vehicle] : "",
      shownPrice,
    },
  };
}

export function whenSummary(data) {
  if (data.whenNeeded === "asap") return "ASAP";
  if (data.whenNeeded === "today_by") return `Today by ${data.whenTime}`;
  const time = data.whenTime ? ` at ${data.whenTime}` : "";
  return `Scheduled for ${data.whenDate}${time}`;
}

function rows(data) {
  const list = [
    ["Collection postcode", data.collectionPostcode],
    ["Delivery postcode", data.deliveryPostcode],
    ["Item type", data.itemTypeLabel],
    ["Weight band", data.weightBandLabel],
    ["When needed", whenSummary(data)],
    ...(data.vehicleLabel ? [["Vehicle", data.vehicleLabel]] : []),
    ...(data.shownPrice ? [["Instant price shown", data.shownPrice]] : []),
    ["Name", data.name],
    ["Email", data.email],
    ["Phone", data.phone],
    ["Notes", data.notes || "None"],
  ];
  return list;
}

export function quoteEmail(config, data, id) {
  const subject = `Quote request: ${data.collectionPostcode} to ${data.deliveryPostcode}`;
  const textLines = [
    `New quote request (${id}) for ${config.brandName}.`,
    "",
    ...rows(data).map(([label, value]) => `${label}: ${value}`),
    "",
    "Reply to this email to contact the customer.",
  ];

  const tableRows = rows(data)
    .map(
      ([label, value]) =>
        `<tr><th align="left" style="padding:8px 12px;border-bottom:1px solid #e5e5e5;color:#555;font-weight:600;vertical-align:top;width:40%">${escapeHtml(label)}</th><td style="padding:8px 12px;border-bottom:1px solid #e5e5e5;color:#111">${escapeHtml(value).replace(/\n/g, "<br>")}</td></tr>`
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="en-GB" dir="ltr">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f2;">
  <div lang="en-GB" dir="ltr" style="margin:0;padding:24px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#111;">
    <h1 style="font-size:22px;line-height:1.3;margin:0 0 12px">${escapeHtml(config.brandName)} quote request</h1>
    <p style="margin:0 0 16px">A customer asked for a same-day courier quote. Reply to this email to reach them.</p>
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background:#fff;border:1px solid #e5e5e5;">
      ${tableRows}
    </table>
    <p style="margin:16px 0 0;color:#555;font-size:14px">Reference ${escapeHtml(id)}</p>
  </div>
</body>
</html>`;

  return { subject, text: textLines.join("\n"), html };
}

export function customerConfirmationEmail(config, data) {
  const subject = `We have your ${config.brandName} quote request`;
  const text = [
    `Hello ${data.name},`,
    "",
    `Thanks. We have your request to move from ${data.collectionPostcode} to ${data.deliveryPostcode} (${whenSummary(data)}).`,
    "",
    "We will reply with a quote, or tell you if we cannot do the job today. This is not a booking until you accept.",
    "",
    config.brandName,
  ]
    .filter((line, i, arr) => line !== "" || (arr[i - 1] !== "" && i !== 0))
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="en-GB" dir="ltr">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f2;">
  <div lang="en-GB" dir="ltr" style="margin:0;padding:24px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#111;">
    <h1 style="font-size:22px;line-height:1.3;margin:0 0 12px">We have your quote request</h1>
    <p style="margin:0 0 12px">Hello ${escapeHtml(data.name)},</p>
    <p style="margin:0 0 12px">Thanks. We have your request to move from ${escapeHtml(data.collectionPostcode)} to ${escapeHtml(data.deliveryPostcode)} (${escapeHtml(whenSummary(data))}).</p>
    <p style="margin:0 0 12px">We will reply with a quote, or tell you if we cannot do the job today. This is not a booking until you accept.</p>
    <p style="margin:16px 0 0;color:#555">${escapeHtml(config.brandName)}</p>
  </div>
</body>
</html>`;

  return { subject, text, html };
}

export function newQuoteId() {
  return randomUUID();
}

export function quoteThanksHtml() {
  return `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Quote request sent</title>
<link rel="stylesheet" href="/css/site.css" />
</head>
<body>
<main class="wrap page">
  <p class="eyebrow">Quote</p>
  <h1>Thanks. We have your quote request.</h1>
  <p class="lead">We will reply with a quote, or tell you if we cannot do the job today. You are not booked until you accept.</p>
  <p><a class="btn btn-primary" href="/">Back to the home page</a></p>
</main>
</body>
</html>`;
}

export function quoteFormErrorHtml(message) {
  return `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Quote request</title>
<link rel="stylesheet" href="/css/site.css" />
</head>
<body>
<main class="wrap page">
  <p class="eyebrow">Quote</p>
  <h1>We could not send that just now.</h1>
  <p class="lead">${escapeHtml(message)}</p>
  <p><a class="btn btn-primary" href="/#quote">Back to the form</a></p>
</main>
</body>
</html>`;
}
