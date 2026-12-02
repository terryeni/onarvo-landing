import { guidePage } from "./page-factory.js";
import { RECORDS as A } from "./data/guides-a.js";
import { RECORDS as B } from "./data/guides-b.js";

export const GUIDES = [...A, ...B].map(guidePage);
