/**
 * Single site config for the courier product.
 *
 * Swap the customer-facing brand by setting BRAND_NAME (or the default below).
 * Do not put the group name in brandName, titles, OG tags or JSON-LD "name".
 * Legal operator details stay in `legal` and are shown only in the footer,
 * privacy, terms, and JSON-LD legalName / parentOrganization.
 *
 * Contact phone, email and a street address are placeholders until set.
 * Prefer env vars on Miragano so production values are not committed.
 */

function trimSlash(url) {
  return String(url || "").replace(/\/+$/, "");
}

function env(name, fallback = "") {
  const value = process.env[name];
  return value == null || value === "" ? fallback : value;
}

export function loadConfig(overrides = {}) {
  const brandName = env("BRAND_NAME", "Same Day Courier");
  const siteUrl = trimSlash(env("SITE_URL", "https://onarvo-landing.miragano.app"));

  const phone = env("CONTACT_PHONE");
  const email = env("CONTACT_EMAIL");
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
    phone,
    email,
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
      toEmail: env("QUOTE_TO_EMAIL"),
      fromEmail: env("QUOTE_FROM_EMAIL"),
      sendCustomerConfirmation: env("SEND_CUSTOMER_CONFIRMATION", "false") === "true",
    },
    resendApiKey: env("RESEND_API_KEY"),
  };

  return { ...config, ...overrides };
}

export function publicConfig(config) {
  return {
    brandName: config.brandName,
    siteUrl: config.siteUrl,
    phone: config.phone,
    email: config.email,
    city: config.city,
    legalName: config.legal.name,
    companyNumber: config.legal.companyNumber,
  };
}

export function hasPhone(config) {
  return Boolean(config.phone);
}

export function hasEmail(config) {
  return Boolean(config.email);
}

export function telHref(config) {
  if (!config.phone) return "";
  return `tel:${config.phone.replace(/[^\d+]/g, "")}`;
}

export function mailtoHref(config) {
  if (!config.email) return "";
  return `mailto:${config.email}`;
}
