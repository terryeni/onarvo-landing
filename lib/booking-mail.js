/**
 * Booking emails. Customer emails come from the courier brand only: they
 * never name the supply partner or the carrier firm, and the links in them
 * stay on our own domain except the tracking link, which the partner serves
 * unbranded.
 */
import { escapeHtml } from "./html.js";
import { formatPence, vehicleLabel } from "./pricing.js";
import { whenSummary } from "./quote.js";

function layout(title, paragraphs, { rows = [], button = null, footer = "" } = {}) {
  const table = rows.length
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background:#fff;border:1px solid #e5e5e5;margin:0 0 16px">${rows
        .map(
          ([label, value]) =>
            `<tr><th align="left" style="padding:8px 12px;border-bottom:1px solid #e5e5e5;color:#555;font-weight:600;vertical-align:top;width:40%">${escapeHtml(label)}</th><td style="padding:8px 12px;border-bottom:1px solid #e5e5e5;color:#111">${escapeHtml(value).replace(/\n/g, "<br>")}</td></tr>`
        )
        .join("")}</table>`
    : "";
  const btn = button
    ? `<p style="margin:0 0 16px"><a href="${escapeHtml(button.href)}" style="display:inline-block;background:#111;color:#fff;padding:12px 18px;border-radius:6px;text-decoration:none;font-weight:600">${escapeHtml(button.label)}</a></p>`
    : "";
  const html = `<!DOCTYPE html>
<html lang="en-GB" dir="ltr">
<head><meta charset="UTF-8" /><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:0;background:#f4f4f2;">
  <div lang="en-GB" dir="ltr" style="margin:0;padding:24px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#111;">
    <h1 style="font-size:22px;line-height:1.3;margin:0 0 12px">${escapeHtml(title)}</h1>
    ${paragraphs.map((p) => `<p style="margin:0 0 12px">${escapeHtml(p)}</p>`).join("\n    ")}
    ${table}
    ${btn}
    ${footer ? `<p style="margin:16px 0 0;color:#555;font-size:14px">${escapeHtml(footer)}</p>` : ""}
  </div>
</body>
</html>`;
  const text = [
    title,
    "",
    ...paragraphs.flatMap((p) => [p, ""]),
    ...rows.map(([l, v]) => `${l}: ${v}`),
    rows.length ? "" : null,
    button ? `${button.label}: ${button.href}` : null,
    footer || null,
  ]
    .filter((line) => line !== null)
    .join("\n")
    .trim();
  return { html, text };
}

function jobRows(booking) {
  const d = booking.details;
  return [
    ["Booking reference", booking.ref],
    ["Collection", `${d.collectionAddress}, ${booking.job.collectionPostcode}`],
    ["Delivery", `${d.deliveryAddress}, ${booking.job.deliveryPostcode}`],
    ["When", whenSummary(booking.job)],
    ["Vehicle", vehicleLabel(booking.job.vehicle)],
    ["Goods", d.goods],
    ["Price paid", `${formatPence(booking.price.incVat)} inc VAT (${formatPence(booking.price.exVat)} excl VAT)`],
  ];
}

function sign(config) {
  return `${config.brandName}. Questions about this booking: reply to this email.`;
}

export function customerConfirmedEmail(config, booking, links) {
  const subject = `Booking ${booking.ref} confirmed: ${booking.job.collectionPostcode} to ${booking.job.deliveryPostcode}`;
  const body = layout(
    "Thanks, your booking is confirmed",
    [
      `Hello ${booking.details.name},`,
      "We have your payment and we are arranging your driver now. We will email you again as soon as a driver is booked, with a link to follow the job.",
      "If we cannot cover the job in time, we will tell you and refund you in full.",
    ],
    { rows: jobRows(booking), button: { label: "View your booking", href: links.view }, footer: sign(config) }
  );
  return { subject, ...body };
}

export function customerBookedEmail(config, booking, links) {
  const subject = `Driver booked for ${booking.ref}`;
  const paragraphs = [
    `Hello ${booking.details.name},`,
    `A driver is booked for your job from ${booking.job.collectionPostcode} to ${booking.job.deliveryPostcode}.`,
  ];
  if (links.tracking) paragraphs.push("Use the link below to follow the job.");
  else paragraphs.push("We will send a tracking link as soon as it is ready.");
  const body = layout("Your driver is booked", paragraphs, {
    rows: [["Booking reference", booking.ref], ["When", whenSummary(booking.job)]],
    button: links.tracking ? { label: "Track your delivery", href: links.tracking } : { label: "View your booking", href: links.view },
    footer: sign(config),
  });
  return { subject, ...body };
}

export function customerTrackingEmail(config, booking, links) {
  const subject = `Track ${booking.ref}`;
  const body = layout(
    "Your tracking link",
    [`Hello ${booking.details.name},`, "Here is the link to follow your job."],
    { rows: [["Booking reference", booking.ref]], button: { label: "Track your delivery", href: links.tracking }, footer: sign(config) }
  );
  return { subject, ...body };
}

export function customerCollectedEmail(config, booking, links) {
  const subject = `Collected: ${booking.ref}`;
  const body = layout(
    "Your goods have been collected",
    [`Hello ${booking.details.name},`, `Your goods were collected from ${booking.job.collectionPostcode} and are on the way to ${booking.job.deliveryPostcode}.`],
    {
      rows: [["Booking reference", booking.ref]],
      button: links.tracking ? { label: "Track your delivery", href: links.tracking } : { label: "View your booking", href: links.view },
      footer: sign(config),
    }
  );
  return { subject, ...body };
}

export function customerDeliveredEmail(config, booking, links) {
  const subject = `Delivered: ${booking.ref}`;
  const paragraphs = [`Hello ${booking.details.name},`, `Your goods have been delivered to ${booking.job.deliveryPostcode}.`];
  paragraphs.push(links.pod ? "The signed proof of delivery is at the link below." : "We will send the proof of delivery as soon as we have it.");
  paragraphs.push(`Thank you for booking with ${config.brandName}.`);
  const body = layout("Delivered", paragraphs, {
    rows: [["Booking reference", booking.ref]],
    button: links.pod ? { label: "Proof of delivery", href: links.pod } : { label: "View your booking", href: links.view },
    footer: sign(config),
  });
  return { subject, ...body };
}

export function customerPodEmail(config, booking, links) {
  const subject = `Proof of delivery: ${booking.ref}`;
  const body = layout("Your proof of delivery", [`Hello ${booking.details.name},`, "Here is the signed proof of delivery for your job."], {
    rows: [["Booking reference", booking.ref]],
    button: { label: "Proof of delivery", href: links.pod },
    footer: sign(config),
  });
  return { subject, ...body };
}

export function customerRefundEmail(config, booking) {
  const subject = `Sorry, we could not cover ${booking.ref}: full refund`;
  const body = layout(
    "We are sorry",
    [
      `Hello ${booking.details.name},`,
      `We could not get a driver to your job from ${booking.job.collectionPostcode} to ${booking.job.deliveryPostcode} in time. We have cancelled the booking and refunded the full ${formatPence(booking.price.incVat)} to the card or account you paid with.`,
      "Refunds usually reach you within 5 to 10 working days, depending on your bank.",
      "We are sorry for letting you down. If you still need the job done, send us a new request and we will price it straight away.",
    ],
    { rows: [["Booking reference", booking.ref]], footer: sign(config) }
  );
  return { subject, ...body };
}

export function opsBookingEmail(config, booking, links) {
  const d = booking.details;
  const subject = `New paid booking ${booking.ref}: ${booking.job.collectionPostcode} to ${booking.job.deliveryPostcode}`;
  const body = layout(
    "New paid booking",
    ["A customer booked and paid online. The job is being posted for cover automatically."],
    {
      rows: [
        ...jobRows(booking),
        ["Customer", `${d.name}${d.company ? `, ${d.company}` : ""}`],
        ["Email", d.email],
        ["Phone", d.phone],
        ["Collection contact", `${d.collectionContactName}, ${d.collectionContactPhone}`],
        ["Delivery contact", `${d.deliveryContactName}, ${d.deliveryContactPhone}`],
        ["References", [d.collectionRef, d.deliveryRef].filter(Boolean).join(" / ") || "None"],
        ["Fair band (excl VAT)", `${formatPence(booking.price.low)} to ${formatPence(booking.price.high)}, middle ${formatPence(booking.price.middle)}`],
      ],
      button: { label: "Customer view of the booking", href: links.view },
    }
  );
  return { subject, ...body };
}

export function opsAlertEmail(config, booking, headline, lines) {
  const subject = `${booking.ref}: ${headline}`;
  const body = layout(headline, lines, {
    rows: [
      ["Booking reference", booking.ref],
      ["Route", `${booking.job.collectionPostcode} to ${booking.job.deliveryPostcode}`],
      ["When", whenSummary(booking.job)],
      ["Customer", `${booking.details.name}, ${booking.details.phone}, ${booking.details.email}`],
      ["Partner load", booking.cover?.loadRef || booking.cover?.loadId || "Not posted"],
      ["Book now price", booking.cover?.currentPence ? formatPence(booking.cover.currentPence) : "Not set"],
      ["Cap (10% margin floor)", booking.cover?.cap ? formatPence(booking.cover.cap) : "Not set"],
    ],
  });
  return { subject, ...body };
}
