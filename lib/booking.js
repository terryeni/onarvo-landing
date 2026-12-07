/**
 * Instant price, book and pay, and automatic cover.
 *
 * The path of one paid job:
 *   1. /api/price prices the job (only inside the standard area, before the
 *      same day cut off, for vans) and signs the price into a token.
 *   2. /api/booking takes the customer's details and that token, stores the
 *      booking and opens a Stripe Checkout Session for exactly that price.
 *   3. Stripe tells us it is paid. We email the customer and the inbox, post
 *      the job to the supply partner at the middle of the fair band, and plan
 *      the escalation.
 *   4. The worker (once a minute) raises the book now price in steps, never
 *      above customer price excl VAT x 0.9, alerts the inbox before the last
 *      step, and at the cut off withdraws the load, refunds in full and says
 *      sorry.
 *   5. Partner callbacks move the booking on (booked, collected, delivered,
 *      POD, tracking) and the customer hears from the courier brand each time.
 */
import { randomBytes } from "node:crypto";
import { ITEM_TYPES, WEIGHT_BANDS, WHEN_NEEDED } from "./content.js";
import { sendResendEmail } from "./mail.js";
import { normalisePostcode, digitsOnly, validateQuote } from "./quote.js";
import {
  VEHICLE_OPTIONS,
  coverCap,
  coverPlan,
  customerPrice,
  formatPence,
  instantEligibility,
  resolveVehicle,
  vehicleLabel,
  whenPlan,
} from "./pricing.js";
import { checkViewToken, linkSecret, signToken, verifyToken, viewToken } from "./tokens.js";
import { collectWindowFor, readCallback } from "./hb.js";
import * as mails from "./booking-mail.js";
import { ukClock, ukParts } from "./time.js";
import { bookingReady, instantPriceReady } from "../config.js";

const POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const ITEM_VALUES = new Set(ITEM_TYPES.map((x) => x.value));
const WEIGHT_VALUES = new Set(WEIGHT_BANDS.map((x) => x.value));
const WHEN_VALUES = new Set(WHEN_NEEDED.map((x) => x.value));
const VEHICLE_VALUES = new Set(VEHICLE_OPTIONS.map((x) => x.value));

const TOKEN_MINUTES = 30;
const POST_RETRY_MS = 60_000;
const MAX_WITHDRAW_TRIES = 10;

/** Statuses during which the worker has something to do. */
const ACTIVE = new Set(["paid", "posted", "withdrawing"]);

const REASON_MESSAGES = {
  vehicle: "We'll send your price within 15 minutes. Luton jobs are priced by a person.",
  area: "We'll send your price within 15 minutes. Instant prices cover collections in the East Midlands.",
  after_cutoff: "Same day instant prices close at {cutoff}. Book for tomorrow at an instant price, or we'll send a same day price within 15 minutes.",
  too_soon: "That time is too close to price instantly. We'll send your price within 15 minutes.",
  too_far: "We'll send your price within 15 minutes.",
  unavailable: "We'll send your price within 15 minutes.",
  off: "We'll send your price within 15 minutes.",
};

function reasonMessage(reason, config) {
  return (REASON_MESSAGES[reason] || REASON_MESSAGES.off).replace("{cutoff}", cutoffLabel(config.booking.sameDayCutoff));
}

function cutoffLabel(hhmm) {
  const [h, m] = String(hhmm).split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  const hour = h % 12 || 12;
  return m ? `${hour}.${String(m).padStart(2, "0")}${suffix}` : `${hour}${suffix}`;
}

/** The job fields the price needs. */
export function validateJob(body, today = ukParts().date) {
  const errors = {};
  if (!body || typeof body !== "object") return { ok: false, errors: { form: "Send the job as JSON." } };
  const job = {
    collectionPostcode: normalisePostcode(body.collectionPostcode),
    deliveryPostcode: normalisePostcode(body.deliveryPostcode),
    itemType: String(body.itemType || "").trim(),
    weightBand: String(body.weightBand || "").trim(),
    whenNeeded: String(body.whenNeeded || "").trim(),
    whenTime: String(body.whenTime || "").trim(),
    whenDate: String(body.whenDate || "").trim(),
    vehicleChoice: String(body.vehicle || "not_sure").trim() || "not_sure",
  };
  if (!POSTCODE.test(job.collectionPostcode)) errors.collectionPostcode = "Enter a full UK collection postcode.";
  if (!POSTCODE.test(job.deliveryPostcode)) errors.deliveryPostcode = "Enter a full UK delivery postcode.";
  if (!ITEM_VALUES.has(job.itemType)) errors.itemType = "Choose an item type.";
  if (!WEIGHT_VALUES.has(job.weightBand)) errors.weightBand = "Choose a weight band.";
  if (!WHEN_VALUES.has(job.whenNeeded)) errors.whenNeeded = "Choose when you need it.";
  if (!VEHICLE_VALUES.has(job.vehicleChoice)) errors.vehicle = "Choose a vehicle.";
  if (job.whenNeeded === "today_by" && !TIME.test(job.whenTime)) errors.whenTime = "Enter a time today, for example 16:30.";
  if (job.whenNeeded === "scheduled") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(job.whenDate)) errors.whenDate = "Enter the date you need the collection.";
    else if (job.whenDate < today) errors.whenDate = "Enter today or a future date.";
    if (job.whenTime && !TIME.test(job.whenTime)) errors.whenTime = "Enter a time, for example 09:00, or leave it blank.";
  }
  if (job.whenNeeded !== "scheduled") job.whenDate = "";
  if (job.whenNeeded === "asap") job.whenTime = "";
  if (Object.keys(errors).length) return { ok: false, errors };
  job.vehicle = resolveVehicle({ ...job, vehicle: job.vehicleChoice });
  return { ok: true, job };
}

function clean(value, max) {
  return String(value ?? "").trim().slice(0, max);
}

/** Everything "Book at this price" collects, on top of the job. */
export function validateBookingDetails(body) {
  const errors = {};
  const contact = validateQuote({ ...body, website: "" });
  if (!contact.ok) {
    for (const key of ["name", "email", "phone"]) if (contact.errors?.[key]) errors[key] = contact.errors[key];
  }
  const d = {
    name: clean(body.name, 80),
    email: clean(body.email, 254).toLowerCase(),
    phone: clean(body.phone, 40),
    company: clean(body.company, 120),
    collectionAddress: clean(body.collectionAddress, 300),
    collectionContactName: clean(body.collectionContactName, 80),
    collectionContactPhone: clean(body.collectionContactPhone, 40),
    deliveryAddress: clean(body.deliveryAddress, 300),
    deliveryContactName: clean(body.deliveryContactName, 80),
    deliveryContactPhone: clean(body.deliveryContactPhone, 40),
    goods: clean(body.goods, 500),
    collectionRef: clean(body.collectionRef, 100),
    deliveryRef: clean(body.deliveryRef, 100),
  };
  if (d.collectionAddress.length < 5) errors.collectionAddress = "Enter the collection address.";
  if (d.deliveryAddress.length < 5) errors.deliveryAddress = "Enter the delivery address.";
  if (d.collectionContactName.length < 2) errors.collectionContactName = "Enter a contact name at collection.";
  if (d.deliveryContactName.length < 2) errors.deliveryContactName = "Enter a contact name at delivery.";
  if (digitsOnly(d.collectionContactPhone).length < 10) errors.collectionContactPhone = "Enter a phone number at collection.";
  if (digitsOnly(d.deliveryContactPhone).length < 10) errors.deliveryContactPhone = "Enter a phone number at delivery.";
  if (d.goods.length < 3) errors.goods = "Describe the goods.";
  const accepted = body.acceptTerms === true || body.acceptTerms === "on" || body.acceptTerms === "true";
  if (!accepted) errors.acceptTerms = "Tick to accept the booking terms.";
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, details: d };
}

export function newBookingRef() {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  return `SDC-${[...bytes].map((b) => alphabet[b % alphabet.length]).join("")}`;
}

function sameJob(token, job) {
  return (
    token.f === job.collectionPostcode &&
    token.t === job.deliveryPostcode &&
    token.v === job.vehicle &&
    token.it === job.itemType &&
    token.wb === job.weightBand &&
    token.wn === job.whenNeeded &&
    token.wd === job.whenDate &&
    token.wt === job.whenTime
  );
}

export function createBookingService({
  config,
  store,
  hb,
  stripe,
  sendEmail = sendResendEmail,
  fetchImpl = fetch,
  now = () => new Date(),
  log = (...args) => console.log("[booking]", ...args),
}) {
  const cache = new Map();
  const inflight = new Map();
  const secret = linkSecret(config);
  const ttlMs = config.booking.priceCacheMinutes * 60_000;

  const links = (booking) => {
    const t = viewToken(booking.ref, secret);
    const base = `${config.siteUrl}/booking/${encodeURIComponent(booking.ref)}`;
    return {
      view: `${base}?t=${t}`,
      pod: booking.podUrl ? `${base}/pod?t=${t}` : null,
      // Our own tracking page, drawn from the partner's feed, once a driver has the job.
      tracking: booking.cover?.loadId && (booking.tracking?.url || ["booked", "collected", "delivered"].includes(booking.status)) ? `${base}/track?t=${t}` : null,
    };
  };

  function fromAddress() {
    const raw = config.quote.fromEmail;
    return raw.includes("<") ? raw : `${config.brandName} <${raw}>`;
  }

  async function email(booking, kind, to, built, replyTo) {
    try {
      const res = await sendEmail({
        apiKey: config.resendApiKey,
        from: fromAddress(),
        to,
        replyTo,
        subject: built.subject,
        html: built.html,
        text: built.text,
        idempotencyKey: `sdc-booking/${booking.ref}/${kind}`,
        fetchImpl,
      });
      if (!res.ok) log("email failed", booking.ref, kind, res.error);
      return res.ok;
    } catch (err) {
      log("email failed", booking.ref, kind, err.message);
      return false;
    }
  }

  /** Customer email, sent once per kind. */
  async function tellCustomer(ref, kind, build) {
    const booking = await store.get(ref);
    if (!booking || booking.sent?.[kind]) return booking;
    const ok = await email(booking, `customer-${kind}`, booking.details.email, build(config, booking, links(booking)), config.quote.toEmails[0]);
    if (!ok) return booking;
    return store.update(ref, (b) => {
      b.sent = { ...(b.sent || {}), [kind]: now().toISOString() };
    });
  }

  async function tellOps(booking, kind, headline, lines) {
    return email(booking, `ops-${kind}`, config.quote.toEmails, mails.opsAlertEmail(config, booking, headline, lines), booking.details.email);
  }

  function note(b, msg) {
    b.log = [...(b.log || []), { at: now().toISOString(), msg }].slice(-50);
  }

  // ---------------------------------------------------------------- price

  async function bandFor(job, plan) {
    const key = `${job.collectionPostcode}|${job.deliveryPostcode}|${job.vehicle}|${plan.bucket}`;
    const hit = cache.get(key);
    const t = now().getTime();
    if (hit && hit.expires > t) return hit.band;
    if (inflight.has(key)) return inflight.get(key);
    const promise = hb
      .price({ from: job.collectionPostcode, to: job.deliveryPostcode, vehicle: job.vehicle, when: plan.hbWhen })
      .then((band) => {
        if (cache.size > 2000) for (const [k, v] of cache) if (v.expires <= t) cache.delete(k);
        cache.set(key, { band, expires: t + ttlMs });
        return band;
      })
      .finally(() => inflight.delete(key));
    inflight.set(key, promise);
    return promise;
  }

  /** The answer /api/price gives. Never throws for a bad partner call: it falls back to the emailed quote. */
  async function quotePrice(body) {
    const parsed = validateJob(body, ukParts(now()).date);
    if (!parsed.ok) return { status: 400, body: { ok: false, error: "Please check the highlighted fields.", errors: parsed.errors } };
    const { job } = parsed;
    const base = { ok: true, vehicle: job.vehicle, vehicleLabel: vehicleLabel(job.vehicle) };
    if (!instantPriceReady(config)) {
      return { status: 200, body: { ...base, instant: false, reason: "off", message: reasonMessage("off", config) } };
    }
    const at = now();
    const rule = instantEligibility(job, config, at);
    if (!rule.instant) {
      return {
        status: 200,
        body: { ...base, instant: false, reason: rule.reason, nextDay: rule.nextDay || null, message: reasonMessage(rule.reason, config) },
      };
    }
    let band;
    try {
      band = await bandFor(job, rule.plan);
    } catch (err) {
      log("price failed", err.message);
      return { status: 200, body: { ...base, instant: false, reason: "unavailable", message: reasonMessage("unavailable", config) } };
    }
    const price = customerPrice(band.high, config);
    const exp = at.getTime() + TOKEN_MINUTES * 60_000;
    const token = signToken(
      {
        f: job.collectionPostcode,
        t: job.deliveryPostcode,
        v: job.vehicle,
        it: job.itemType,
        wb: job.weightBand,
        wn: job.whenNeeded,
        wd: job.whenDate,
        wt: job.whenTime,
        lo: band.low,
        mi: band.middle,
        hi: band.high,
        mil: band.distanceMiles,
        ex: price.exVat,
        vat: price.vat,
        inc: price.incVat,
        exp,
      },
      secret
    );
    return {
      status: 200,
      body: {
        ...base,
        instant: true,
        sameDay: rule.plan.sameDay,
        collectDate: rule.plan.collectDate,
        price: { exVat: price.exVat, vat: price.vat, incVat: price.incVat },
        display: { incVat: formatPence(price.incVat), exVat: formatPence(price.exVat), vat: formatPence(price.vat) },
        bookable: bookingReady(config),
        token,
        expiresAt: new Date(exp).toISOString(),
      },
    };
  }

  // ---------------------------------------------------------------- book

  async function startBooking(body) {
    if (!bookingReady(config)) return { status: 503, body: { ok: false, error: "Online booking is not open. Send the form and we will email your price." } };
    const parsedJob = validateJob(body, ukParts(now()).date);
    const parsedDetails = validateBookingDetails(body);
    const errors = { ...(parsedJob.ok ? {} : parsedJob.errors), ...(parsedDetails.ok ? {} : parsedDetails.errors) };
    if (Object.keys(errors).length) return { status: 400, body: { ok: false, error: "Please check the highlighted fields.", errors } };
    const { job } = parsedJob;
    const at = now();
    const token = verifyToken(body.priceToken, secret, at);
    if (!token || !sameJob(token, job)) {
      return { status: 409, body: { ok: false, repriced: true, error: "That price has run out or the job changed. Check the new price before you book." } };
    }
    const plan = whenPlan(job, at);
    if (plan.collectDate < ukParts(at).date) {
      return { status: 409, body: { ok: false, repriced: true, error: "That date has passed. Check the new price before you book." } };
    }

    const booking = {
      ref: newBookingRef(),
      status: "pending_payment",
      createdAt: at.toISOString(),
      updatedAt: at.toISOString(),
      nextActionAt: null,
      job,
      plan,
      price: { exVat: token.ex, vat: token.vat, incVat: token.inc, low: token.lo, middle: token.mi, high: token.hi, distanceMiles: token.mil ?? null },
      details: parsedDetails.details,
      stripe: {},
      cover: {},
      sent: {},
      log: [{ at: at.toISOString(), msg: "Created, waiting for payment" }],
    };
    await store.insert(booking);

    let session;
    try {
      session = await stripe.createCheckoutSession({
        booking,
        brandName: config.brandName,
        siteUrl: config.siteUrl,
        viewToken: viewToken(booking.ref, secret),
      });
    } catch (err) {
      log("checkout failed", booking.ref, err.message);
      await store.update(booking.ref, (b) => {
        b.status = "checkout_failed";
        note(b, `Checkout failed: ${err.message}`);
      });
      return { status: 502, body: { ok: false, error: "We could not open the payment page just now. Your details are still here. Try again." } };
    }
    await store.update(booking.ref, (b) => {
      b.stripe = { sessionId: session.id };
    });
    return { status: 200, body: { ok: true, ref: booking.ref, url: session.url } };
  }

  // ---------------------------------------------------------------- payment

  async function handleStripeEvent(event) {
    const session = event?.data?.object || {};
    const type = event?.type;
    const ref = session.client_reference_id || session.metadata?.booking_ref;
    if (!ref) return { handled: false };
    if (type === "checkout.session.completed" || type === "checkout.session.async_payment_succeeded") {
      if (session.payment_status !== "paid") return { handled: true, waiting: true };
      return confirmPaid(ref, session);
    }
    if (type === "checkout.session.expired" || type === "checkout.session.async_payment_failed") {
      await store.update(ref, (b) => {
        if (b.status !== "pending_payment") return false;
        b.status = type.endsWith("expired") ? "expired" : "payment_failed";
        note(b, `Stripe: ${type}`);
      });
      return { handled: true };
    }
    return { handled: false };
  }

  async function confirmPaid(ref, session) {
    const at = now();
    let fresh = false;
    const booking = await store.update(ref, (b) => {
      if (b.status !== "pending_payment" && b.status !== "expired" && b.status !== "checkout_failed") return false;
      fresh = true;
      const startedAt = at.toISOString();
      const cap = coverCap(b.price.exVat, config);
      const plan = coverPlan({ startAt: startedAt, sameDay: b.plan.sameDay, collectDate: b.plan.collectDate, middle: b.price.middle, cap, config });
      b.status = "paid";
      b.stripe = { ...b.stripe, sessionId: session.id || b.stripe.sessionId, paymentIntent: session.payment_intent || null, paidAt: startedAt, amount: session.amount_total ?? null };
      b.cover = { cap, currentPence: plan.initial, actions: plan.actions, index: 0, postAttempts: 0, startedAt };
      b.nextActionAt = startedAt;
      note(b, `Paid ${formatPence(b.price.incVat)}`);
    });
    if (!booking) return { handled: false };
    if (!fresh) return { handled: true, repeat: true };

    if (session.amount_total != null && session.amount_total !== booking.price.incVat) {
      // Should never happen: the session was made for this exact amount. A person checks before any cover is bought.
      const held = await store.update(ref, (b) => {
        b.status = "needs_attention";
        b.nextActionAt = null;
        note(b, `Paid ${session.amount_total} but the booking price is ${b.price.incVat}`);
      });
      await tellOps(held, "amount-mismatch", "Paid amount does not match the booking", [
        `Stripe took ${formatPence(session.amount_total)} but the booking price is ${formatPence(held.price.incVat)}. Nothing was posted for cover. Check it in Stripe.`,
      ]);
      return { handled: true, held: true };
    }

    await tellCustomer(ref, "confirmed", mails.customerConfirmedEmail);
    await email(booking, "ops-new", config.quote.toEmails, mails.opsBookingEmail(config, booking, links(booking)), booking.details.email);
    await advance(ref);
    return { handled: true };
  }

  // ---------------------------------------------------------------- cover

  /** Do whatever is due for one booking. Safe to call at any time, any number of times. */
  async function advance(ref) {
    let booking = await store.get(ref);
    if (!booking) return null;
    if (!ACTIVE.has(booking.status)) {
      if (booking.nextActionAt) booking = await store.update(ref, (b) => void (b.nextActionAt = null));
      return booking;
    }
    const t = now();

    if (booking.status === "withdrawing") return giveUp(ref);

    // Timed steps that are due, in order.
    for (;;) {
      booking = await store.get(ref);
      if (!ACTIVE.has(booking.status)) return booking;
      const action = booking.cover.actions[booking.cover.index];
      if (!action || new Date(action.at) > t) break;

      if (action.kind === "withdraw") return giveUp(ref);

      if (action.kind === "raise") {
        let skipped = null;
        if (booking.status === "posted") {
          try {
            await hb.setBookNowPrice(booking.cover.loadId, action.pence, booking.cover.cap);
          } catch (err) {
            log("raise failed", ref, err.message);
            // Off the board (expired or withdrawn): nothing left to cover it, so refund now.
            if (err.code === "not_open") {
              await store.update(ref, (b) => {
                b.cover.withdrawnAt = b.cover.withdrawnAt || now().toISOString();
                note(b, "Load no longer on the board when repricing");
              });
              return giveUp(ref);
            }
            // A carrier has it (the booked callback follows), or the partner refused the figure: skip this step.
            if (["booked", "quoted", "above_ceiling"].includes(err.code)) skipped = err.code;
            else
              return store.update(ref, (b) => {
                note(b, `Price raise to ${formatPence(action.pence)} failed: ${err.message}`);
                b.nextActionAt = new Date(t.getTime() + POST_RETRY_MS).toISOString();
              });
          }
        }
        await store.update(ref, (b) => {
          if (b.cover.index !== booking.cover.index) return false;
          b.cover.index += 1;
          if (skipped) {
            note(b, `Step ${action.step} skipped: ${skipped}`);
            return;
          }
          b.cover.currentPence = Math.min(action.pence, b.cover.cap);
          note(b, `Book now price ${formatPence(b.cover.currentPence)} (step ${action.step})`);
        });
        continue;
      }

      if (action.kind === "alert") {
        const next = booking.cover.actions.slice(booking.cover.index + 1);
        const lastRaise = next.find((a) => a.kind === "raise");
        const withdraw = next.find((a) => a.kind === "withdraw");
        await tellOps(booking, "last-step", "Not covered yet: last price step next", [
          lastRaise
            ? `No driver has taken this job yet. The book now price goes up to the cap of ${formatPence(lastRaise.pence)} at ${ukClock(new Date(lastRaise.at))}.`
            : "No driver has taken this job yet and the price is already at the cap.",
          withdraw
            ? `If it is still not covered at ${ukClock(new Date(withdraw.at))}, the load is withdrawn and the customer is refunded in full automatically.`
            : "",
          "Ring round now if you can cover it another way.",
        ].filter(Boolean));
        await store.update(ref, (b) => {
          if (b.cover.index !== booking.cover.index) return false;
          b.cover.index += 1;
          note(b, "Inbox alerted before the last step");
        });
        continue;
      }
      break;
    }

    booking = await store.get(ref);
    if (booking.status === "paid") {
      try {
        const posted = await hb.postLoad(booking, { collectWithinMins: collectWindowFor(config.booking.sameDayCoverCutoffMinutes) });
        booking = await store.update(ref, (b) => {
          if (b.status !== "paid") return false;
          b.status = "posted";
          b.cover.loadId = posted.loadId;
          b.cover.loadRef = posted.loadRef;
          if (posted.trackingUrl) b.tracking = { url: posted.trackingUrl, at: now().toISOString() };
          b.cover.postedAt = now().toISOString();
          note(b, `Posted for cover at ${formatPence(b.cover.currentPence)}`);
        });
      } catch (err) {
        log("post failed", ref, err.message);
        booking = await store.update(ref, (b) => {
          b.cover.postAttempts = (b.cover.postAttempts || 0) + 1;
          note(b, `Posting failed: ${err.message}`);
        });
        if (booking.cover.postAttempts === 3) {
          await tellOps(booking, "post-failing", "Paid job could not be posted for cover", [
            "Posting the paid job for cover has failed three times. It keeps retrying every minute until the cut off, then the customer is refunded.",
            "Cover it by hand if you can.",
          ]);
        }
        return schedule(ref, new Date(t.getTime() + POST_RETRY_MS));
      }
    }
    return schedule(ref);
  }

  /** Point nextActionAt at the next timed step, or a retry if that is sooner. */
  async function schedule(ref, retryAt = null) {
    return store.update(ref, (b) => {
      if (!ACTIVE.has(b.status)) {
        b.nextActionAt = null;
        return;
      }
      const next = b.cover.actions[b.cover.index];
      const times = [next ? new Date(next.at).getTime() : null, retryAt ? retryAt.getTime() : null].filter((x) => x != null);
      b.nextActionAt = times.length ? new Date(Math.min(...times)).toISOString() : null;
    });
  }

  /** The cut off: withdraw the load, refund in full, say sorry. */
  async function giveUp(ref) {
    let booking = await store.update(ref, (b) => {
      if (!ACTIVE.has(b.status)) return false;
      if (b.status !== "withdrawing") {
        b.status = "withdrawing";
        b.cover.withdrawTries = 0;
        note(b, "Cut off reached, withdrawing");
      }
    });
    if (booking.status !== "withdrawing") return booking;

    if (booking.cover.loadId && !booking.cover.withdrawnAt) {
      try {
        await hb.withdrawLoad(booking.cover.loadId, "Not covered by the cut off");
        booking = await store.update(ref, (b) => {
          b.cover.withdrawnAt = now().toISOString();
          note(b, "Load withdrawn");
        });
      } catch (err) {
        if (err.code === "booked") {
          // A carrier took it as the cut off came: the job is covered, so no refund.
          booking = await store.update(ref, (b) => {
            b.status = "needs_attention";
            b.nextActionAt = null;
            note(b, "Withdraw refused: a carrier has booked it. Not refunded.");
          });
          await tellOps(booking, "booked-at-cutoff", "Driver booked at the cut off: not refunded", [
            "The load could not be withdrawn because a carrier booked it as the cut off passed. The customer has not been refunded.",
            "The booking callback should follow and the customer will be told. Check the job is under way.",
          ]);
          return booking;
        }
        booking = await store.update(ref, (b) => {
          b.cover.withdrawTries = (b.cover.withdrawTries || 0) + 1;
          note(b, `Withdraw failed: ${err.message}`);
          if (b.cover.withdrawTries >= MAX_WITHDRAW_TRIES) {
            b.status = "needs_attention";
            b.nextActionAt = null;
          } else {
            b.nextActionAt = new Date(now().getTime() + POST_RETRY_MS).toISOString();
          }
        });
        if (booking.status === "needs_attention") {
          await tellOps(booking, "withdraw-failed", "Could not withdraw an uncovered job", [
            "The cut off passed and the load could not be withdrawn after ten tries. It may have just been taken. The customer has NOT been refunded.",
            "Check the load and either confirm the driver or withdraw it and refund the customer by hand.",
          ]);
        }
        return booking;
      }
    }

    if (!booking.stripe.refundId) {
      try {
        const refund = await stripe.refund({ paymentIntent: booking.stripe.paymentIntent, ref });
        booking = await store.update(ref, (b) => {
          b.stripe.refundId = refund.id;
          b.stripe.refundedAt = now().toISOString();
          b.status = "refunded";
          b.nextActionAt = null;
          note(b, `Refunded ${formatPence(b.price.incVat)} in full`);
        });
      } catch (err) {
        booking = await store.update(ref, (b) => {
          b.status = "needs_attention";
          b.nextActionAt = null;
          note(b, `Refund failed: ${err.message}`);
        });
        await tellOps(booking, "refund-failed", "Refund failed on an uncovered job", [
          "The load was withdrawn but the automatic refund failed. Refund the customer in full from the Stripe dashboard now.",
          `Stripe said: ${err.message}`,
        ]);
        return booking;
      }
    }
    await tellCustomer(ref, "refunded", mails.customerRefundEmail);
    await tellOps(booking, "refunded", "Not covered: withdrawn and refunded", ["The job was not covered by the cut off. The load was withdrawn, the customer refunded in full and sent an apology."]);
    return store.get(ref);
  }

  /** One worker pass. Called every minute from server.js. */
  async function runDue() {
    const refs = await store.claimDue(now());
    for (const ref of refs) {
      try {
        await advance(ref);
      } catch (err) {
        log("advance failed", ref, err.message);
      }
    }
    return refs.length;
  }

  // ---------------------------------------------------------------- partner callbacks

  /** One partner callback. Deduped on the event id, which is the same on every retry. */
  async function handleHbCallback(payload, headerEventId = null) {
    const cb = readCallback(payload, headerEventId);
    if (cb.id && !(await store.markEvent("hb", cb.id))) return { handled: true, duplicate: true };
    try {
      return await applyCallback(cb);
    } catch (err) {
      // Let the partner retry it.
      if (cb.id) await store.forgetEvent("hb", cb.id).catch(() => {});
      throw err;
    }
  }

  async function applyCallback(cb) {
    let booking = cb.externalRef ? await store.get(cb.externalRef) : null;
    if (!booking && cb.loadId) booking = await store.findByLoad(cb.loadId);
    if (!booking) return { handled: false };
    const ref = booking.ref;

    if (cb.trackingUrl && cb.trackingUrl !== booking.tracking?.url) {
      booking = await store.update(ref, (b) => void (b.tracking = { url: cb.trackingUrl, at: now().toISOString() }));
    }
    if (cb.podUrl && cb.podUrl !== booking.podUrl) {
      booking = await store.update(ref, (b) => void (b.podUrl = cb.podUrl));
    }

    switch (cb.kind) {
      case "booked": {
        const tooLate = booking.status === "refunded" || Boolean(booking.stripe?.refundId) || Boolean(booking.cover?.withdrawnAt);
        if (tooLate) {
          await tellOps(booking, "booked-after-refund", "Driver booked after the customer was refunded", [
            "A driver took this load after it was withdrawn or refunded. Call the driver off, or contact the customer to rebook.",
          ]);
          return { handled: true };
        }
        await store.update(ref, (b) => {
          if (!["paid", "posted", "withdrawing", "needs_attention"].includes(b.status)) return false;
          b.status = "booked";
          b.nextActionAt = null;
          b.cover.bookedAt = now().toISOString();
          note(b, `Driver booked at ${formatPence(b.cover.currentPence)}`);
        });
        booking = await tellCustomer(ref, "booked", mails.customerBookedEmail);
        // The booked email carries our tracking page, so no separate tracking email is needed.
        if (booking?.sent?.booked) await store.update(ref, (b) => void (b.sent = { ...b.sent, tracking: b.sent.tracking || now().toISOString() }));
        return { handled: true };
      }
      case "collected": {
        await store.update(ref, (b) => {
          if (["delivered"].includes(b.status)) return false;
          b.status = "collected";
          b.nextActionAt = null;
          note(b, "Collected");
        });
        await tellCustomer(ref, "collected", mails.customerCollectedEmail);
        return { handled: true };
      }
      case "delivered": {
        await store.update(ref, (b) => {
          b.status = "delivered";
          b.nextActionAt = null;
          if (cb.receivedBy) b.receivedBy = cb.receivedBy;
          note(b, "Delivered");
        });
        booking = await tellCustomer(ref, "delivered", mails.customerDeliveredEmail);
        if (booking?.podUrl && booking.sent?.delivered) await store.update(ref, (b) => void (b.sent = { ...b.sent, pod: b.sent.pod || now().toISOString() }));
        return { handled: true };
      }
      case "pod": {
        if (booking.sent?.delivered && !booking.sent?.pod) await tellCustomer(ref, "pod", mails.customerPodEmail);
        return { handled: true };
      }
      case "tracking": {
        if (booking.sent?.booked && !booking.sent?.tracking) await tellCustomer(ref, "tracking", mails.customerTrackingEmail);
        return { handled: true };
      }
      case "expired": {
        // The collect now window passed with nobody on it: uncovered.
        if (!ACTIVE.has(booking.status)) return { handled: true };
        await store.update(ref, (b) => {
          b.cover.withdrawnAt = b.cover.withdrawnAt || now().toISOString();
          note(b, "Load expired on the board");
        });
        await giveUp(ref);
        return { handled: true };
      }
      case "cancelled": {
        if (["withdrawing", "refunded"].includes(booking.status) || booking.cover?.withdrawnAt) return { handled: true };
        const updated = await store.update(ref, (b) => {
          b.status = "needs_attention";
          b.nextActionAt = null;
          note(b, "Partner load cancelled");
        });
        await tellOps(updated, "cancelled", "Paid job cancelled on the partner side", [
          "The load for this paid job was cancelled on the partner side (for example the driver dropped out). The customer has not been told.",
          "Rebook it, or refund the customer in full and tell them.",
        ]);
        return { handled: true };
      }
      default:
        return { handled: true, ignored: true };
    }
  }

  // ---------------------------------------------------------------- customer page

  async function viewBooking(ref, token) {
    if (!checkViewToken(ref, token, secret)) return null;
    return store.get(ref);
  }

  /**
   * The signed POD, served through our domain. A file on the partner's API is
   * fetched with our key; anything else is a plain redirect.
   */
  async function podFor(ref, token) {
    const booking = await viewBooking(ref, token);
    if (!booking) return { status: 404, found: false };
    if (!booking.podUrl) return { status: 404, found: true };
    let target;
    try {
      target = new URL(booking.podUrl, config.booking.hbApiUrl || undefined);
    } catch {
      return { status: 404, found: true };
    }
    const partner = config.booking.hbApiUrl ? new URL(config.booking.hbApiUrl).origin : null;
    if (partner && target.origin === partner) {
      try {
        return { status: 200, file: await hb.fetchFile(target.href), ref };
      } catch {
        return { status: 502, found: true };
      }
    }
    return { status: 302, location: target.href };
  }

  const trackCache = new Map();

  /**
   * Our own tracking page, from the partner's tracking feed (held a minute,
   * so a customer refreshing does not hammer the partner). Falls back to the
   * partner's unbranded page if the feed fails.
   */
  async function trackingFor(ref, token) {
    const booking = await viewBooking(ref, token);
    if (!booking) return { status: 404 };
    if (!booking.cover?.loadId) return { status: 200, booking, tracking: null };
    const t = now().getTime();
    const held = trackCache.get(booking.cover.loadId);
    if (held && held.until > t) return { status: 200, booking, tracking: held.tracking };
    try {
      const tracking = await hb.tracking(booking.cover.loadId);
      trackCache.set(booking.cover.loadId, { tracking, until: t + 60_000 });
      if (trackCache.size > 500) for (const [k, v] of trackCache) if (v.until <= t) trackCache.delete(k);
      return { status: 200, booking, tracking };
    } catch (err) {
      log("tracking failed", ref, err.message);
      if (booking.tracking?.url) return { status: 302, location: booking.tracking.url };
      return { status: 200, booking, tracking: null };
    }
  }

  return {
    trackingFor,
    podFor,
    quotePrice,
    startBooking,
    handleStripeEvent,
    handleHbCallback,
    advance,
    runDue,
    viewBooking,
    links,
    _cache: cache,
  };
}

/** Customer words for each status. Never names the partner or the carrier. */
export function statusWords(status) {
  switch (status) {
    case "pending_payment":
    case "checkout_failed":
      return { title: "Waiting for payment", body: "This booking is not paid yet. If you closed the payment page, go back to the form and book again." };
    case "expired":
    case "payment_failed":
      return { title: "Payment not completed", body: "This booking was not paid, so nothing has been booked. Go back to the form to book again." };
    case "paid":
    case "posted":
    case "withdrawing":
    case "needs_attention":
      return { title: "Paid: arranging your driver", body: "We have your payment and we are arranging your driver. We will email you as soon as a driver is booked." };
    case "booked":
      return { title: "Driver booked", body: "A driver is booked for your job. We will email you when your goods are collected." };
    case "collected":
      return { title: "Collected", body: "Your goods have been collected and are on the way." };
    case "delivered":
      return { title: "Delivered", body: "Your goods have been delivered." };
    case "refunded":
      return { title: "Refunded", body: "We could not cover this job in time, so we cancelled it and refunded you in full. We are sorry." };
    default:
      return { title: "Booking", body: "We have your booking." };
  }
}
