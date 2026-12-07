import { CONTENT_DATE } from "./copy.js";
import { servicePage } from "./page-factory.js";
import { RECORDS } from "./data/services.js";
import { place } from "./route-gen.js";
import { ROUTES } from "./routes.js";
import { SERVICE_ANGLES, SERVICE_TOWNS, serviceTownPage } from "./service-town-gen.js";

export const SERVICES = RECORDS.map(servicePage);

const ROUTE_SLUGS = new Set(ROUTES.map((route) => route.slug));

function serviceTownFactory(data) {
  return {
    ...data,
    kind: "service-location",
    path: `/services/${data.slug}`,
    datePublished: data.datePublished || CONTENT_DATE,
    dateModified: data.dateModified || CONTENT_DATE,
  };
}

/** /services/<service>/<town> pages, with links to the same town's other services and nearby towns. */
export const SERVICE_LOCATIONS = Object.keys(SERVICE_ANGLES)
  .flatMap((serviceSlug) => SERVICE_TOWNS.map((townSlug) => serviceTownPage(serviceSlug, place(townSlug), ROUTE_SLUGS)))
  .map(serviceTownFactory)
  .map((page, _, all) => ({
    ...page,
    relatedPaths: [
      ...all.filter((p) => p.townSlug === page.townSlug && p !== page).map((p) => p.path),
      ...all.filter((p) => p.serviceSlug === page.serviceSlug && p !== page).slice(0, 3).map((p) => p.path),
    ],
  }));
