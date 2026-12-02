import { AREA_SUMMARY, SERVICE_SUMMARY, VEHICLES, faqs } from "./content.js";
import { escapeHtml } from "./html.js";
import { hasEmail, hasPhone, mailtoHref, telHref } from "../config.js";

export function pageMeta(path, config) {
  const brand = config.brandName;
  const pages = {
    "/": {
      title: `${brand} | Same-day courier from Leicester`,
      description: `${brand} is a UK same-day courier based in Leicester. Collection and delivery across the East Midlands and UK-wide. Get a quote today.`,
      path: "/",
    },
    "/group": {
      title: "Onarvo Group | Operational software and services",
      description: "Onarvo Group builds and operates software businesses and services companies, including Loaditude, Build Momentum, Digital Garage and The WILD Axis Group.",
      path: "/group",
    },
    "/privacy": {
      title: `Privacy notice | ${brand}`,
      description: `How ${brand} uses the details you send in a quote request. Operated by ${config.legal.name}.`,
      path: "/privacy",
    },
    "/terms": {
      title: `Terms | ${brand}`,
      description: `Terms for requesting a ${brand} same-day courier quote. Operated by ${config.legal.name}.`,
      path: "/terms",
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

function serviceId(config) {
  return `${config.siteUrl}/#service`;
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

function contactPoints(config) {
  const points = [];
  if (hasPhone(config)) {
    points.push({
      "@type": "ContactPoint",
      contactType: "customer service",
      telephone: config.phone,
      areaServed: "GB",
      availableLanguage: "English",
    });
  }
  if (hasEmail(config)) {
    points.push({
      "@type": "ContactPoint",
      contactType: "customer service",
      email: config.email,
      areaServed: "GB",
      availableLanguage: "English",
    });
  }
  return points;
}

export function jsonLd(path, config) {
  const meta = pageMeta(path, config);
  const graph = [];

  if (path === "/") {
    graph.push({
      "@type": "Organization",
      "@id": orgId(config),
      name: config.brandName,
      legalName: config.legal.name,
      url: config.siteUrl,
      parentOrganization: { "@id": `${config.siteUrl}/#legal-entity` },
      description: SERVICE_SUMMARY,
    });
    graph.push(parentOrg(config));

    const local = {
      "@type": ["LocalBusiness", "CourierService"],
      "@id": localId(config),
      name: config.brandName,
      legalName: config.legal.name,
      url: config.siteUrl,
      image: `${config.siteUrl}/og-image.png`,
      parentOrganization: { "@id": `${config.siteUrl}/#legal-entity` },
      address: courierAddress(config),
      areaServed: [
        { "@type": "City", name: config.city },
        { "@type": "AdministrativeArea", name: config.region },
        { "@type": "Country", name: config.country },
      ],
      description: SERVICE_SUMMARY,
    };
    const contacts = contactPoints(config);
    if (contacts.length) local.contactPoint = contacts;
    graph.push(local);

    graph.push({
      "@type": "Service",
      "@id": serviceId(config),
      name: "Same-day courier",
      serviceType: "Same-day courier collection and delivery",
      provider: { "@id": localId(config) },
      areaServed: local.areaServed,
      description: `${SERVICE_SUMMARY} ${AREA_SUMMARY} Vehicles: ${VEHICLES.map((v) => v.name).join(", ")}.`,
      url: `${config.siteUrl}/#quote`,
    });

    graph.push({
      "@type": "FAQPage",
      "@id": `${config.siteUrl}/#faq`,
      mainEntity: faqs(config).map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    });
  }

  if (path === "/group") {
    graph.push({
      "@type": "Organization",
      "@id": `${config.siteUrl}/group#organization`,
      name: "Onarvo Group",
      legalName: config.legal.name,
      url: `${config.siteUrl}/group`,
      description: "UK operator group building software and services businesses.",
    });
  }

  const crumbs = [
    {
      "@type": "ListItem",
      position: 1,
      name: config.brandName,
      item: `${config.siteUrl}/`,
    },
  ];
  if (path !== "/") {
    crumbs.push({
      "@type": "ListItem",
      position: 2,
      name: path === "/group" ? "Onarvo Group" : meta.title.split(" | ")[0],
      item: `${config.siteUrl}${meta.path}`,
    });
  }
  graph.push({
    "@type": "BreadcrumbList",
    "@id": `${config.siteUrl}${meta.path === "/" ? "" : meta.path}#breadcrumb`,
    itemListElement: crumbs,
  });

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}

export function headTags(path, config) {
  const meta = pageMeta(path, config);
  const url = `${config.siteUrl}${meta.path === "/" ? "/" : meta.path + "/"}`.replace(/\/\/$/, "/");
  const canonical = meta.path === "/" ? `${config.siteUrl}/` : `${config.siteUrl}${meta.path}`;
  const json = JSON.stringify(jsonLd(path, config));
  return {
    title: meta.title,
    description: meta.description,
    canonical,
    url: canonical,
    jsonLd: json,
    ogTitle: meta.title,
    ogDescription: meta.description,
    ogImage: `${config.siteUrl}/og-image.png`,
    brandName: config.brandName,
  };
}

export function tokensFor(path, config) {
  const head = headTags(path, config);
  const faqItems = faqs(config);
  const phoneDisplay = hasPhone(config) ? config.phone : "Phone number to be confirmed";
  const emailDisplay = hasEmail(config) ? config.email : "Email address to be confirmed";
  const phoneHref = telHref(config);
  const emailHref = mailtoHref(config);
  const phoneLink = hasPhone(config)
    ? `<a href="${phoneHref}" data-contact="phone">${escapeHtml(phoneDisplay)}</a>`
    : `<span data-contact="phone">${escapeHtml(phoneDisplay)}</span>`;
  const emailLink = hasEmail(config)
    ? `<a href="${emailHref}" data-contact="email">${escapeHtml(emailDisplay)}</a>`
    : `<span data-contact="email">${escapeHtml(emailDisplay)}</span>`;
  const callCta = hasPhone(config)
    ? `<a class="btn btn-secondary" href="${phoneHref}">Call us</a>`
    : "";
  const stickyCall = hasPhone(config)
    ? `<a class="btn btn-secondary" href="${phoneHref}">Call</a>`
    : "";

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
    OG_URL: escapeHtml(head.canonical),
    JSON_LD: head.jsonLd,
    SITE_URL: escapeHtml(config.siteUrl),
    PHONE_DISPLAY: escapeHtml(phoneDisplay),
    EMAIL_DISPLAY: escapeHtml(emailDisplay),
    PHONE_HREF: escapeHtml(phoneHref),
    EMAIL_HREF: escapeHtml(emailHref),
    PHONE_LINK: phoneLink,
    EMAIL_LINK: emailLink,
    CALL_CTA: callCta,
    STICKY_CALL: stickyCall,
    FAQ_HTML: faqHtml,
    LEGAL_NAME: escapeHtml(config.legal.name),
    COMPANY_NUMBER: escapeHtml(config.legal.companyNumber),
    JURISDICTION: escapeHtml(config.legal.jurisdiction),
    REGISTERED_ADDRESS: escapeHtml(config.legal.registeredAddress),
    CITY: escapeHtml(config.city),
    REGION: escapeHtml(config.region),
    TRADING_ADDRESS: escapeHtml(config.tradingAddress || `${config.city} (street address to be confirmed)`),
    YEAR: String(new Date().getFullYear()),
    SERVICE_SUMMARY: escapeHtml(SERVICE_SUMMARY),
    AREA_SUMMARY: escapeHtml(AREA_SUMMARY),
    SITE_CONFIG_JSON: JSON.stringify({
      brandName: config.brandName,
      phone: config.phone,
      email: config.email,
      hasPhone: hasPhone(config),
      hasEmail: hasEmail(config),
      telHref: phoneHref,
      mailtoHref: emailHref,
    }),
  };
}
