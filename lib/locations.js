import { locationPage } from "./page-factory.js";
import { RECORDS as A } from "./data/locations-a.js";
import { RECORDS as B } from "./data/locations-b.js";
import { RECORDS as C } from "./data/locations-c.js";

export const LOCATIONS = [...A, ...B, ...C].map(locationPage);
