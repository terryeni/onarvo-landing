import { hubPage } from "./page-factory.js";
import { NEW_CONTENT_DATE } from "./copy.js";
import { place } from "./route-gen.js";
import { ROUTES } from "./routes.js";

/**
 * One hub per origin town: /routes/from/<town>. The /routes hub lists these,
 * and each lists every route from the town (nearest first) and every route
 * into it, so no route page is more than three clicks from the home page.
 */
const ORIGINS = [...new Set(ROUTES.map((route) => route.fromSlug))];

export const ROUTE_HUBS = ORIGINS.map((slug) => {
  const town = place(slug);
  const name = town ? town.name : ROUTES.find((r) => r.fromSlug === slug).from;
  const count = ROUTES.filter((r) => r.fromSlug === slug).length;
  return hubPage({
    slug: `from-${slug}`,
    path: `/routes/from/${slug}`,
    name: `Routes from ${name}`,
    listKind: "routes-from",
    originSlug: slug,
    originName: name,
    parent: { name: "Routes", path: "/routes" },
    title: `Same-day courier routes from ${name} | Same Day Courier`,
    description: `${count} same-day courier routes from ${name}, with approximate road miles and off-peak drive times. Pick a route, then send both postcodes for a quote.`,
    h1: `Same-day courier routes from ${name}`,
    intro: `Every same-day route we have a page for that starts in ${name}, nearest first, with approximate road miles and off-peak drive times from the town centre. Distances are estimates and drive times are not delivery promises. If your destination is not listed, the quote form still works for it.`,
    summary: `${count} same-day routes from ${name}, nearest first.`,
    datePublished: NEW_CONTENT_DATE,
    dateModified: NEW_CONTENT_DATE,
  });
});
