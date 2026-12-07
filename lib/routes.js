import { routePage } from "./page-factory.js";
import { RECORDS } from "./data/routes.js";
import { LOCATION_SLUGS } from "./locations.js";
import { buildRoutes } from "./route-gen.js";

// Hand-written corridors (lib/data/routes.js) plus every generated pair.
export const ROUTES = buildRoutes(RECORDS, LOCATION_SLUGS).map(routePage);
