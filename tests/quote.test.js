import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfig, parseQuoteToEmails } from "../config.js";
import { quoteSubmitEvent } from "../lib/gtm.js";
import { validateQuote, quoteEmail } from "../lib/quote.js";
import { sendQuoteEmails } from "../lib/mail.js";
import { createRateLimiter } from "../lib/rate-limit.js";
import { createApp } from "../server.js";

const valid = {
  collectionPostcode: "LE1 5XY",
  deliveryPostcode: "NG1 2AB",
  itemType: "documents",
  weightBand: "up_to_10",
  whenNeeded: "asap",
  name: "Alex Reed",
  email: "alex@example.com",
  phone: "07123456789",
  notes: "Reception closes at 16:00",
};

function config(extra = {}) {
  return loadConfig({
    brandName: "Same Day Courier",
    siteUrl: "https://example.test",
    resendApiKey: "re_test",
    quote: {
      toEmail: "ops@example.test",
      fromEmail: "quotes@example.test",
      sendCustomerConfirmation: false,
    },
    legal: {
      name: "Onarvo Ltd",
      companyNumber: "17040899",
      jurisdiction: "England and Wales",
      registeredAddress: "Unit 30 The Mansley Centre, Timothy's Bridge Road, Stratford-Upon-Avon, CV37 9NQ",
    },
    ...extra,
  });
}

test("rejects missing and invalid fields", () => {
  const result = validateQuote({ ...valid, collectionPostcode: "LE1", email: "nope", phone: "123" });
  assert.equal(result.ok, false);
  assert.ok(result.errors.collectionPostcode);
  assert.ok(result.errors.email);
  assert.ok(result.errors.phone);
});

test("accepts a full UK postcode job and treats honeypot as a silent success", () => {
  const ok = validateQuote(valid);
  assert.equal(ok.ok, true);
  assert.equal(ok.data.collectionPostcode, "LE1 5XY");
  const trap = validateQuote({ ...valid, website: "https://spam.example" });
  assert.equal(trap.ok, true);
  assert.equal(trap.honeypot, true);
});

test("quote email summarises every field and keeps reply-to as the customer", () => {
  const parsed = validateQuote(valid);
  const email = quoteEmail(config(), parsed.data, "abc-123");
  assert.match(email.subject, /LE1 5XY/);
  assert.match(email.text, /Alex Reed/);
  assert.match(email.text, /07123456789/);
  assert.match(email.html, /Reception closes/);
  assert.doesNotMatch(email.html, /&lt;script/);
});

test("sends ops email via Resend and skips customer confirmation by default", async () => {
  const calls = [];
  const send = async (payload) => {
    calls.push(payload);
    return { ok: true, id: "msg_1" };
  };
  const parsed = validateQuote(valid);
  const result = await sendQuoteEmails({
    config: config(),
    data: parsed.data,
    id: "job-1",
    send,
  });
  assert.equal(result.ok, true);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].to, ["ops@example.test"]);
  assert.equal(calls[0].replyTo, "alex@example.com");
  assert.equal(calls[0].idempotencyKey, "quote-request/job-1");
});

test("QUOTE_TO_EMAIL parses one address", () => {
  assert.deepEqual(parseQuoteToEmails("ops@example.test"), ["ops@example.test"]);
  const cfg = loadConfig({ quote: { toEmail: "ops@example.test", fromEmail: "quotes@example.test" } });
  assert.deepEqual(cfg.quote.toEmails, ["ops@example.test"]);
});

test("QUOTE_TO_EMAIL parses comma-separated addresses", () => {
  assert.deepEqual(parseQuoteToEmails(" ops@example.test , desk@example.test,, "), [
    "ops@example.test",
    "desk@example.test",
  ]);
  const cfg = loadConfig({
    quote: { toEmail: "ops@example.test, desk@example.test", fromEmail: "quotes@example.test" },
  });
  assert.deepEqual(cfg.quote.toEmails, ["ops@example.test", "desk@example.test"]);
});

test("ops email is sent to every comma-separated QUOTE_TO_EMAIL recipient", async () => {
  const calls = [];
  const send = async (payload) => {
    calls.push(payload);
    return { ok: true, id: "msg_multi" };
  };
  const parsed = validateQuote(valid);
  const result = await sendQuoteEmails({
    config: config({
      quote: {
        toEmail: "ops@example.test, desk@example.test",
        fromEmail: "quotes@example.test",
        sendCustomerConfirmation: false,
      },
    }),
    data: parsed.data,
    id: "job-multi",
    send,
  });
  assert.equal(result.ok, true);
  assert.deepEqual(calls[0].to, ["ops@example.test", "desk@example.test"]);
});

test("customer confirmation is behind a flag that defaults off", async () => {
  const calls = [];
  const send = async (payload) => {
    calls.push(payload);
    return { ok: true, id: "msg_2" };
  };
  const parsed = validateQuote(valid);
  const cfg = config();
  cfg.quote.sendCustomerConfirmation = true;
  const result = await sendQuoteEmails({ config: cfg, data: parsed.data, id: "job-2", send });
  assert.equal(result.ok, true);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].to, "alex@example.com");
  assert.equal(calls[1].idempotencyKey, "quote-confirmation/job-2");
});

test("rate limiter blocks a sixth request in the window", () => {
  let now = 1_000;
  const limiter = createRateLimiter({ windowMs: 60_000, max: 5, now: () => now });
  for (let i = 0; i < 5; i++) assert.equal(limiter.check("1.1.1.1").ok, true);
  assert.equal(limiter.check("1.1.1.1").ok, false);
  now += 61_000;
  assert.equal(limiter.check("1.1.1.1").ok, true);
});

test("POST /api/quote uses the mock sender and does not call Resend", async () => {
  const sent = [];
  const app = createApp({
    config: config(),
    sendEmail: async (payload) => {
      sent.push(payload);
      return { ok: true, id: "mock" };
    },
  });
  await new Promise((resolve) => app.listen(0, "127.0.0.1", resolve));
  const { port } = app.address();
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/quote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(valid),
    });
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.ok, true);
    assert.equal(sent.length, 1);
    assert.equal(sent[0].data.email, "alex@example.com");
  } finally {
    await new Promise((resolve) => app.close(resolve));
  }
});

test("invalid quotes do not consume the rate limit", async () => {
  const limiter = createRateLimiter({ windowMs: 60_000, max: 2 });
  const app = createApp({
    config: config(),
    limiter,
    sendEmail: async () => ({ ok: true, id: "mock" }),
  });
  await new Promise((resolve) => app.listen(0, "127.0.0.1", resolve));
  const { port } = app.address();
  try {
    for (let i = 0; i < 3; i++) {
      const bad = await fetch(`http://127.0.0.1:${port}/api/quote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "A" }),
      });
      assert.equal(bad.status, 400);
    }
    const ok = await fetch(`http://127.0.0.1:${port}/api/quote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(valid),
    });
    assert.equal(ok.status, 200);
  } finally {
    await new Promise((resolve) => app.close(resolve));
  }
});

test("failed send asks the customer to retry and does not mention phone or email", async () => {
  const app = createApp({
    config: config(),
    sendEmail: async () => ({ ok: false, error: "resend down" }),
  });
  await new Promise((resolve) => app.listen(0, "127.0.0.1", resolve));
  const { port } = app.address();
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/quote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(valid),
    });
    const body = await res.json();
    assert.equal(res.status, 502);
    assert.match(body.error, /Try sending again/);
    assert.doesNotMatch(body.error, /call/i);
    assert.doesNotMatch(body.error, /email us/i);
  } finally {
    await new Promise((resolve) => app.close(resolve));
  }
});

test("quote_submit dataLayer event has postcodes and item type, not personal data", () => {
  const event = quoteSubmitEvent(valid);
  assert.equal(event.event, "quote_submit");
  assert.equal(event.collection_postcode, "LE1 5XY");
  assert.equal(event.delivery_postcode, "NG1 2AB");
  assert.equal(event.item_type, "documents");
  assert.equal(event.weight_band, "up_to_10");
  assert.equal(event.when_needed, "asap");
  assert.equal(Object.prototype.hasOwnProperty.call(event, "email"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(event, "phone"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(event, "name"), false);
  assert.doesNotMatch(JSON.stringify(event), /alex@example.com/);
  assert.doesNotMatch(JSON.stringify(event), /07123456789/);

  const source = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../public/js/site.js"), "utf8");
  assert.match(source, /event:\s*"quote_submit"/);
  assert.match(source, /window\.dataLayer\.push/);
  const submitPush = source.match(/event:\s*"quote_submit"[\s\S]{0,400}/)[0];
  assert.doesNotMatch(submitPush, /email/);
  assert.doesNotMatch(submitPush, /phone/);
  assert.match(source, /!payload\.spam/);
});

test("honeypot POST looks successful and does not email", async () => {
  const sent = [];
  const app = createApp({
    config: config(),
    sendEmail: async (payload) => {
      sent.push(payload);
      return { ok: true };
    },
  });
  await new Promise((resolve) => app.listen(0, "127.0.0.1", resolve));
  const { port } = app.address();
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/quote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...valid, website: "bot" }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.spam, true);
    assert.equal(sent.length, 0);
  } finally {
    await new Promise((resolve) => app.close(resolve));
  }
});

test("POST /api/quote accepts application/x-www-form-urlencoded", async () => {
  const sent = [];
  const app = createApp({
    config: config(),
    sendEmail: async (payload) => {
      sent.push(payload);
      return { ok: true };
    },
  });
  await new Promise((resolve) => app.listen(0, "127.0.0.1", resolve));
  const { port } = app.address();
  try {
    const jsonRes = await fetch(`http://127.0.0.1:${port}/api/quote`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: new URLSearchParams(valid).toString(),
    });
    assert.equal(jsonRes.status, 200);
    const jsonBody = await jsonRes.json();
    assert.equal(jsonBody.ok, true);
    assert.equal(jsonBody.spam, undefined);
    assert.equal(sent.length, 1);

    const htmlRes = await fetch(`http://127.0.0.1:${port}/api/quote`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "text/html",
      },
      body: new URLSearchParams(valid).toString(),
    });
    assert.equal(htmlRes.status, 200);
    assert.match(htmlRes.headers.get("content-type"), /text\/html/);
    const html = await htmlRes.text();
    assert.match(html, /Thanks\. We have your quote request/);
    assert.equal(sent.length, 2);
  } finally {
    await new Promise((resolve) => app.close(resolve));
  }
});

test("name box rejects a phone number with a friendly message", async () => {
  const { looksLikePhone } = await import("../lib/quote.js");
  for (const bad of ["07123456789", "07123 456 789", "+44 7123 456789", "Tel 07123456789"]) {
    const result = validateQuote({ ...valid, name: bad });
    assert.equal(result.ok, false, bad);
    assert.match(result.errors.name, /phone field/);
  }
  for (const good of ["Alex Reed", "Unit 4 Stores", "Jo", "R2D2 Smith"]) {
    assert.equal(looksLikePhone(good), false, good);
    assert.equal(validateQuote({ ...valid, name: good }).ok, true, good);
  }
});
