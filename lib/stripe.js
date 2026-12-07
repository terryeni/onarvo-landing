/**
 * The courier brand's own Stripe account (SDC_STRIPE_SECRET_KEY), called over
 * HTTPS with no SDK so the app keeps one dependency. Only what booking needs:
 * a Checkout Session, a refund, and checking a webhook signature.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

const API = "https://api.stripe.com/v1";
export const WEBHOOK_TOLERANCE_S = 300;

/** Stripe's form encoding, nested keys as a[b][c]. */
export function formEncode(obj, prefix = "", out = new URLSearchParams()) {
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined || value === null) continue;
    const name = prefix ? `${prefix}[${key}]` : key;
    if (Array.isArray(value)) {
      value.forEach((item, i) => {
        if (item && typeof item === "object") formEncode(item, `${name}[${i}]`, out);
        else out.append(`${name}[${i}]`, String(item));
      });
    } else if (typeof value === "object") {
      formEncode(value, name, out);
    } else {
      out.append(name, String(value));
    }
  }
  return out;
}

export function createStripeClient({ secretKey, fetchImpl = fetch }) {
  async function call(path, params, idempotencyKey) {
    const res = await fetchImpl(`${API}${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
        ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
      },
      body: formEncode(params).toString(),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(json?.error?.message || `Stripe HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return json;
  }

  return {
    /**
     * One Checkout Session for one booking. Payment methods are the account's
     * dynamic ones (card, and Pay by Bank once switched on in the dashboard).
     * 3D Secure is requested on every card.
     */
    async createCheckoutSession({ booking, brandName, siteUrl, viewToken }) {
      const route = `${booking.job.collectionPostcode} to ${booking.job.deliveryPostcode}`;
      return call(
        "/checkout/sessions",
        {
          mode: "payment",
          client_reference_id: booking.ref,
          customer_email: booking.details.email,
          line_items: [
            {
              quantity: 1,
              price_data: {
                currency: "gbp",
                unit_amount: booking.price.incVat,
                product_data: {
                  name: `${brandName}: ${route}`,
                  description: `Booking ${booking.ref}. Price includes VAT.`,
                },
              },
            },
          ],
          payment_method_options: { card: { request_three_d_secure: "any" } },
          payment_intent_data: {
            description: `${brandName} booking ${booking.ref}`,
            metadata: { booking_ref: booking.ref },
          },
          metadata: { booking_ref: booking.ref },
          expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
          success_url: `${siteUrl}/booking/${encodeURIComponent(booking.ref)}?t=${viewToken}&paid=1`,
          cancel_url: `${siteUrl}/#quote`,
        },
        `sdc-checkout/${booking.ref}`
      );
    },

    /** Refund a payment in full. Asking twice refunds once. */
    async refund({ paymentIntent, ref, reason = "requested_by_customer" }) {
      return call("/refunds", { payment_intent: paymentIntent, reason, metadata: { booking_ref: ref } }, `sdc-refund/${ref}`);
    },
  };
}

/** Stripe-Signature: "t=<unix>,v1=<hex>[,v1=...]", signed over `${t}.${rawBody}`. */
export function verifyStripeSignature(secret, header, rawBody, nowSeconds = Math.floor(Date.now() / 1000)) {
  if (!secret || !header) return false;
  let timestamp = null;
  const signatures = [];
  for (const part of String(header).split(",")) {
    const [k, v] = part.trim().split("=");
    if (k === "t") timestamp = Number(v);
    if (k === "v1" && v) signatures.push(v);
  }
  if (!Number.isFinite(timestamp) || Math.abs(nowSeconds - timestamp) > WEBHOOK_TOLERANCE_S) return false;
  const want = Buffer.from(createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex"), "hex");
  return signatures.some((sig) => {
    const got = Buffer.from(sig, "hex");
    return got.length === want.length && timingSafeEqual(got, want);
  });
}

export function signStripePayload(secret, timestamp, rawBody) {
  return `t=${timestamp},v1=${createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex")}`;
}
