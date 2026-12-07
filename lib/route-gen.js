/**
 * Programmatic route pages: /routes/<from>-to-<to>.
 *
 * Which pairs get a page (see lib/data/places.js for the tiers):
 *   - every core town to every other core town, when the run is at least
 *     MIN_ROUTE_MILES by road (shorter hops are covered by the town pages);
 *   - every core town to every major UK city;
 *   - the six main origins to the secondary destinations.
 *
 * Every sentence is chosen from real attributes of the pair: road miles and
 * drive time (lib/geo.js), compass direction, distance band, how far the van
 * has to drive from our Leicester base before it collects and after it
 * delivers, the roads at each end, emission zones, ports and crossings. No
 * price appears unless the snapshot in lib/data/prices-snapshot.json has one.
 *
 * The 12 hand-written corridor records in lib/data/routes.js keep their own
 * copy; they gain the computed facts box and the same internal links.
 */
import { CONTENT_DATE, NEW_CONTENT_DATE } from "./copy.js";
import {
  direction,
  distanceBand,
  driveMinutes,
  formatRange,
  latestCollectionFor5pm,
  roadMiles,
  straightMiles,
} from "./geo.js";
import { PLACES } from "./data/places.js";
import { routePrice } from "./prices.js";

export const MIN_ROUTE_MILES = 10;
export const MAIN_ORIGINS = ["leicester", "nottingham", "derby", "coventry", "northampton", "birmingham"];

const BY_SLUG = new Map(PLACES.map((place) => [place.slug, place]));
export const BASE = BY_SLUG.get("leicester");

export function place(slug) {
  return BY_SLUG.get(slug) || null;
}

export const CORE = PLACES.filter((p) => p.tier === "core");
export const MAJOR = PLACES.filter((p) => p.tier === "major");
export const SECONDARY = PLACES.filter((p) => p.tier === "secondary");

export function routeSlug(from, to) {
  return `${from.slug}-to-${to.slug}`;
}

/** Every [from, to] pair that gets a route page, in a stable order. */
export function routePairs() {
  const pairs = [];
  for (const from of CORE) {
    for (const to of CORE) {
      if (from === to) continue;
      if (roadMiles(from, to) < MIN_ROUTE_MILES) continue;
      pairs.push([from, to]);
    }
    for (const to of MAJOR) pairs.push([from, to]);
    if (MAIN_ORIGINS.includes(from.slug)) {
      for (const to of SECONDARY) pairs.push([from, to]);
    }
  }
  return pairs;
}

export function routeFacts(from, to) {
  const miles = roadMiles(from, to);
  const drive = driveMinutes(from, to);
  const fromBase = from.base ? 0 : roadMiles(BASE, from);
  const toBase = to.base ? 0 : roadMiles(to, BASE);
  return {
    miles,
    straight: Math.round(straightMiles(from, to)),
    drive,
    driveText: formatRange(drive),
    band: distanceBand(miles),
    direction: direction(from, to),
    fromBase,
    fromBaseDrive: from.base ? null : formatRange(driveMinutes(BASE, from)),
    toBase,
    latest: latestCollectionFor5pm(drive),
  };
}

function cap(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function sentence(text) {
  const t = cap(String(text).trim());
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

const BAND_RUN = {
  local:
    "That is a short hop. On a clear road the driving is the smaller part of the job; the time goes on the collection, loading and finding the right door at the other end.",
  regional:
    "That is a regional run that fits inside a working day, with room either side for a collection that runs late or a queue at goods-in.",
  "cross-country":
    "That is a cross-country run of a few hours. A morning collection leaves room for traffic; an afternoon one needs a delivery address that stays open late.",
  long: "That is a long run. It takes most of a morning or an afternoon of driving, so same-day depends on an early enough collection.",
  "very-long":
    "That is one of the longest same-day runs we quote: a full day of driving for one van, so it needs a morning collection and a delivery site that will take goods in the evening if the roads are slow.",
};

const BAND_TIMING = {
  local: "Short runs like this are the jobs most likely to still be possible when the request comes in after lunch.",
  regional: "A request in the morning usually leaves plenty of day; one sent mid-afternoon depends on how late the delivery site stays open.",
  "cross-country": "Send the request as early as you can. The earlier the collection, the more of the day is left for traffic.",
  long: "This is a morning job. A request that arrives after lunch is more likely to be quoted for an evening drop or the next morning.",
  "very-long": "This is a first-thing job. If the goods are not ready until late morning, the honest answer may be an evening delivery or the next day.",
};

const BAND_LABEL = {
  local: "Short hop",
  regional: "Regional run",
  "cross-country": "Cross-country run",
  long: "Long run",
  "very-long": "Very long run",
};

function runSection(from, to, f) {
  const leave = from.roads ? `Vans leave ${from.name} on ${from.roads}` : `Vans leave ${from.name}`;
  const arrive = to.approach
    ? `, and reach ${to.name} by ${to.approach}.`
    : to.roads
      ? `, and arrive in ${to.name} on ${to.roads}.`
      : `, and head ${f.direction} to ${to.name}.`;
  return {
    h2: `The ${from.name} to ${to.name} run`,
    paragraphs: [
      `${to.name} is ${f.direction} of ${from.name}, about ${f.miles} miles by road and ${f.straight} miles in a straight line. Driving takes ${f.driveText} off-peak. ${BAND_RUN[f.band]}`,
      `${leave}${arrive} The exact roads depend on the two postcodes and the traffic on the day, which is why the quote is worked out from your addresses, not from the town names.`,
    ],
  };
}

function baseSection(from, to, f) {
  const paragraphs = [];
  if (from.base) {
    const back = to.base
      ? ""
      : ` After the drop in ${to.name} it has about ${f.toBase} miles back to Leicester${f.band === "long" || f.band === "very-long" ? ", and that return leg is part of what a long one-way run costs" : ""}.`;
    paragraphs.push(`The van starts in Leicester, so there is no positioning run before the collection.${back}`);
  } else {
    let first = `Our vans start the day in Leicester. Before collecting in ${from.name}, the van drives about ${f.fromBase} miles to get there, ${f.fromBaseDrive} off-peak.`;
    if (to.base) {
      first += ` After the drop it is already home, so this direction suits a Leicester van well: the drive out to ${from.name} is the only empty leg.`;
    } else {
      first += ` After the drop in ${to.name} it has about ${f.toBase} miles back to Leicester.`;
    }
    paragraphs.push(first);
    // When the job ends at base the comparison below means nothing.
    if (!to.base && f.fromBase < 20) {
      paragraphs.push(`${from.name} is close enough to our base that the drive to the collection adds little to the job.`);
    } else if (!to.base && f.fromBase > f.miles) {
      paragraphs.push(
        `Here the drive to the collection is longer than the ${from.name} to ${to.name} run itself. That is why the timing you need matters so much to whether we can do it today.`
      );
    } else if (!to.base) {
      paragraphs.push(
        `The drive out to ${from.name} is shorter than the run to ${to.name}, so most of the day goes on your job rather than on getting to it.`
      );
    }
  }
  return { h2: "Starting from our Leicester base", paragraphs };
}

function endsSection(from, to) {
  const paragraphs = [];
  const collectBits = [sentence(from.collect)];
  if (from.area) collectBits.push(`${from.name} postcodes start ${from.area}.`);
  if (from.zone) collectBits.push(`On the collection side, ${from.zone}.`);
  paragraphs.push(collectBits.join(" "));

  const deliverBits = [];
  if (to.deliver) deliverBits.push(`At the other end, ${to.deliver}.`);
  if (to.zone) deliverBits.push(`${sentence(to.zone)} Put the full delivery postcode on the form, because it decides which van we can send.`);
  if (to.port)
    deliverBits.push(`${sentence(to.port)} Port sites have gatehouses and security checks, so include the unit name, any booking reference and a contact.`);
  if (to.crossing) deliverBits.push(`${sentence(to.crossing)} It is part of the cost of the run.`);
  if (deliverBits.length) paragraphs.push(deliverBits.join(" "));

  return { h2: `Collecting in ${from.name}, delivering to ${to.name}`, paragraphs };
}

function timingSection(from, to, f) {
  const first = f.latest
    ? `As a rough guide, for a delivery in ${to.name} by 5pm the van needs to be loaded in ${from.name} by about ${f.latest}. That allows for the slower end of the drive time plus half an hour to load and find the drop. It is a rule of thumb, not a booking cut-off.`
    : `This run is long enough that a 5pm delivery in ${to.name} would need the van loaded in ${from.name} before 7am. In practice that means an early collection for an evening delivery, or a first-thing slot the next day if the delivery site closes early.`;
  return {
    h2: `Timing a same-day ${from.name} to ${to.name} job`,
    paragraphs: [first, BAND_TIMING[f.band]],
  };
}

function vanSection(from, to, f) {
  const long = f.band === "long" || f.band === "very-long";
  const dock = to.port || /warehouse|distribution|slot/i.test(to.deliver || "");
  return {
    h2: `Which van for ${from.name} to ${to.name}`,
    paragraphs: [
      long
        ? `On a run of about ${f.miles} miles, the smallest van that safely takes the load is usually the right ask: it is quicker on the motorway and costs less to run. Describe the load honestly so we do not send a van that is too small.`
        : `Pick the van by the load, not the distance. Describe the item and weight honestly on the form so we send a van that fits first time.`,
    ],
    table: {
      caption: `Vans for a same-day ${from.name} to ${to.name} job`,
      headers: ["Van", "Typical load", `On this run`],
      rows: [
        ["Small van", "Documents, a few boxes, parts and samples", long ? "The usual choice for urgent paperwork and parts over this distance" : "The quickest option for paperwork and small parts"],
        ["SWB", "Mixed parcels and everyday trade drops", "Takes more boxes with the same timing as a small van"],
        ["LWB", "Bulkier loads and long items", "For long lengths or a larger trade order"],
        ["Luton", "Pallets, retail stock and furniture, often with a tail lift", dock ? `Ask for a tail lift if the ${to.name} site has no dock` : "For a pallet or a single large item"],
      ],
    },
  };
}

function priceSection(from, to, price) {
  if (!price) return null;
  return {
    h2: `${from.name} to ${to.name} courier price`,
    paragraphs: [
      `From ${price.label} excluding VAT for a small van, from our pricing data on ${price.asOf}. That is a starting point between the two town centres, not a quote. Your price is worked out from your own postcodes, the load and the time you need it, and it can be higher.`,
    ],
  };
}

function faqsFor(from, to, f, price) {
  const faqs = [
    {
      q: `How far is ${from.name} to ${to.name} by road?`,
      a: `About ${f.miles} miles by road between the town centres, or ${f.straight} miles in a straight line. Your own distance depends on the two postcodes.`,
    },
    {
      q: `How long does a same-day courier take from ${from.name} to ${to.name}?`,
      a: `The driving is ${f.driveText} off-peak. Add the collection, loading and the last streets at the delivery end. It is an approximate driving time, not a delivery promise.`,
    },
    {
      q: `Can you collect in ${from.name} and deliver to ${to.name} today?`,
      a: f.latest
        ? `It can be, when a van of the right size is free. For a 5pm delivery the van needs to be loaded in ${from.name} by about ${f.latest}. Send the form and we reply with a quote, or tell you honestly if today will not work.`
        : `Only with an early start. This is a full day of driving, so it needs a collection first thing for an evening delivery. Send the form and we reply with a quote, or tell you honestly if today will not work.`,
    },
    {
      q: `How much does a same-day courier from ${from.name} to ${to.name} cost?`,
      a: price
        ? `From ${price.label} excluding VAT for a small van, from our pricing data on ${price.asOf}. Your quote depends on the exact postcodes, the load and the timing, and it can be higher.`
        : `We work out each quote from both postcodes, the load, the weight band and when you need it. Send the form and the price comes back by email. You are not booked until you accept.`,
    },
  ];
  if (to.zone) {
    faqs.push({
      q: `Does the emission zone affect a delivery in ${to.name}?`,
      a: `${sentence(to.zone)} Put the full delivery postcode on the form so we can send a van that suits it.`,
    });
  } else if (to.port) {
    faqs.push({
      q: `Can you deliver to the port at ${to.name}?`,
      a: `We deliver to port-side sites when you give us the unit, any booking reference and a contact. ${sentence(to.port)}`,
    });
  } else if (!from.base) {
    faqs.push({
      q: `Where does the van start for a ${from.name} collection?`,
      a: `In Leicester, about ${f.fromBase} miles from ${from.name}. That drive comes before your collection, so the earlier you ask, the more of the day is left.`,
    });
  }
  faqs.push({
    q: `Which van should I choose for ${from.name} to ${to.name}?`,
    a: `The smallest van that safely takes the load: a small van for documents and parts, SWB or LWB for more boxes or long items, and a Luton for pallets and furniture. Describe the load on the form and we will say if it needs something bigger.`,
  });
  return faqs;
}

function relatedRouteSlugs(from, to, existing) {
  const out = [];
  const add = (slug) => {
    if (existing.has(slug) && !out.includes(slug) && slug !== routeSlug(from, to)) out.push(slug);
  };
  add(routeSlug(to, from));
  const byDistanceTo = (target) => (a, b) => straightMiles(a, target) - straightMiles(b, target);
  // Same origin, destinations near this one.
  for (const other of [...PLACES].sort(byDistanceTo(to)).slice(0, 6)) add(routeSlug(from, other));
  // Origins near this one, same destination.
  for (const other of [...CORE].sort(byDistanceTo(from)).slice(0, 4)) add(routeSlug(other, to));
  return out.slice(0, 4);
}

function servicesFor(to, f) {
  if (to.port) return ["urgent-pallet-delivery", "business-to-business-courier"];
  if (f.band === "long" || f.band === "very-long") return ["dedicated-direct-courier", "document-courier"];
  if (f.band === "local") return ["urgent-same-day-courier", "parcel-courier"];
  return ["same-day-van-courier", "business-to-business-courier"];
}

function guidesFor(f) {
  if (f.band === "long" || f.band === "very-long") return ["collection-cut-off-times-for-same-day"];
  if (f.band === "local") return ["how-fast-can-a-courier-collect"];
  return ["what-affects-a-same-day-courier-quote"];
}

function generatedRoute(from, to, existing, locationSlugs) {
  const slug = routeSlug(from, to);
  const f = routeFacts(from, to);
  const price = routePrice(slug);
  const priceIntro = price ? ` Prices start from ${price.label} excluding VAT for a small van.` : "";
  const intro = `A same-day courier from ${from.name} to ${to.name} covers about ${f.miles} road miles, usually ${f.driveText} of driving off-peak.${priceIntro} We collect in ${from.name} and deliver to ${to.name} the same day in a small van, SWB, LWB or Luton, when a van is free and the day allows. Send both postcodes for a quote.`;
  const descPrice = price ? ` From ${price.label} ex VAT.` : "";
  const sections = [
    runSection(from, to, f),
    baseSection(from, to, f),
    endsSection(from, to),
    timingSection(from, to, f),
    vanSection(from, to, f),
    priceSection(from, to, price),
  ].filter(Boolean);
  return {
    slug,
    name: `${from.name} to ${to.name}`,
    from: from.name,
    to: to.name,
    fromSlug: from.slug,
    toSlug: to.slug,
    generated: true,
    title: `${from.name} to ${to.name} same-day courier | Same Day Courier`,
    description: `Same-day van courier from ${from.name} to ${to.name}: about ${f.miles} road miles, ${f.driveText} off-peak.${descPrice} Small van to Luton. Send both postcodes for a quote.`,
    h1: `${from.name} to ${to.name} same-day courier`,
    intro,
    summary: `${f.miles} road miles, ${f.driveText} off-peak. ${BAND_LABEL[f.band]}.`,
    sections,
    faqs: faqsFor(from, to, f, price),
    nearby: [from.slug, to.slug].filter((s) => locationSlugs.has(s)),
    services: servicesFor(to, f),
    guides: guidesFor(f),
    routes: relatedRouteSlugs(from, to, existing),
    hubPaths: [`/routes/from/${from.slug}`],
    facts: f,
    price,
    datePublished: NEW_CONTENT_DATE,
    dateModified: NEW_CONTENT_DATE,
  };
}

/**
 * Builds every route record. `handRecords` are the hand-written corridors;
 * they keep their copy and gain facts, price and links.
 */
export function buildRoutes(handRecords, locationSlugs) {
  const pairs = routePairs();
  const existing = new Set(pairs.map(([a, b]) => routeSlug(a, b)));
  const hand = new Map(handRecords.map((record) => [record.slug, record]));
  for (const record of handRecords) existing.add(record.slug);

  const out = [];
  for (const [from, to] of pairs) {
    const slug = routeSlug(from, to);
    const record = hand.get(slug);
    if (record) {
      out.push({
        ...record,
        facts: routeFacts(from, to),
        price: routePrice(slug),
        hubPaths: [`/routes/from/${from.slug}`],
        routes: [...new Set([...(record.routes || []), ...relatedRouteSlugs(from, to, existing)])].filter((s) => existing.has(s)),
        datePublished: record.datePublished || CONTENT_DATE,
        dateModified: record.dateModified || CONTENT_DATE,
      });
      hand.delete(slug);
    } else {
      out.push(generatedRoute(from, to, existing, locationSlugs));
    }
  }
  // Any hand record outside the generated pairs is kept as written.
  for (const record of hand.values()) out.push(record);
  return out;
}

/** Destinations for the table on a town page: nearest core towns, then key cities. */
export function townTableDestinations(from) {
  const near = CORE.filter((p) => p !== from && roadMiles(from, p) >= MIN_ROUTE_MILES)
    .sort((a, b) => straightMiles(from, a) - straightMiles(from, b))
    .slice(0, 5);
  const cities = ["london", "birmingham", "manchester", "leeds", "bristol", "felixstowe"]
    .map(place)
    .filter((p) => p && p !== from && !near.includes(p));
  return [...near, ...cities];
}
