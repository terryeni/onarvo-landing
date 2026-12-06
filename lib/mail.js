import { customerConfirmationEmail, quoteEmail } from "./quote.js";

const RESEND_URL = "https://api.resend.com/emails";

function fromAddress(config) {
  const raw = config.quote.fromEmail;
  if (!raw) return "";
  if (raw.includes("<")) return raw;
  return `${config.brandName} <${raw}>`;
}

export async function sendResendEmail({ apiKey, from, to, replyTo, subject, html, text, idempotencyKey, fetchImpl = fetch }) {
  const payload = {
    from,
    to: Array.isArray(to) ? to : [to],
    subject,
    html,
    text,
  };
  if (replyTo) payload.reply_to = replyTo;

  const res = await fetchImpl(RESEND_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(payload),
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = body?.message || body?.error || `Resend HTTP ${res.status}`;
    return { ok: false, status: res.status, error: String(message), body };
  }
  return { ok: true, id: body.id, body };
}

export async function sendQuoteEmails({ config, data, id, fetchImpl = fetch, send = sendResendEmail }) {
  if (!config.resendApiKey) return { ok: false, error: "RESEND_API_KEY is not set." };
  if (!config.quote.toEmails?.length) return { ok: false, error: "QUOTE_TO_EMAIL is not set." };
  if (!config.quote.fromEmail) return { ok: false, error: "QUOTE_FROM_EMAIL is not set." };

  const from = fromAddress(config);
  const ops = quoteEmail(config, data, id);

  const opsResult = await send({
    apiKey: config.resendApiKey,
    from,
    to: config.quote.toEmails,
    replyTo: data.email,
    subject: ops.subject,
    html: ops.html,
    text: ops.text,
    idempotencyKey: `quote-request/${id}`,
    fetchImpl,
  });

  if (!opsResult.ok) return { ok: false, error: opsResult.error, status: opsResult.status };

  if (config.quote.sendCustomerConfirmation) {
    const confirm = customerConfirmationEmail(config, data);
    const confirmResult = await send({
      apiKey: config.resendApiKey,
      from,
      to: data.email,
      replyTo: config.quote.toEmails[0],
      subject: confirm.subject,
      html: confirm.html,
      text: confirm.text,
      idempotencyKey: `quote-confirmation/${id}`,
      fetchImpl,
    });
    if (!confirmResult.ok) {
      return {
        ok: true,
        warning: "Quote emailed to us, but the customer confirmation failed.",
        id: opsResult.id,
      };
    }
  }

  return { ok: true, id: opsResult.id };
}
