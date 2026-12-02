import { routePage } from "./page-factory.js";
import { RECORDS } from "./data/routes.js";

export const ROUTES = RECORDS.map(routePage);