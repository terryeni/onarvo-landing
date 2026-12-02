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
    googleSiteVerification: env("GOOGLE_SITE_VERIFICATION"),
    bingSiteVerification: env("BING_SITE_VERIFICATION"),
  };

  const merged = { ...config, ...overrides };
  const quote = { ...config.quote, ...(overrides.quote || {}) };
  quote.toEmails = parseQuoteToEmails(quote.toEmails ?? quote.toEmail ?? env("QUOTE_TO_EMAIL"));
  merged.quote = quote;
  return merged;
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
