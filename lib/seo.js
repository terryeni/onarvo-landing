import { AREA_SUMMARY, SERVICE_SUMMARY, VEHICLES, faqs } from "./content.js";
import { escapeHtml } from "./html.js";
import { getSeoPage, guideIndexHtml, locationIndexHtml, serviceIndexHtml } from "./pages.js";
import { quoteFormHtml } from "./quote-form.js";

export function pageMeta(path, config) {
  const brand = config.brandName;
  const generated = getSeoPage(path);
  if (generated) {
    return {
      title: generated.title,
      description: generated.description,
      path: generated.path,
    };
  }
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

function serviceId(config, path = "/") {
  if (path === "/") return `${config.siteUrl}/#service`;
  return `${config.siteUrl}${path}#service`;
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

function breadcrumbList(path, config, meta) {
  const crumbs = [
    {
      "@type": "ListItem",
      position: 1,
      name: config.brandName,
      item: `${config.siteUrl}/`,
    },
  ];
  if (path !== "/") {
    const generated = getSeoPage(path);
    crumbs.push({
      "@type": "ListItem",
      position: 2,
      name: generated ? generated.name || generated.h1 : path === "/group" ? "Onarvo Group" : meta.title.split(" | ")[0],
      item: `${config.siteUrl}${meta.path}`,
    });
  }
  return {
    "@type": "BreadcrumbList",
    "@id": `${config.siteUrl}${meta.path === "/" ? "" : meta.path}#breadcrumb`,
    itemListElement: crumbs,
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
      "@type": "Organization",
      "@id": orgId(config),
      name: config.brandName,
      legalName: config.legal.name,
      url: config.siteUrl,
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
  } else if (path === "/group") {
    graph.push({
      "@type": "Organization",
      "@id": `${config.siteUrl}/group#organization`,
      name: "Onarvo Group",
      legalName: config.legal.name,
      url: `${config.siteUrl}/group`,
      description: "UK operator group building software and services businesses.",
    });
  } else if (generated) {
    const areaServed =
      generated.kind === "location"
        ? { "@type": "City", name: generated.name }
        : [
            { "@type": "City", name: config.city },
            { "@type": "AdministrativeArea", name: config.region },
            { "@type": "Country", name: config.country },
          ];
    graph.push({
      "@type": "Service",
      "@id": serviceId(config, generated.path),
      name: generated.serviceName,
      serviceType: generated.serviceType,
      provider: providerRef(config),
      areaServed,
      description: generated.intro,
      url: `${config.siteUrl}${generated.path}`,
    });
    graph.push(faqNode(generated.path, config, generated.faqs || []));
  }

  graph.push(breadcrumbList(path, config, meta));

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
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
    OG_URL: escapeHtml(head.canonical),
    JSON_LD: head.jsonLd,
    SITE_URL: escapeHtml(config.siteUrl),
    FAQ_HTML: faqHtml,
    QUOTE_FORM: quoteFormHtml(),
    LOCATION_LINKS: locationIndexHtml(),
    SERVICE_LINKS: serviceIndexHtml(),
    GUIDE_LINKS: guideIndexHtml(),
    LEGAL_NAME: escapeHtml(config.legal.name),
    COMPANY_NUMBER: escapeHtml(config.legal.companyNumber),
    JURISDICTION: escapeHtml(config.legal.jurisdiction),
    REGISTERED_ADDRESS: escapeHtml(config.legal.registeredAddress),
    CITY: escapeHtml(config.city),
    REGION: escapeHtml(config.region),
    YEAR: String(new Date().getFullYear()),
    SERVICE_SUMMARY: escapeHtml(SERVICE_SUMMARY),
    AREA_SUMMARY: escapeHtml(AREA_SUMMARY),
  };
}
