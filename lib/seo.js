import { AREA_SUMMARY, SERVICE_SUMMARY, VEHICLES, faqs } from "./content.js";
import { cookieBannerHtml } from "./consent.js";
import { gtmHeadSnippet, gtmNoscript } from "./gtm.js";
import { courierFooterLegal, courierFooterNav, escapeHtml } from "./html.js";
import {
  getSeoPage,
  guideIndexHtml,
  hubChildren,
  homeLocationsHtml,
  locationIndexHtml,
  routeIndexHtml,
  serviceIndexHtml,
} from "./pages.js";
import { quoteFormHtml } from "./quote-form.js";
import { LOCATIONS } from "./locations.js";

export function pageMeta(path, config) {
  const brand = config.brandName;
  const generated = getSeoPage(path);
  if (generated) {
    return {
      title: generated.title,
      description: generated.description,
      path: generated.path,
      ogImageAlt: `${brand}: ${generated.h1}`,
    };
  }
  const pages = {
    "/": {
      title: "Same Day Courier Leicester | Urgent same-day delivery UK",
      description: `${brand} is a UK same-day courier based in Leicester. Collection and delivery across the East Midlands and UK-wide. Get a quote today.`,
      path: "/",
      ogImageAlt: `${brand}: same-day courier from Leicester`,
    },
    "/privacy": {
      title: `Privacy notice | ${brand}`,
      description: `How ${brand} uses the details you send in a quote request. Operated by ${config.legal.name}.`,
      path: "/privacy",
      ogImageAlt: `${brand}: privacy notice`,
    },
    "/cookies": {
      title: `Cookie policy | ${brand}`,
      description: `Cookies used on the ${brand} website, including the consent cookie and Google Tag Manager / Google Ads cookies after you accept.`,
      path: "/cookies",
      ogImageAlt: `${brand}: cookie policy`,
    },
    "/terms": {
      title: `Terms | ${brand}`,
      description: `Terms for ${brand} quotes and online bookings: price, payment, cancellation, refunds, liability and prohibited goods. Operated by ${config.legal.name}.`,
      path: "/terms",
      ogImageAlt: `${brand}: quote and booking terms`,
    },
  };
  return pages[path] || pages["/"];
}

function orgId(config) {
  return `${config.siteUrl}/#organization`;
}

function localId(config) {
  return `${config.siteUrl}/#localbusiness`;
}

function websiteId(config) {
  return `${config.siteUrl}/#website`;
}

function serviceId(config, path = "/") {
  if (path === "/") return `${config.siteUrl}/#service`;
  return `${config.siteUrl}${path}#service`;
}

function logoNode(config) {
  return {
    "@type": "ImageObject",
    url: `${config.siteUrl}/og-image.png`,
    width: 1200,
    height: 630,
  };
}

function parentOrg(config) {
  return {
    "@type": "Organization",
    "@id": `${config.siteUrl}/#legal-entity`,
    name: config.legal.name,
    legalName: config.legal.name,
    identifier: {
      "@type": "PropertyValue",
      name: "UK Companies House number",
      value: config.legal.companyNumber,
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: config.legal.registeredAddress,
      addressCountry: config.countryCode,
    },
  };
}

function courierAddress(config) {
  const address = {
    "@type": "PostalAddress",
    addressLocality: config.city,
    addressRegion: config.region,
    addressCountry: config.countryCode,
  };
  if (config.tradingAddress) address.streetAddress = config.tradingAddress;
  return address;
}

export function breadcrumbItems(path, config, meta) {
  const items = [{ name: "Home", item: `${config.siteUrl}/` }];
  const generated = getSeoPage(path);
  if (generated?.kind === "location") {
    items.push({ name: "Locations", item: `${config.siteUrl}/locations` });
    items.push({ name: generated.name, item: `${config.siteUrl}${generated.path}` });
  } else if (generated?.kind === "service") {
    items.push({ name: "Services", item: `${config.siteUrl}/services` });
    items.push({ name: generated.name, item: `${config.siteUrl}${generated.path}` });
  } else if (generated?.kind === "guide") {
    items.push({ name: "Guides", item: `${config.siteUrl}/guides` });
    items.push({ name: generated.name, item: `${config.siteUrl}${generated.path}` });
  } else if (generated?.kind === "service-location") {
    const service = getSeoPage(`/services/${generated.serviceSlug}`);
    items.push({ name: "Services", item: `${config.siteUrl}/services` });
    if (service) items.push({ name: service.name, item: `${config.siteUrl}${service.path}` });
    items.push({ name: generated.townName, item: `${config.siteUrl}${generated.path}` });
  } else if (generated?.kind === "route") {
    items.push({ name: "Routes", item: `${config.siteUrl}/routes` });
    const hub = getSeoPage(`/routes/from/${generated.fromSlug}`);
    if (hub) items.push({ name: `From ${generated.from}`, item: `${config.siteUrl}${hub.path}` });
    items.push({ name: generated.name, item: `${config.siteUrl}${generated.path}` });
  } else if (generated?.kind === "hub" && generated.parent) {
    items.push({ name: generated.parent.name, item: `${config.siteUrl}${generated.parent.path}` });
    items.push({ name: generated.name, item: `${config.siteUrl}${generated.path}` });
  } else if (path !== "/") {
    items.push({
      name: generated ? generated.name || generated.h1 : meta.title.split(" | ")[0],
      item: `${config.siteUrl}${meta.path}`,
    });
  }
  return items;
}

function breadcrumbList(path, config, meta) {
  return {
    "@type": "BreadcrumbList",
    "@id": `${config.siteUrl}${meta.path === "/" ? "" : meta.path}#breadcrumb`,
    itemListElement: breadcrumbItems(path, config, meta).map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: crumb.item,
    })),
  };
}

function faqNode(path, config, items) {
  return {
    "@type": "FAQPage",
    "@id": `${config.siteUrl}${path === "/" ? "" : path}#faq`,
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

function providerRef(config) {
  return {
    "@type": "LocalBusiness",
    "@id": localId(config),
    name: config.brandName,
    legalName: config.legal.name,
    address: courierAddress(config),
    parentOrganization: { "@id": `${config.siteUrl}/#legal-entity` },
  };
}

export function jsonLd(path, config) {
  const meta = pageMeta(path, config);
  const graph = [];
  const generated = getSeoPage(path);

  if (path === "/") {
    graph.push({
      "@type": "WebSite",
      "@id": websiteId(config),
      name: config.brandName,
      url: config.siteUrl,
      inLanguage: "en-GB",
      publisher: { "@id": orgId(config) },
    });
    graph.push({
      "@type": "Organization",
      "@id": orgId(config),
      name: config.brandName,
      legalName: config.legal.name,
      url: config.siteUrl,
      logo: logoNode(config),
      image: `${config.siteUrl}/og-image.png`,
      parentOrganization: { "@id": `${config.siteUrl}/#legal-entity` },
      description: SERVICE_SUMMARY,
    });
    graph.push(parentOrg(config));

    graph.push({
      "@type": ["LocalBusiness", "CourierService"],
      "@id": localId(config),
      name: config.brandName,
      legalName: config.legal.name,
      url: config.siteUrl,
      image: `${config.siteUrl}/og-image.png`,
      logo: logoNode(config),
      parentOrganization: { "@id": `${config.siteUrl}/#legal-entity` },
      address: courierAddress(config),
      areaServed: [
        { "@type": "City", name: config.city },
        { "@type": "AdministrativeArea", name: config.region },
        { "@type": "Country", name: config.country },
      ],
      description: SERVICE_SUMMARY,
    });

    graph.push({
      "@type": "Service",
      "@id": serviceId(config),
      name: "Same-day courier",
      serviceType: "Same-day courier collection and delivery",
      provider: { "@id": localId(config) },
      areaServed: [
        { "@type": "City", name: config.city },
        { "@type": "AdministrativeArea", name: config.region },
        { "@type": "Country", name: config.country },
      ],
      description: `${SERVICE_SUMMARY} ${AREA_SUMMARY} Vehicles: ${VEHICLES.map((v) => v.name).join(", ")}.`,
      url: `${config.siteUrl}/#quote`,
    });

    graph.push(faqNode("/", config, faqs(config)));
  } else if (generated?.kind === "guide") {
    const url = `${config.siteUrl}${generated.path}`;
    graph.push({
      "@type": ["Article", "BlogPosting"],
      "@id": `${url}#article`,
      headline: generated.h1,
      name: generated.name,
      description: generated.description,
      url,
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      inLanguage: "en-GB",
      author: {
        "@type": "Organization",
        name: config.brandName,
        url: config.siteUrl,
      },
      publisher: {
        "@type": "Organization",
        name: config.brandName,
        logo: logoNode(config),
        url: config.siteUrl,
      },
      datePublished: generated.datePublished,
      dateModified: generated.dateModified,
      image: `${config.siteUrl}/og-image.png`,
    });
    if (generated.faqs?.length) graph.push(faqNode(generated.path, config, generated.faqs));
  } else if (generated?.kind === "hub") {
    const url = `${config.siteUrl}${generated.path}`;
    const children = hubChildren(generated);
    graph.push({
      "@type": "CollectionPage",
      "@id": `${url}#collection`,
      name: generated.h1,
      description: generated.description,
      url,
      inLanguage: "en-GB",
      mainEntity: {
        "@type": "ItemList",
        itemListElement: children.map((child, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: child.name,
          url: `${config.siteUrl}${child.path}`,
        })),
      },
    });
    if (generated.faqs?.length) graph.push(faqNode(generated.path, config, generated.faqs));
  } else if (generated) {
    const areaServed =
      generated.kind === "location"
        ? { "@type": "City", name: generated.name }
        : generated.kind === "service-location"
          ? { "@type": "City", name: generated.townName }
        : generated.kind === "route"
          ? [
              { "@type": "City", name: generated.from },
              { "@type": "City", name: generated.to },
            ]
          : [
              { "@type": "City", name: config.city },
              { "@type": "AdministrativeArea", name: config.region },
              { "@type": "Country", name: config.country },
            ];
    const service = {
      "@type": "Service",
      "@id": serviceId(config, generated.path),
      name: generated.serviceName,
      serviceType: generated.serviceType,
      provider: providerRef(config),
      areaServed,
      description: generated.intro,
      url: `${config.siteUrl}${generated.path}`,
    };
    // A price only ever comes from the snapshot (lib/prices.js), never from copy.
    if (generated.kind === "route" && generated.price) {
      service.offers = {
        "@type": "Offer",
        url: `${config.siteUrl}${generated.path}`,
        priceCurrency: "GBP",
        priceSpecification: {
          "@type": "PriceSpecification",
          minPrice: (generated.price.fromPence / 100).toFixed(2),
          priceCurrency: "GBP",
          valueAddedTaxIncluded: false,
        },
      };
    }
    graph.push(service);
    if (generated.faqs?.length) graph.push(faqNode(generated.path, config, generated.faqs));
  }

  graph.push(breadcrumbList(path, config, meta));

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

export function verificationTags(config) {
  const tags = [];
  if (config.googleSiteVerification) {
    tags.push(
      `<meta name="google-site-verification" content="${escapeHtml(config.googleSiteVerification)}" />`
    );
  }
  if (config.bingSiteVerification) {
    tags.push(`<meta name="msvalidate.01" content="${escapeHtml(config.bingSiteVerification)}" />`);
  }
  return tags.join("\n");
}

export function headTags(path, config) {
  const meta = pageMeta(path, config);
  const canonical = meta.path === "/" ? `${config.siteUrl}/` : `${config.siteUrl}${meta.path}`;
  return {
    title: meta.title,
    description: meta.description,
    canonical,
    url: canonical,
    jsonLd: JSON.stringify(jsonLd(path, config)),
    ogTitle: meta.title,
    ogDescription: meta.description,
    ogImage: `${config.siteUrl}/og-image.png`,
    ogImageAlt: meta.ogImageAlt || `${config.brandName}: ${meta.title}`,
    ogType: getSeoPage(path)?.kind === "guide" ? "article" : "website",
    brandName: config.brandName,
  };
}

export function tokensFor(path, config) {
  const head = headTags(path, config);
  const faqItems = faqs(config);

  const faqHtml = faqItems
    .map(
      (item) => `<details>
  <summary>${escapeHtml(item.q)}</summary>
  <p>${escapeHtml(item.a)}</p>
</details>`
    )
    .join("\n");

  return {
    BRAND_NAME: escapeHtml(config.brandName),
    BRAND_NAME_ATTR: escapeHtml(config.brandName),
    PAGE_TITLE: escapeHtml(head.title),
    META_DESCRIPTION: escapeHtml(head.description),
    CANONICAL: escapeHtml(head.canonical),
    OG_TITLE: escapeHtml(head.ogTitle),
    OG_DESCRIPTION: escapeHtml(head.ogDescription),
    OG_IMAGE: escapeHtml(head.ogImage),
    OG_IMAGE_ALT: escapeHtml(head.ogImageAlt),
    OG_TYPE: escapeHtml(head.ogType),
    OG_URL: escapeHtml(head.canonical),
    JSON_LD: head.jsonLd,
    SITE_URL: escapeHtml(config.siteUrl),
    FAQ_HTML: faqHtml,
    FOOTER_LEGAL: courierFooterLegal(config),
    FOOTER_NAV: courierFooterNav(),
    QUOTE_FORM: quoteFormHtml(),
    LOCATION_LINKS: homeLocationsHtml(),
    ALL_LOCATION_LINKS: locationIndexHtml(),
    LOCATION_COUNT: String(LOCATIONS.length),
    SERVICE_LINKS: serviceIndexHtml(),
    GUIDE_LINKS: guideIndexHtml(),
    ROUTE_LINKS: routeIndexHtml(),
    VERIFICATION: verificationTags(config),
    GTM_HEAD: gtmHeadSnippet(),
    GTM_NOSCRIPT: gtmNoscript(),
    COOKIE_BANNER: cookieBannerHtml(),
    HREFLANG: `<link rel="alternate" hreflang="en-GB" href="${escapeHtml(head.canonical)}" />`,
    LEGAL_NAME: escapeHtml(config.legal.name),
    COMPANY_NUMBER: escapeHtml(config.legal.companyNumber),
    JURISDICTION: escapeHtml(config.legal.jurisdiction),
    REGISTERED_ADDRESS: escapeHtml(config.legal.registeredAddress),
    // BOOKING TERMS (public/terms/index.html) ARE A DRAFT AND NEED TERRY'S SOLICITOR'S REVIEW
    // before bookings go live: cancellation charges, this liability limit, the cooling off
    // wording, VAT and the prohibited goods list. See STATUS.md, open work.
    LIABILITY_LIMIT: escapeHtml(config.liabilityLimit || "£500"),
    CITY: escapeHtml(config.city),
    REGION: escapeHtml(config.region),
    YEAR: String(new Date().getFullYear()),
    SERVICE_SUMMARY: escapeHtml(SERVICE_SUMMARY),
    AREA_SUMMARY: escapeHtml(AREA_SUMMARY),
  };
}
