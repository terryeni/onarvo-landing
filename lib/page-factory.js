import { CONTENT_DATE } from "./copy.js";

export function locationPage(data) {
  return {
    ...data,
    kind: "location",
    path: `/locations/${data.slug}`,
    serviceType: data.serviceType || "Same-day courier",
    serviceName: data.serviceName || `Same-day courier in ${data.name}`,
    datePublished: data.datePublished || CONTENT_DATE,
    dateModified: data.dateModified || CONTENT_DATE,
  };
}

export function servicePage(data) {
  return {
    ...data,
    kind: "service",
    path: `/services/${data.slug}`,
    serviceName: data.serviceName || data.name,
    serviceType: data.serviceType || data.name,
    datePublished: data.datePublished || CONTENT_DATE,
    dateModified: data.dateModified || CONTENT_DATE,
  };
}

export function guidePage(data) {
  return {
    ...data,
    kind: "guide",
    path: `/guides/${data.slug}`,
    datePublished: data.datePublished || CONTENT_DATE,
    dateModified: data.dateModified || CONTENT_DATE,
  };
}

export function routePage(data) {
  return {
    ...data,
    kind: "route",
    path: `/routes/${data.slug}`,
    serviceType: data.serviceType || "Same-day courier",
    serviceName: data.serviceName || `${data.from} to ${data.to} same-day courier`,
    datePublished: data.datePublished || CONTENT_DATE,
    dateModified: data.dateModified || CONTENT_DATE,
  };
}

export function hubPage(data) {
  return {
    ...data,
    kind: "hub",
    path: data.path,
    datePublished: data.datePublished || CONTENT_DATE,
    dateModified: data.dateModified || CONTENT_DATE,
  };
}
