import assert from "node:assert/strict";
import { test } from "node:test";
import { bookingReady, instantPriceReady, loadConfig } from "../config.js";
import {
  STANDARD_AREA,
  STANDARD_AREA_LOCATIONS,
  POSTCODES_BY_LOCATION,
  coverCap,
  coverPlan,
  customerPrice,
  inStandardArea,
  instantEligibility,
  roundUpTo50,
  suggestVehicle,
} from "../lib/pricing.js";
import { createBookingService, validateJob } from "../lib/booking.js";
import { createMemoryStore } from "../lib/store.js";
import { HbError, collectWindowFor, createHbClient, loadBody, signHbPayload, verifyHbSignature, readCallback } from "../lib/hb.js";
import { customerFromPence } from "../lib/prices.js";
import { createStripeClient, formEncode, signStripePayload, verifyStripeSignature } from "../lib/stripe.js";
import { signToken, verifyToken, viewToken, linkSecret } from "../lib/tokens.js";
import { ukInstant } from "../lib/time.js";
import { createApp } from "../server.js";

// Monday 7 Dec 2026, 10:00 in the UK (GMT in December).
const MORNING = new Date("2026-12-07T10:00:00Z");

function config(booking = {}, extra = {}) {
  return loadConfig({
    brandName: "Same Day Courier",
    siteUrl: "https://example.test",
    resendApiKey: "re_test",
    quote: { toEmail: "ops@example.test", fromEmail: "quotes@example.test" },
    booking: {
      hbApiUrl: "https://partner.example",
      hbApiKey: "hb_test",
      hbWebhookSecret: "whsec_hb",
      stripeSecretKey: "sk_test_x",
      stripeWebhookSecret: "whsec_stripe",
      databaseUrl: "postgres://memory",
      linkSecret: "link-secret",
      ...booking,
    },
    ...extra,
  });
}

const JOB = {
  collectionPostcode: "LE1 5XY",
  deliveryPostcode: "NG1 2AB",
  itemType: "small_parcel",
  weightBand: "up_to_10",
  vehicle: "small_van",
  whenNeeded: "asap",
};

const DETAILS = {
  name: "Alex Reed",
  email: "alex@example.com",
  phone: "07123456789",
  collectionAddress: "Unit 4, Mill Lane, Leicester",
  collectionContactName: "Sam",
  collectionContactPhone: "07111111111",
  deliveryAddress: "2 King Street, Nottingham",
  deliveryContactName: "Jo",
  deliveryContactPhone: "07222222222",
  goods: "Two boxes of brochures, about 15 kg",
  collectionRef: "PO-1",
  acceptTerms: true,
};

const BAND = { low: 3000, middle: 3600, high: 4321, distanceMiles: 28 };

function harness({ cfg = config(), band = BAND, priceFails = false, store = createMemoryStore(), clock = { now: new Date(MORNING) }, raiseError = null, withdrawError = null } = {}) {
  const calls = { price: [], post: [], raise: [], withdraw: [], refund: [], checkout: [], emails: [], tracking: [] };
  const hb = {
    async price(args) {
      calls.price.push(args);
      if (priceFails) throw new Error("down");
      return band;
    },
    async postLoad(booking, opts) {
      calls.post.push({ ref: booking.ref, bookNowPence: booking.cover.currentPence, body: loadBody(booking, opts) });
      return { loadId: "load_1", loadRef: "HB-1", bookNowPence: booking.cover.currentPence, trackingUrl: "https://partner.example/t/tok" };
    },
    async setBookNowPrice(loadId, pence, ceilingPence) {
      calls.raise.push({ loadId, pence, ceilingPence, at: clock.now.toISOString() });
      if (raiseError) throw raiseError;
      return { unchanged: false, bookNowPence: pence };
    },
    async withdrawLoad(loadId) {
      calls.withdraw.push(loadId);
      if (withdrawError) throw withdrawError;
      return { withdrawn: true };
    },
    async tracking(loadId) {
      calls.tracking.push(loadId);
      return { url: "https://partner.example/t/tok", unbranded: true, status: "IN_TRANSIT", steps: [{ label: "Booked", done: true, at: "2026-12-07T10:05:00.000Z" }, { label: "Collected", done: true, at: "2026-12-07T10:40:00.000Z" }, { label: "Delivered", done: false, at: null }], eta: "About 11:30", etaAt: "2026-12-07T11:30:00.000Z", live: null };
    },
    async fetchFile() {
      return { type: "application/pdf", body: Buffer.from("%PDF") };
    },
  };
  const stripe = {
    async createCheckoutSession(args) {
      calls.checkout.push(args);
      return { id: `cs_${args.booking.ref}`, url: `https://checkout.stripe.test/${args.booking.ref}` };
    },
    async refund(args) {
      calls.refund.push(args);
      return { id: "re_1" };
    },
  };
  const sendEmail = async (payload) => {
    calls.emails.push(payload);
    return { ok: true, id: `em_${calls.emails.length}` };
  };
  const service = createBookingService({ config: cfg, store, hb, stripe, sendEmail, now: () => new Date(clock.now), log: () => {} });
  return { service, calls, store, clock, cfg };
}

async function priced(h, job = JOB) {
  const out = await h.service.quotePrice(job);
  assert.equal(out.status, 200);
  assert.equal(out.body.instant, true, JSON.stringify(out.body));
  return out.body;
}

async function paidBooking(h, job = JOB) {
  const price = await priced(h, job);
  const started = await h.service.startBooking({ ...job, ...DETAILS, priceToken: price.token });
  assert.equal(started.status, 200, JSON.stringify(started.body));
  const ref = started.body.ref;
  await h.service.handleStripeEvent({
    type: "checkout.session.completed",
    data: { object: { id: `cs_${ref}`, client_reference_id: ref, payment_status: "paid", payment_intent: "pi_1", amount_total: price.price.incVat } },
  });
  return { ref, price };
}

function minutes(h, n) {
  h.clock.now = new Date(h.clock.now.getTime() + n * 60_000);
}

// ------------------------------------------------------------------ area and rules

test("standard area comes from the East Midlands towns in the locations data", () => {
  assert.ok(STANDARD_AREA_LOCATIONS.includes("leicester"));
  assert.ok(!STANDARD_AREA_LOCATIONS.includes("birmingham"));
  for (const slug of STANDARD_AREA_LOCATIONS) assert.ok(POSTCODES_BY_LOCATION[slug], `postcodes for ${slug}`);
  for (const code of ["LE", "NG", "DE", "NN", "LN", "S41"]) assert.ok(STANDARD_AREA.includes(code), code);
  assert.equal(inStandardArea("LE1 5XY"), true);
  assert.equal(inStandardArea("ng7 2rd"), true);
  assert.equal(inStandardArea("S41 7AA"), true);
  assert.equal(inStandardArea("S1 2AB"), false, "Sheffield is not Chesterfield");
  assert.equal(inStandardArea("B1 1AA"), false);
  assert.equal(inStandardArea("CV1 2AA"), false);
});

test("instant price only for vans, in the area, before the same day cut off", () => {
  const cfg = config();
  assert.equal(instantEligibility(JOB, cfg, MORNING).instant, true);
  assert.equal(instantEligibility({ ...JOB, vehicle: "luton" }, cfg, MORNING).reason, "vehicle");
  assert.equal(instantEligibility({ ...JOB, collectionPostcode: "B1 1AA" }, cfg, MORNING).reason, "area");
  assert.equal(instantEligibility({ ...JOB, deliveryPostcode: "EC1A 1BB" }, cfg, MORNING).instant, true, "any delivery postcode");

  const late = new Date("2026-12-07T14:00:00Z");
  const after = instantEligibility(JOB, cfg, late);
  assert.equal(after.reason, "after_cutoff");
  assert.equal(after.nextDay, "2026-12-08");
  assert.equal(instantEligibility({ ...JOB, whenNeeded: "scheduled", whenDate: "2026-12-08" }, cfg, late).instant, true, "next day after the cut off");
  assert.equal(instantEligibility({ ...JOB, whenNeeded: "scheduled", whenDate: "2026-12-07" }, cfg, late).reason, "after_cutoff");

  const early = config({ sameDayCutoff: "11:00" });
  assert.equal(instantEligibility(JOB, early, new Date("2026-12-07T11:00:00Z")).reason, "after_cutoff", "cut off from config");

  assert.equal(instantEligibility({ ...JOB, whenNeeded: "today_by", whenTime: "12:00" }, cfg, MORNING).reason, "too_soon");
  assert.equal(instantEligibility({ ...JOB, whenNeeded: "today_by", whenTime: "16:00" }, cfg, MORNING).instant, true);
  assert.equal(instantEligibility({ ...JOB, whenNeeded: "scheduled", whenDate: "2027-03-01" }, cfg, MORNING).reason, "too_far");
});

test("cut off follows UK time across the clock change", () => {
  const summer = new Date("2026-07-01T13:30:00Z"); // 14:30 BST
  assert.equal(instantEligibility(JOB, config(), summer).reason, "after_cutoff");
  assert.equal(ukInstant("2026-07-02", 7 * 60).toISOString(), "2026-07-02T06:00:00.000Z");
  assert.equal(ukInstant("2026-12-08", 7 * 60).toISOString(), "2026-12-08T07:00:00.000Z");
});

test("not sure picks a vehicle; pallets and house items go to a Luton", () => {
  assert.equal(suggestVehicle("documents", "up_to_10"), "small_van");
  assert.equal(suggestVehicle("large_parcel", "10_25"), "swb");
  assert.equal(suggestVehicle("small_parcel", "50_100"), "lwb");
  assert.equal(suggestVehicle("pallet", "over_100"), "luton");
  const parsed = validateJob({ ...JOB, vehicle: "not_sure", itemType: "house_item" }, "2026-12-07");
  assert.equal(parsed.job.vehicle, "luton");
});

// ------------------------------------------------------------------ money

test("customer price is high x 1.25 rounded up to the next 50p, VAT at 20%", () => {
  assert.equal(roundUpTo50(5000), 5000);
  assert.equal(roundUpTo50(5001), 5050);
  assert.equal(roundUpTo50(5401.25), 5450);
  const cfg = config();
  assert.deepEqual(customerPrice(4000, cfg), { exVat: 5000, vat: 1000, incVat: 6000 });
  assert.deepEqual(customerPrice(4321, cfg), { exVat: 5450, vat: 1090, incVat: 6540 });
  assert.deepEqual(customerPrice(1, cfg), { exVat: 50, vat: 10, incVat: 60 });
});

test("cover cap keeps a 10% margin on the price excl VAT", () => {
  assert.equal(coverCap(5450, config()), 4905);
  assert.equal(coverCap(5000, config()), 4500);
});

test("same day plan: three raises from 20 minutes, alert before the last, withdraw at 90", () => {
  const start = "2026-12-07T10:00:00.000Z";
  const plan = coverPlan({ startAt: start, sameDay: true, collectDate: "2026-12-07", middle: 3600, cap: 4905, config: config() });
  assert.equal(plan.initial, 3600);
  const raises = plan.actions.filter((a) => a.kind === "raise");
  assert.deepEqual(raises.map((r) => r.at), ["2026-12-07T10:20:00.000Z", "2026-12-07T10:40:00.000Z", "2026-12-07T11:00:00.000Z"]);
  assert.deepEqual(raises.map((r) => r.pence), [4000, 4450, 4905]);
  for (const r of raises) assert.ok(r.pence <= 4905);
  const alert = plan.actions.find((a) => a.kind === "alert");
  assert.ok(alert.at < raises[2].at && alert.at > raises[1].at, "alert before the last step");
  assert.equal(plan.actions.at(-1).kind, "withdraw");
  assert.equal(plan.actions.at(-1).at, "2026-12-07T11:30:00.000Z");
});

test("plan never exceeds the cap, even when the middle of the band is above it", () => {
  const plan = coverPlan({ startAt: MORNING, sameDay: true, middle: 6000, cap: 4500, config: config() });
  assert.equal(plan.initial, 4500);
  assert.equal(plan.actions.filter((a) => a.kind === "raise").length, 0);
  assert.deepEqual(plan.actions.map((a) => a.kind), ["alert", "withdraw"]);
});

test("scheduled plan is squeezed so it ends by 07:00 on the collection day", () => {
  const start = new Date("2026-12-07T23:00:00Z");
  const plan = coverPlan({ startAt: start, sameDay: false, collectDate: "2026-12-08", middle: 3000, cap: 4000, config: config() });
  const withdraw = plan.actions.at(-1);
  assert.equal(withdraw.at, "2026-12-08T07:00:00.000Z");
  const relaxed = coverPlan({ startAt: MORNING, sameDay: false, collectDate: "2026-12-10", middle: 3000, cap: 4000, config: config() });
  assert.equal(relaxed.actions.at(-1).at, "2026-12-07T18:00:00.000Z", "8 hours when there is time");
});

// ------------------------------------------------------------------ price endpoint

test("price is cached per route, vehicle and when bucket", async () => {
  const h = harness();
  const a = await priced(h);
  assert.equal(a.display.incVat, "£65.40");
  assert.equal(a.display.exVat, "£54.50");
  assert.equal(a.bookable, true);
  await priced(h);
  assert.equal(h.calls.price.length, 1, "second ask is served from the cache");
  assert.deepEqual(h.calls.price[0], { from: "LE1 5XY", to: "NG1 2AB", vehicle: "small_van", when: "now" });
  minutes(h, 29);
  await priced(h);
  assert.equal(h.calls.price.length, 1, "still cached at 29 minutes");
  await priced(h, { ...JOB, vehicle: "swb" });
  assert.equal(h.calls.price.length, 2, "another vehicle is another price");
  minutes(h, 2);
  await priced(h);
  assert.equal(h.calls.price.length, 3, "expired after 30 minutes");
});

test("outside the rules or with the partner down, the customer gets the emailed quote path", async () => {
  const h = harness({ priceFails: true });
  const down = await h.service.quotePrice(JOB);
  assert.equal(down.body.instant, false);
  assert.equal(down.body.reason, "unavailable");
  assert.match(down.body.message, /within 15 minutes/);

  const luton = await harness().service.quotePrice({ ...JOB, vehicle: "luton" });
  assert.equal(luton.body.reason, "vehicle");
  assert.match(luton.body.message, /within 15 minutes/);

  const off = await harness({ cfg: config({ hbApiUrl: "", hbApiKey: "" }) }).service.quotePrice(JOB);
  assert.equal(off.body.reason, "off");

  const late = harness({ clock: { now: new Date("2026-12-07T15:00:00Z") } });
  const after = await late.service.quotePrice(JOB);
  assert.equal(after.body.reason, "after_cutoff");
  assert.equal(after.body.nextDay, "2026-12-08");
  assert.match(after.body.message, /close at 2pm/);
  assert.equal(late.calls.price.length, 0, "no partner call when the rules say no");
});

test("booking is hidden unless every key is set", async () => {
  assert.equal(bookingReady(config()), true);
  assert.equal(bookingReady(config({ stripeSecretKey: "" })), false);
  assert.equal(bookingReady(config({ stripeWebhookSecret: "" })), false);
  assert.equal(bookingReady(config({ databaseUrl: "" })), false);
  assert.equal(bookingReady(config({ hbWebhookSecret: "" })), false);
  assert.equal(instantPriceReady(config({ stripeSecretKey: "" })), true, "price works without Stripe");

  const h = harness({ cfg: config({ stripeSecretKey: "" }) });
  const price = await priced(h);
  assert.equal(price.bookable, false);
  const out = await h.service.startBooking({ ...JOB, ...DETAILS, priceToken: price.token });
  assert.equal(out.status, 503);
});

test("price tokens cannot be edited or reused for another job", () => {
  const token = signToken({ ex: 100, exp: MORNING.getTime() + 1000 }, "s");
  assert.equal(verifyToken(token, "s", MORNING).ex, 100);
  assert.equal(verifyToken(token, "other", MORNING), null);
  assert.equal(verifyToken(token.replace(/^./, "x"), "s", MORNING), null);
  assert.equal(verifyToken(token, "s", new Date(MORNING.getTime() + 2000)), null, "expired");
});

// ------------------------------------------------------------------ booking flow

test("book at this price opens Stripe Checkout for exactly the price shown", async () => {
  const h = harness();
  const price = await priced(h);
  const missing = await h.service.startBooking({ ...JOB, priceToken: price.token, acceptTerms: false });
  assert.equal(missing.status, 400);
  for (const key of ["collectionAddress", "deliveryContactPhone", "goods", "acceptTerms", "name"]) assert.ok(missing.body.errors[key], key);

  const changed = await h.service.startBooking({ ...JOB, deliveryPostcode: "DE1 1AA", ...DETAILS, priceToken: price.token });
  assert.equal(changed.status, 409, "token is for another job");
  const forged = await h.service.startBooking({ ...JOB, ...DETAILS, priceToken: `${price.token}x` });
  assert.equal(forged.status, 409);

  const ok = await h.service.startBooking({ ...JOB, ...DETAILS, priceToken: price.token });
  assert.equal(ok.status, 200);
  assert.match(ok.body.url, /^https:\/\/checkout\.stripe\.test\//);
  const booking = await h.store.get(ok.body.ref);
  assert.equal(booking.status, "pending_payment");
  assert.equal(booking.price.incVat, 6540);
  assert.equal(booking.price.middle, 3600);
  assert.equal(booking.stripe.sessionId, `cs_${ok.body.ref}`);
  assert.equal(h.calls.checkout[0].booking.price.incVat, 6540);
  assert.equal(h.calls.post.length, 0, "nothing posted before payment");
});

test("Stripe client asks for 3D Secure and the exact amount", async () => {
  const requests = [];
  const fetchImpl = async (url, init) => {
    requests.push({ url, init, body: new URLSearchParams(init.body) });
    return new Response(JSON.stringify({ id: "cs_1", url: "https://checkout.stripe.com/x" }), { status: 200 });
  };
  const stripe = createStripeClient({ secretKey: "sk_test_x", fetchImpl });
  const booking = { ref: "SDC-ABC234", job: JOB, details: DETAILS, price: { incVat: 6540 } };
  await stripe.createCheckoutSession({ booking, brandName: "Same Day Courier", siteUrl: "https://example.test", viewToken: "vt" });
  const { url, init, body } = requests[0];
  assert.equal(url, "https://api.stripe.com/v1/checkout/sessions");
  assert.equal(init.headers.Authorization, "Bearer sk_test_x");
  assert.equal(init.headers["Idempotency-Key"], "sdc-checkout/SDC-ABC234");
  assert.equal(body.get("payment_method_options[card][request_three_d_secure]"), "any");
  assert.equal(body.get("line_items[0][price_data][unit_amount]"), "6540");
  assert.equal(body.get("line_items[0][price_data][currency]"), "gbp");
  assert.equal(body.get("client_reference_id"), "SDC-ABC234");
  assert.equal(body.get("mode"), "payment");
  assert.equal(body.get("payment_method_types[0]"), null, "dynamic methods, so Pay by Bank works once enabled");
  assert.doesNotMatch(init.body, /haulage/i);

  await stripe.refund({ paymentIntent: "pi_1", ref: "SDC-ABC234" });
  assert.equal(requests[1].url, "https://api.stripe.com/v1/refunds");
  assert.equal(requests[1].body.get("payment_intent"), "pi_1");
  assert.equal(requests[1].init.headers["Idempotency-Key"], "sdc-refund/SDC-ABC234");
  assert.equal(formEncode({ a: { b: [1, { c: 2 }] } }).toString(), "a%5Bb%5D%5B0%5D=1&a%5Bb%5D%5B1%5D%5Bc%5D=2");
});

test("payment confirms the booking, emails both, and posts at the middle of the band", async () => {
  const h = harness();
  const { ref } = await paidBooking(h);
  const booking = await h.store.get(ref);
  assert.equal(booking.status, "posted");
  assert.equal(booking.cover.cap, 4905);
  assert.equal(h.calls.post.length, 1);
  const body = h.calls.post[0].body;
  assert.equal(body.bookNowPence, 3600);
  assert.equal(body.pricingMode, "BOOK_NOW");
  assert.equal(body.externalRef, ref);
  assert.equal(body.vehicleClass, "SMALL_VAN");
  assert.equal(body.collectWithinMins, 120, "collect now window outlasts the 90 minute refund cut off");
  assert.equal(body.unbrandedTracking, true);
  assert.equal(body.paperwork.showCarrierName, false);
  assert.deepEqual(body.paperwork.collect, { lines: ["Unit 4", "Mill Lane", "Leicester"], contact: "Sam", phone: "07111111111" });
  assert.equal(body.paperwork.drops[0].contact, "Jo");
  assert.equal(body.paperwork.goods[0].description, "Two boxes of brochures, about 15 kg");
  assert.equal(body.paperwork.grossWeightKg, 10);
  assert.ok(body.podInstructions);
  assert.doesNotMatch(body.notes || "", /Mill Lane|07111/, "nothing private on the open board");
  assert.equal(body.collectDate, "2026-12-07");
  assert.equal(body.collectionRef, "PO-1");

  const toCustomer = h.calls.emails.filter((e) => e.to === "alex@example.com");
  const toOps = h.calls.emails.filter((e) => Array.isArray(e.to) && e.to.includes("ops@example.test"));
  assert.equal(toCustomer.length, 1);
  assert.match(toCustomer[0].subject, /confirmed/);
  assert.match(toCustomer[0].from, /^Same Day Courier </);
  assert.equal(toOps.length, 1);
  assert.match(toOps[0].subject, /New paid booking/);

  // Stripe retries the same event: nothing happens twice.
  await h.service.handleStripeEvent({
    type: "checkout.session.completed",
    data: { object: { id: `cs_${ref}`, client_reference_id: ref, payment_status: "paid", payment_intent: "pi_1", amount_total: 6540 } },
  });
  assert.equal(h.calls.post.length, 1);
  assert.equal(h.calls.emails.length, 2);
});

test("an unpaid completed session waits; a wrong amount is held for a person", async () => {
  const h = harness();
  const price = await priced(h);
  const started = await h.service.startBooking({ ...JOB, ...DETAILS, priceToken: price.token });
  const ref = started.body.ref;
  await h.service.handleStripeEvent({ type: "checkout.session.completed", data: { object: { client_reference_id: ref, payment_status: "unpaid" } } });
  assert.equal((await h.store.get(ref)).status, "pending_payment");
  await h.service.handleStripeEvent({
    type: "checkout.session.async_payment_succeeded",
    data: { object: { client_reference_id: ref, payment_status: "paid", payment_intent: "pi_2", amount_total: 100 } },
  });
  assert.equal((await h.store.get(ref)).status, "needs_attention");
  assert.equal(h.calls.post.length, 0);
});

// ------------------------------------------------------------------ escalation

test("escalation raises the book now price in steps, alerts before the last, never above the cap", async () => {
  const h = harness();
  const { ref } = await paidBooking(h);
  minutes(h, 19);
  await h.service.runDue();
  assert.equal(h.calls.raise.length, 0, "nothing before 20 minutes");
  minutes(h, 1);
  await h.service.runDue();
  assert.deepEqual(h.calls.raise.map((r) => r.pence), [4000]);
  minutes(h, 20);
  await h.service.runDue();
  assert.deepEqual(h.calls.raise.map((r) => r.pence), [4000, 4450]);
  const before = h.calls.emails.length;
  minutes(h, 10);
  await h.service.runDue();
  const alert = h.calls.emails.slice(before).find((e) => /last price step/.test(e.subject));
  assert.ok(alert, "inbox alerted before the last step");
  assert.deepEqual(alert.to, ["ops@example.test"]);
  minutes(h, 10);
  await h.service.runDue();
  assert.deepEqual(h.calls.raise.map((r) => r.pence), [4000, 4450, 4905]);
  for (const r of h.calls.raise) assert.ok(r.pence <= Math.floor(5450 * 0.9));
  const booking = await h.store.get(ref);
  assert.equal(booking.cover.currentPence, 4905);
  assert.equal(booking.status, "posted");
});

test("uncovered by the cut off: withdrawn, refunded in full, customer gets an apology", async () => {
  const h = harness();
  const { ref } = await paidBooking(h);
  minutes(h, 89);
  await h.service.runDue();
  assert.equal(h.calls.withdraw.length, 0);
  minutes(h, 1);
  await h.service.runDue();
  assert.deepEqual(h.calls.withdraw, ["load_1"]);
  assert.equal(h.calls.refund.length, 1);
  assert.equal(h.calls.refund[0].paymentIntent, "pi_1");
  const booking = await h.store.get(ref);
  assert.equal(booking.status, "refunded");
  assert.equal(booking.nextActionAt, null);
  const sorry = h.calls.emails.find((e) => e.to === "alex@example.com" && /refund/i.test(e.subject));
  assert.ok(sorry);
  assert.match(sorry.text, /refunded the full £65\.40/);
  assert.doesNotMatch(sorry.text + sorry.html, /haulage|load exchange/i);
  minutes(h, 10);
  await h.service.runDue();
  assert.equal(h.calls.refund.length, 1, "refunds once");
});

test("the plan survives a restart: a new service on the same store carries on", async () => {
  const store = createMemoryStore();
  const clock = { now: new Date(MORNING) };
  const first = harness({ store, clock });
  const { ref } = await paidBooking(first);
  clock.now = new Date(MORNING.getTime() + 41 * 60_000);
  const second = harness({ store, clock });
  await second.service.runDue();
  assert.deepEqual(second.calls.raise.map((r) => r.pence), [4000, 4450], "catches up on missed steps in order");
  assert.equal((await store.get(ref)).cover.index, 2);
});

test("posting failures retry every minute and alert the inbox on the third", async () => {
  const h = harness();
  let fails = 3;
  const real = h.service;
  const hbFlaky = {
    async price() {
      return BAND;
    },
    async postLoad() {
      if (fails-- > 0) throw new Error("503");
      return { loadId: "load_9", loadRef: "HB-9", trackingUrl: null };
    },
    async setBookNowPrice() {},
    async withdrawLoad() {},
  };
  const emails = [];
  const service = createBookingService({
    config: h.cfg,
    store: h.store,
    hb: hbFlaky,
    stripe: { createCheckoutSession: async ({ booking }) => ({ id: `cs_${booking.ref}`, url: "u" }), refund: async () => ({ id: "re" }) },
    sendEmail: async (p) => (emails.push(p), { ok: true }),
    now: () => new Date(h.clock.now),
    log: () => {},
  });
  void real;
  const price = (await service.quotePrice(JOB)).body;
  const ref = (await service.startBooking({ ...JOB, ...DETAILS, priceToken: price.token })).body.ref;
  await service.handleStripeEvent({ type: "checkout.session.completed", data: { object: { client_reference_id: ref, payment_status: "paid", payment_intent: "pi", amount_total: 6540 } } });
  assert.equal((await h.store.get(ref)).status, "paid");
  for (let i = 0; i < 3; i += 1) {
    minutes(h, 1);
    await service.runDue();
  }
  const booking = await h.store.get(ref);
  assert.equal(booking.status, "posted");
  assert.equal(booking.cover.loadId, "load_9");
  assert.ok(emails.some((e) => /could not be posted/.test(e.subject)));
});

// ------------------------------------------------------------------ partner callbacks over HTTP

async function startServer(h) {
  const app = createApp({ config: h.cfg, booking: h.service });
  await new Promise((resolve) => app.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${app.address().port}`;
  return { base, close: () => new Promise((r) => app.close(r)) };
}

function hbPost(base, payload, secret = "whsec_hb") {
  const body = JSON.stringify(payload);
  const t = Math.floor(Date.now() / 1000);
  return fetch(`${base}/api/hb/webhook`, {
    method: "POST",
    headers: { "content-type": "application/json", "hb-signature": `t=${t},v1=${signHbPayload(secret, t, body)}` },
    body,
  });
}

test("Stripe webhook route checks the signature before doing anything", async () => {
  const h = harness();
  const price = await priced(h);
  const ref = (await h.service.startBooking({ ...JOB, ...DETAILS, priceToken: price.token })).body.ref;
  const server = await startServer(h);
  try {
    const event = JSON.stringify({
      type: "checkout.session.completed",
      data: { object: { id: `cs_${ref}`, client_reference_id: ref, payment_status: "paid", payment_intent: "pi_1", amount_total: 6540 } },
    });
    const bad = await fetch(`${server.base}/api/stripe/webhook`, { method: "POST", headers: { "stripe-signature": "t=1,v1=00" }, body: event });
    assert.equal(bad.status, 400);
    assert.equal((await h.store.get(ref)).status, "pending_payment");
    const t = Math.floor(Date.now() / 1000);
    const good = await fetch(`${server.base}/api/stripe/webhook`, {
      method: "POST",
      headers: { "stripe-signature": signStripePayload("whsec_stripe", t, event) },
      body: event,
    });
    assert.equal(good.status, 200);
    assert.equal((await h.store.get(ref)).status, "posted");
  } finally {
    await server.close();
  }
  assert.equal(verifyStripeSignature("s", signStripePayload("s", 1000, "{}"), "{}", 1000), true);
  assert.equal(verifyStripeSignature("s", signStripePayload("s", 1000, "{}"), "{}", 2000), false, "too old");
});

test("partner callbacks email the customer as the courier brand at booked, collected and delivered", async () => {
  const h = harness();
  const { ref } = await paidBooking(h);
  const server = await startServer(h);
  try {
    const forged = await hbPost(server.base, { event: "load.booked", data: { loadId: "load_1", externalRef: ref } }, "wrong");
    assert.equal(forged.status, 400);
    assert.equal((await h.store.get(ref)).status, "posted");

    const booked = await hbPost(server.base, { id: "evt_1", event: "load.booked", data: { loadId: "load_1", externalRef: ref, trackingUrl: "https://partner.example/t/abc" } });
    assert.equal(booked.status, 200);
    let booking = await h.store.get(ref);
    assert.equal(booking.status, "booked");
    assert.equal(booking.nextActionAt, null, "escalation stops once booked");
    const bookedMail = h.calls.emails.find((e) => e.to === "alex@example.com" && /Driver booked/.test(e.subject));
    const trackLink = `https://example.test/booking/${ref}/track?t=${viewToken(ref, linkSecret(h.cfg))}`;
    assert.ok(bookedMail.html.includes(trackLink), "tracking link is our own page");
    assert.doesNotMatch(bookedMail.html, /partner\.example/);

    // Our own tracking page, drawn from the partner feed, naming nobody.
    const track = await fetch(`${server.base}/booking/${ref}/track?t=${viewToken(ref, linkSecret(h.cfg))}`);
    assert.equal(track.status, 200);
    const trackHtml = await track.text();
    assert.match(trackHtml, /Collected/);
    assert.match(trackHtml, /Expected delivery/);
    assert.doesNotMatch(trackHtml, /partner\.example|haulage/i);
    await fetch(`${server.base}/booking/${ref}/track?t=${viewToken(ref, linkSecret(h.cfg))}`);
    assert.equal(h.calls.tracking.length, 1, "feed held a minute");
    assert.equal((await fetch(`${server.base}/booking/${ref}/track?t=bad`)).status, 404);

    // The same event id again (a partner retry) does nothing.
    const before = h.calls.emails.length;
    await hbPost(server.base, { id: "evt_1", event: "load.booked", data: { loadId: "load_1", externalRef: ref } });
    assert.equal(h.calls.emails.length, before);

    minutes(h, 30);
    await h.service.runDue();
    assert.equal(h.calls.raise.length, 0, "no price rise after booking");

    await hbPost(server.base, { event: "load.collected", data: { loadId: "load_1", externalRef: ref } });
    assert.ok(h.calls.emails.find((e) => e.to === "alex@example.com" && /Collected/.test(e.subject)));

    await hbPost(server.base, { event: "load.delivered", data: { loadId: "load_1", externalRef: ref, podDocumentUrl: "https://partner.example/api/v1/loads/load_1/pod", receivedBy: "J Smith" } });
    booking = await h.store.get(ref);
    assert.equal(booking.status, "delivered");
    const delivered = h.calls.emails.find((e) => e.to === "alex@example.com" && /Delivered/.test(e.subject));
    const podLink = `https://example.test/booking/${ref}/pod?t=${viewToken(ref, linkSecret(h.cfg))}`;
    assert.ok(delivered.html.includes(podLink.replace(/&/g, "&amp;")), "POD link stays on our domain");
    assert.doesNotMatch(delivered.html, /partner\.example/);

    // Repeat callbacks do not repeat emails.
    const count = h.calls.emails.length;
    await hbPost(server.base, { event: "load.delivered", data: { loadId: "load_1", externalRef: ref } });
    assert.equal(h.calls.emails.length, count);

    // The POD route serves the file through us with the view token only.
    const pod = await fetch(`${server.base}/booking/${ref}/pod?t=${viewToken(ref, linkSecret(h.cfg))}`);
    assert.equal(pod.status, 200);
    const noPod = await fetch(`${server.base}/booking/${ref}/pod?t=nope`);
    assert.equal(noPod.status, 404);

    for (const mail of h.calls.emails.filter((e) => e.to === "alex@example.com")) {
      assert.doesNotMatch(`${mail.subject} ${mail.text} ${mail.html}`, /haulage|HB-1|load exchange|carrier/i);
      assert.doesNotMatch(`${mail.subject} ${mail.text} ${mail.html}`, new RegExp(String.fromCharCode(0x2014)), "no em dashes");
    }
  } finally {
    await server.close();
  }
});

test("tracking.available adds no second email; a POD that arrives later gets one, once", async () => {
  const h = harness();
  const { ref } = await paidBooking(h);
  await h.service.handleHbCallback({ event: "load.booked", data: { externalRef: ref } });
  await h.service.handleHbCallback({ id: "evt_t", event: "tracking.available", data: { externalRef: ref, trackingUrl: "https://partner.example/t/x" } });
  assert.equal(h.calls.emails.filter((e) => /^Track /.test(e.subject)).length, 0, "the booked email already carried our tracking page");
  await h.service.handleHbCallback({ event: "load.delivered", data: { externalRef: ref } });
  await h.service.handleHbCallback({ event: "document.added", data: { loadId: "load_1", kind: "POD", url: "https://partner.example/f/1" } });
  assert.equal(h.calls.emails.filter((e) => /^Proof of delivery/.test(e.subject)).length, 1);
});

test("a cancellation on the partner side alerts the inbox and leaves the customer alone", async () => {
  const h = harness();
  const { ref } = await paidBooking(h);
  await h.service.handleHbCallback({ event: "load.booked", data: { externalRef: ref } });
  const before = h.calls.emails.length;
  await h.service.handleHbCallback({ event: "load.cancelled", data: { externalRef: ref } });
  const after = h.calls.emails.slice(before);
  assert.equal((await h.store.get(ref)).status, "needs_attention");
  assert.equal(after.length, 1);
  assert.deepEqual(after[0].to, ["ops@example.test"]);
});

test("a driver booking after the refund alerts the inbox", async () => {
  const h = harness();
  const { ref } = await paidBooking(h);
  minutes(h, 90);
  await h.service.runDue();
  await h.service.handleHbCallback({ event: "load.booked", data: { externalRef: ref } });
  assert.equal((await h.store.get(ref)).status, "refunded");
  assert.ok(h.calls.emails.some((e) => /after the customer was refunded/.test(e.subject)));
});

test("partner signature check and callback reading", () => {
  const body = JSON.stringify({ event: "load.booked" });
  const t = 1_800_000_000;
  const header = `t=${t},v1=${signHbPayload("s", t, body)}`;
  assert.equal(verifyHbSignature("s", header, body, t + 10), true);
  assert.equal(verifyHbSignature("s", header, body, t + 301), false, "replay window");
  assert.equal(verifyHbSignature("s", header, `${body} `, t), false, "body changed");
  assert.equal(verifyHbSignature("", header, body, t), false, "no secret, no trust");
  assert.equal(readCallback({ event: "document.added", data: { kind: "POD", url: "u" } }).kind, "pod");
  assert.equal(readCallback({ event: "load.confirmed", data: {} }).kind, "delivered");
});

test("partner adapter speaks the live contract", async () => {
  const seen = [];
  const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  let next = null;
  const fetchImpl = async (url, init) => {
    seen.push({ url, init });
    if (next) {
      const r = next;
      next = null;
      return r;
    }
    if (url.includes("/api/v1/price?")) return reply(200, { price: { currency: "GBP", lowPence: 7000, middlePence: 9000, highPence: 11000, miles: 96, estimated: false, vehicleClass: "LWB_VAN" } });
    if (url.endsWith("/api/v1/loads")) return reply(201, { load: { id: "L1", ref: "R1", bookNowPence: 9000, trackingUrl: "https://partner.example/t/x" } });
    if (url.endsWith("/tracking")) return reply(200, { tracking: { url: "u", steps: [] } });
    return reply(200, { load: { bookNowPence: 9500 }, previousPence: 9000 });
  };
  const hb = createHbClient({ apiUrl: "https://partner.example/", apiKey: "hb_test_k", fetchImpl });

  assert.deepEqual(await hb.price({ from: "LE1 1AA", to: "M1 2AB", vehicle: "lwb", when: "now" }), { low: 7000, middle: 9000, high: 11000, distanceMiles: 96 });
  const priceUrl = new URL(seen[0].url);
  assert.equal(seen[0].init.method, "GET");
  assert.equal(priceUrl.origin + priceUrl.pathname, "https://partner.example/api/v1/price");
  assert.equal(priceUrl.searchParams.get("from"), "LE1 1AA");
  assert.equal(priceUrl.searchParams.get("vehicleClass"), "LWB_VAN");
  assert.equal(priceUrl.searchParams.get("when"), "now");
  assert.equal(seen[0].init.headers.Authorization, "Bearer hb_test_k");

  const booking = { ref: "SDC-ABC234", job: JOB, details: DETAILS, plan: { sameDay: true, collectDate: "2026-12-07" }, cover: { currentPence: 9000 } };
  assert.deepEqual(await hb.postLoad(booking, { collectWithinMins: 120 }), { loadId: "L1", loadRef: "R1", bookNowPence: 9000, trackingUrl: "https://partner.example/t/x" });
  assert.equal(seen[1].init.headers["Idempotency-Key"], "sdc-booking/SDC-ABC234");
  assert.equal(JSON.parse(seen[1].init.body).pricingMode, "BOOK_NOW");

  await hb.setBookNowPrice("L1", 9500, 12000);
  assert.equal(seen[2].init.method, "POST");
  assert.match(seen[2].url, /\/api\/v1\/loads\/L1\/price$/);
  assert.deepEqual(JSON.parse(seen[2].init.body), { bookNowPence: 9500, ceilingPence: 12000 });

  next = reply(409, { error: "x", code: "booked", status: "BOOKED" });
  await assert.rejects(hb.setBookNowPrice("L1", 9600, 12000), (e) => e instanceof HbError && e.code === "booked");

  assert.deepEqual(await hb.withdrawLoad("L1", "Not covered"), { withdrawn: true, already: false });
  assert.equal(seen[4].init.method, "DELETE");
  assert.equal(new URL(seen[4].url).searchParams.get("reason"), "Not covered");
  next = reply(409, { code: "booked", status: "EXPIRED" });
  assert.deepEqual(await hb.withdrawLoad("L1"), { withdrawn: true, already: true }, "an expired load is already off");
  next = reply(409, { code: "booked", status: "IN_TRANSIT" });
  await assert.rejects(hb.withdrawLoad("L1"), (e) => e.code === "booked");

  assert.deepEqual(await hb.tracking("L1"), { url: "u", steps: [] });
  next = new Response(JSON.stringify({ error: "Too many requests." }), { status: 429, headers: { "retry-after": "12" } });
  await assert.rejects(hb.price({ from: "a", to: "b", vehicle: "swb" }), (e) => e.status === 429 && e.retryAfter === 12);
  next = reply(200, { price: { lowPence: 5, middlePence: 4, highPence: 0 } });
  await assert.rejects(hb.price({ from: "a", to: "b", vehicle: "swb" }));
  assert.equal(collectWindowFor(90), 120);
  assert.equal(collectWindowFor(120), 180);
  assert.equal(collectWindowFor(500), 180);
  assert.equal(readCallback({ id: "evt_9", event: "load.expired", data: {} }).kind, "expired");
  assert.equal(readCallback({ event: "load.delivered", data: { podDocumentUrl: "p" } }, "evt_h").id, "evt_h");
});

test("price steps carry the ceiling; a carrier taking it mid step or an expired load are handled", async () => {
  const h = harness();
  await paidBooking(h);
  minutes(h, 20);
  await h.service.runDue();
  assert.equal(h.calls.raise[0].ceilingPence, 4905, "ceiling is customer price excl VAT x 0.9");

  const off = harness({ raiseError: new HbError("gone", 409, { code: "not_open" }) });
  const { ref } = await paidBooking(off);
  minutes(off, 20);
  await off.service.runDue();
  assert.equal((await off.store.get(ref)).status, "refunded", "off the board: refunded at once");
  assert.equal(off.calls.withdraw.length, 0, "nothing to withdraw");

  const taken = harness({ raiseError: new HbError("booked", 409, { code: "booked" }) });
  const t = await paidBooking(taken);
  minutes(taken, 20);
  await taken.service.runDue();
  const b = await taken.store.get(t.ref);
  assert.equal(b.status, "posted", "waits for the booked callback");
  assert.equal(b.cover.currentPence, 3600, "price not recorded as raised");
});

test("load.expired is uncovered: refunded and apologised, once", async () => {
  const h = harness();
  const { ref } = await paidBooking(h);
  await h.service.handleHbCallback({ id: "evt_e", event: "load.expired", data: { loadId: "load_1", externalRef: ref, status: "EXPIRED" } });
  await h.service.handleHbCallback({ id: "evt_e", event: "load.expired", data: { loadId: "load_1", externalRef: ref, status: "EXPIRED" } });
  assert.equal((await h.store.get(ref)).status, "refunded");
  assert.equal(h.calls.refund.length, 1);
  assert.equal(h.calls.withdraw.length, 0);
  assert.equal(h.calls.emails.filter((e) => e.to === "alex@example.com" && /refund/i.test(e.subject)).length, 1);
});

test("a withdraw refused because a carrier booked it means no refund and an inbox alert", async () => {
  const h = harness({ withdrawError: new HbError("booked", 409, { code: "booked" }) });
  const { ref } = await paidBooking(h);
  minutes(h, 90);
  await h.service.runDue();
  assert.equal(h.calls.refund.length, 0);
  assert.equal((await h.store.get(ref)).status, "needs_attention");
  assert.ok(h.calls.emails.some((e) => /not refunded/.test(e.subject)));
  await h.service.handleHbCallback({ id: "evt_b", event: "load.booked", data: { externalRef: ref } });
  assert.equal((await h.store.get(ref)).status, "booked", "the booked callback still lands");
});

test("route page from-price and instant price come from one rule", () => {
  for (const high of [1, 4000, 4321, 7000, 12345]) {
    assert.equal(customerPrice(high, config()).exVat, customerFromPence(high));
  }
});

// ------------------------------------------------------------------ pages

test("price and booking routes over HTTP, and the private booking page", async () => {
  const h = harness();
  const server = await startServer(h);
  try {
    const res = await fetch(`${server.base}/api/price`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(JOB) });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("cache-control"), "no-store");
    const price = await res.json();
    assert.equal(price.instant, true);
    const get = await fetch(`${server.base}/api/price`);
    assert.equal(get.status, 405);

    const book = await fetch(`${server.base}/api/booking`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...JOB, ...DETAILS, priceToken: price.token }),
    });
    const booked = await book.json();
    assert.equal(book.status, 200);
    const t = viewToken(booked.ref, linkSecret(h.cfg));
    const page = await fetch(`${server.base}/booking/${booked.ref}?t=${t}&paid=1`);
    assert.equal(page.status, 200);
    assert.match(page.headers.get("x-robots-tag"), /noindex/);
    const html = await page.text();
    assert.match(html, /Payment received/);
    assert.match(html, /Unit 4, Mill Lane/);
    const wrong = await fetch(`${server.base}/booking/${booked.ref}?t=bad`);
    assert.equal(wrong.status, 404);
    assert.doesNotMatch(await wrong.text(), /Mill Lane/);
  } finally {
    await server.close();
  }
});

test("the quote form carries the vehicle choice and the price panel; crawled pages make no price calls", async () => {
  const h = harness();
  const server = await startServer(h);
  try {
    const home = await (await fetch(`${server.base}/`)).text();
    assert.match(home, /name="vehicle"/);
    assert.match(home, /id="price-panel"/);
    assert.match(home, /id="booking-fields" hidden/);
    await fetch(`${server.base}/locations/leicester`);
    assert.equal(h.calls.price.length, 0);
  } finally {
    await server.close();
  }
});

test("terms cover price, payment, cancellation, refunds, liability and prohibited goods", async () => {
  const h = harness({ cfg: config({}, { liabilityLimit: "£750" }) });
  const server = await startServer(h);
  try {
    const terms = await (await fetch(`${server.base}/terms`)).text();
    for (const heading of ["Instant prices", "Booking and payment", "If we cannot cover your job", "Cancelling a booking", "Your goods and our liability", "Goods we do not carry"]) {
      assert.ok(terms.includes(heading), heading);
    }
    assert.match(terms, /£750 per booking/);
    assert.doesNotMatch(terms, /\{\{/);
    assert.doesNotMatch(terms, /haulage/i);
  } finally {
    await server.close();
  }
});

// Optional: the same paid-job path on a real Postgres. Local only, never a hosted database.
// TEST_DATABASE_URL=postgres://localhost:5432/sdc_booking_local npm test
const LOCAL_PG = /^postgres(ql)?:\/\/([^@]*@)?(localhost|127\.0\.0\.1)[:/]/.test(process.env.TEST_DATABASE_URL || "");
test("Postgres store runs the paid job path (local database only)", { skip: !LOCAL_PG && "set TEST_DATABASE_URL to a local Postgres" }, async () => {
  const { createPgStore } = await import("../lib/store.js");
  const store = await createPgStore(process.env.TEST_DATABASE_URL);
  await store.init();
  try {
    const h = harness({ store });
    const { ref } = await paidBooking(h);
    assert.equal((await store.get(ref)).status, "posted");
    minutes(h, 20);
    await h.service.runDue();
    assert.equal((await store.get(ref)).cover.currentPence, 4000);
    minutes(h, 70);
    await h.service.runDue();
    assert.equal((await store.get(ref)).status, "refunded");
  } finally {
    await store.close();
  }
});
