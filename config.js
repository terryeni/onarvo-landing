/**
 * Single site config for the courier product.
 *
 * Swap the customer-facing brand by setting BRAND_NAME (or the default below).
 * Do not put Onarvo in brandName, titles, OG tags or JSON-LD "name".
 * Legal operator details stay in `legal` and are shown only in the footer,
 * privacy, terms, and JSON-LD legalName / parentOrganization.
 *
 * The customer-facing site does not publish a phone number or email address.
 * The quote form is the contact path. Prefer env vars on Miragano so production
 * values are not committed.
 */

function trimSlash(url) {
  return String(url || "").replace(/\/+$/, "");
}

function env(name, fallback = "") {
  const value = process.env[name];
  return value == null || value === "" ? fallback : value;
}

export function parseQuoteToEmails(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  return String(value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function loadConfig(overrides = {}) {
  const brandName = env("BRAND_NAME", "Same Day Courier");
  const siteUrl = trimSlash(env("SITE_URL", "https://samedaycourier.miragano.app"));

  const tradingAddress = env("TRADING_ADDRESS");

  const legalName = env("LEGAL_NAME", "Onarvo Ltd");
  const companyNumber = env("COMPANY_NUMBER", "17040899");
  const registeredAddress = env(
    "REGISTERED_ADDRESS",
    "Unit 30 The Mansley Centre, Timothy's Bridge Road, Stratford-Upon-Avon, CV37 9NQ"
  );

  const config = {
    brandName,
    siteUrl,
    tradingAddress,
    city: "Leicester",
    region: "East Midlands",
    country: "United Kingdom",
    countryCode: "GB",
    legal: {
      name: legalName,
      companyNumber,
      jurisdiction: "England and Wales",
      registeredAddress,
    },
    quote: {
      fromEmail: env("QUOTE_FROM_EMAIL"),
      sendCustomerConfirmation: env("SEND_CUSTOMER_CONFIRMATION", "false") === "true",
    },
    resendApiKey: env("RESEND_API_KEY"),
    // Goods in transit liability limit per booking, shown in the booking terms. Draft: solicitor to confirm.
    liabilityLimit: env("SDC_LIABILITY_LIMIT", "£500"),
    // Instant price, book and pay, and cover through the supply partner.
    // Every part switches itself off when its keys are missing; see bookingReady().
    booking: {
      hbApiUrl: trimSlash(env("HB_API_URL")),
      hbApiKey: env("HB_API_KEY"),
      hbWebhookSecret: env("HB_WEBHOOK_SECRET"),
      stripeSecretKey: env("SDC_STRIPE_SECRET_KEY"),
      stripeWebhookSecret: env("SDC_STRIPE_WEBHOOK_SECRET"),
      databaseUrl: env("DATABASE_URL"),
      // Signs the price a customer was shown and the links in their emails.
      // Falls back to a value derived from the Stripe key so it is never empty when booking is on.
      linkSecret: env("SDC_LINK_SECRET"),
      sameDayCutoff: env("SDC_SAME_DAY_CUTOFF", "14:00"),
      todayByMinHours: Number(env("SDC_TODAY_BY_MIN_HOURS", "3")),
      priceCacheMinutes: Math.max(30, Number(env("SDC_PRICE_CACHE_MINUTES", "30"))),
      markup: Number(env("SDC_MARKUP", "1.25")),
      marginFloor: Number(env("SDC_MARGIN_FLOOR", "0.9")),
      vatRate: Number(env("SDC_VAT_RATE", "0.2")),
      firstStepMinutes: Number(env("SDC_COVER_FIRST_STEP_MINUTES", "20")),
      stepMinutes: Number(env("SDC_COVER_STEP_MINUTES", "20")),
      steps: Number(env("SDC_COVER_STEPS", "3")),
      sameDayCoverCutoffMinutes: Number(env("SDC_COVER_CUTOFF_MINUTES", "90")),
      scheduledFirstStepMinutes: Number(env("SDC_SCHEDULED_FIRST_STEP_MINUTES", "120")),
      scheduledStepMinutes: Number(env("SDC_SCHEDULED_STEP_MINUTES", "120")),
      scheduledCoverCutoffMinutes: Number(env("SDC_SCHEDULED_COVER_CUTOFF_MINUTES", "480")),
    },
    googleSiteVerification: env("GOOGLE_SITE_VERIFICATION"),
    bingSiteVerification: env("BING_SITE_VERIFICATION"),
  };

  const merged = { ...config, ...overrides };
  const quote = { ...config.quote, ...(overrides.quote || {}) };
  quote.toEmails = parseQuoteToEmails(quote.toEmails ?? quote.toEmail ?? env("QUOTE_TO_EMAIL"));
  merged.quote = quote;
  merged.booking = { ...config.booking, ...(overrides.booking || {}) };
  return merged;
}

/** The instant price needs the partner price endpoint. */
export function instantPriceReady(config) {
  const b = config.booking || {};
  return Boolean(b.hbApiUrl && b.hbApiKey);
}

/**
 * Book and pay switches on only when everything a paid job depends on is set:
 * the courier brand's own Stripe account, a database for bookings, the partner
 * API to cover the job, its callback secret, and Resend to tell the customer.
 * Anything missing and the site stays on the emailed quote.
 */
export function bookingReady(config) {
  const b = config.booking || {};
  return Boolean(
    instantPriceReady(config) &&
      b.hbWebhookSecret &&
      b.stripeSecretKey &&
      b.stripeWebhookSecret &&
      b.databaseUrl &&
      config.resendApiKey &&
      config.quote?.fromEmail &&
      config.quote?.toEmails?.length
  );
}

export function publicConfig(config) {
  return {
    brandName: config.brandName,
    siteUrl: config.siteUrl,
    city: config.city,
    legalName: config.legal.name,
    companyNumber: config.legal.companyNumber,
  };
}
