import { locationPage } from "./page-factory.js";
import { CORE } from "./route-gen.js";
import { townPage } from "./town-gen.js";
import { RECORDS as A } from "./data/locations-a.js";
import { RECORDS as B } from "./data/locations-b.js";
import { RECORDS as C } from "./data/locations-c.js";

const HAND = [...A, ...B, ...C];
const HAND_SLUGS = new Set(HAND.map((record) => record.slug));

/** Slugs of every location page, hand-written or generated. */
export const LOCATION_SLUGS = new Set([...HAND_SLUGS, ...CORE.map((town) => town.slug)]);

// Core towns without a hand-written page get one from lib/town-gen.js.
const GENERATED = CORE.filter((town) => !HAND_SLUGS.has(town.slug)).map((town) => townPage(town, LOCATION_SLUGS));

export const LOCATIONS = [...HAND, ...GENERATED].map(locationPage);
