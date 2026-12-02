import { servicePage } from "./page-factory.js";
import { RECORDS } from "./data/services.js";

export const SERVICES = RECORDS.map(servicePage);
