/**
 * Service x town pages: /services/<service>/<town>.
 *
 * Only where the demand is real and the page can say something specific:
 * four services people search with a town name (urgent, documents, pallets,
 * business-to-business) for the eight main towns. No medical courier page:
 * this courier does not run one, and the services hub says so.
 *
 * Copy comes from the service (what it is and is not, which van, what to
 * send), the town (collection and delivery notes, roads, postcode area,
 * distance from base) and computed example runs from that town.
 */
import { NEW_CONTENT_DATE } from "./copy.js";
import { driveMinutes, formatRange, latestCollectionFor5pm, roadMiles } from "./geo.js";
import { BASE, place, routeFacts, routeSlug } from "./route-gen.js";

export const SERVICE_TOWNS = [
  "leicester",
  "nottingham",
  "derby",
  "coventry",
  "northampton",
  "birmingham",
  "loughborough",
  "milton-keynes",
];

/** Per service: words, van and the runs worth showing as examples. */
export const SERVICE_ANGLES = {
  "urgent-same-day-courier": {
    guide: "how-to-get-an-urgent-courier-today",
    limits:
      "If the job can wait until tomorrow, a next-day parcel service will usually cost less, and we would rather say so than sell you a van. Urgent same-day earns its price when something stops without it: a line, a site, a sale or a deadline.",
    short: "Urgent courier",
    phrase: "urgent same-day courier",
    title: (t) => `Urgent courier ${t}, same day | Same Day Courier`,
    h1: (t) => `Urgent same-day courier in ${t}`,
    what: "a commercial job that cannot wait until tomorrow: a part, a pack, a parcel, a pallet or a single item that has to move today. Urgent is the clock, not an ambulance or a medical transfer",
    van: "Most urgent jobs go in a small van or SWB because they are quickest to load and on the road. A pallet or a large item needs a Luton, so say so on the form",
    ask: "Mark the form ASAP or today by a time, and say what happens if it is late: a stopped line, a missed sailing, a closing store",
    examples: ["london", "birmingham", "manchester"],
    faq: (t) => ({
      q: `How quickly can an urgent courier collect in ${t}?`,
      a: `It depends on a free van of the right size and the drive from our Leicester base. We will not promise a collection time we cannot keep; the reply tells you when we can be there, or that we cannot do it today.`,
    }),
  },
  "document-courier": {
    guide: "document-vs-parcel-courier",
    limits:
      "If the papers can be scanned and signed electronically, that is quicker than any van. A courier is for originals, wet signatures, sealed tenders and anything that has to be handed over in person.",
    short: "Document courier",
    phrase: "same-day document courier",
    title: (t) => `Document courier ${t}, same day | Same Day Courier`,
    h1: (t) => `Same-day document courier in ${t}`,
    what: "a van run for contracts, deeds, tenders, board packs and signed originals that have to arrive today. It is not a motorcycle hop and not a tracked pouch product",
    van: "Documents go in a small van, usually on a direct run so the pack is not waiting behind other stops. Say if it must be handed to a named person",
    ask: "Give the name of the person who must sign for it at the delivery end, the building and floor, and any reception or security step",
    examples: ["london", "birmingham", "leeds"],
    faq: (t) => ({
      q: `Can a document from ${t} be handed to a named person?`,
      a: `Yes, if you give us the name, the building and any reception step on the form. If the person is not there, we tell you before deciding what to do with the pack.`,
    }),
  },
  "urgent-pallet-delivery": {
    guide: "how-same-day-pallet-delivery-works",
    limits:
      "If the pallet can wait a day or two, a pallet network is usually cheaper. Same-day is for the pallet that holds up a site, a store or a production line today, or one that cannot sit in a hub overnight.",
    short: "Urgent pallet delivery",
    phrase: "urgent same-day pallet delivery",
    title: (t) => `Urgent pallet delivery ${t}, same day | Same Day Courier`,
    h1: (t) => `Urgent pallet delivery from ${t}`,
    what: "a single pallet collected and delivered the same day on a suitable vehicle, usually a Luton, often with a tail lift. It is not a pallet network with an overnight hub",
    van: "A standard pallet usually needs a Luton with a tail lift, unless both ends have a dock or a forklift. Give the pallet size, height and weight so we send a van that can take it",
    ask: "Say whether each end has a dock, a forklift or neither, the pallet size and weight, and the goods-in window at the delivery site",
    examples: ["felixstowe", "manchester", "london"],
    faq: (t) => ({
      q: `Do I need a dock to send a pallet from ${t}?`,
      a: `No. Without a dock or forklift we send a van with a tail lift, if the pallet weight and size suit it. Tell us what each end has on the form.`,
    }),
  },
  "business-to-business-courier": {
    guide: "regular-b2b-collections",
    limits:
      "Regular runs are quoted the same way as one-off jobs and still checked against the day. If a site needs a fixed daily collection at the same minute, say so up front so we can tell you honestly whether we can cover it.",
    short: "B2B courier",
    phrase: "business-to-business same-day courier",
    title: (t) => `B2B courier ${t}, same day | Same Day Courier`,
    h1: (t) => `Business-to-business same-day courier in ${t}`,
    what: "parts, samples, stock and paperwork moving between sites that run to clocks: goods-in windows, production lines and stores that close. You do not need an account to ask",
    van: "Trade jobs range from a box of parts in a small van to a pallet in a Luton. Match the van to the heaviest thing on the job",
    ask: "Give a contact at each site, any booking or purchase order reference, and the goods-in hours at the delivery end",
    examples: ["birmingham", "sheffield", "london"],
    faq: (t) => ({
      q: `Do I need a trade account for business deliveries from ${t}?`,
      a: `No. Send the form for each job with your company details in the notes. Regular runs are quoted the same way, from the postcodes and timing.`,
    }),
  },
};

function cap(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function sentence(text) {
  const t = cap(String(text).trim());
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

function exampleRows(town, angle) {
  const picks = angle.examples.map(place).filter((p) => p && p !== town);
  if (town.slug !== "leicester") picks.unshift(BASE);
  return picks.slice(0, 3).map((to) => ({ to, f: routeFacts(town, to) }));
}

export function serviceTownPage(serviceSlug, town, routeSlugs) {
  const angle = SERVICE_ANGLES[serviceSlug];
  const fromBase = town.base ? 0 : roadMiles(BASE, town);
  const baseDrive = town.base ? null : formatRange(driveMinutes(BASE, town));
  const examples = exampleRows(town, angle);
  const first = examples[0];
  const latest = first ? latestCollectionFor5pm(first.f.drive) : null;
  const where = town.base
    ? `Leicester is our base, so a ${angle.phrase} job here starts with no drive to the collection.`
    : `${town.name} is about ${fromBase} road miles from our Leicester base, ${baseDrive} off-peak, and that drive comes before the collection.`;

  const intro = `${cap(angle.phrase)} in ${town.name} means ${angle.what}. ${where} Send both postcodes on the form and we reply by email with a quote, or tell you honestly if today will not work.`;

  const sections = [
    {
      h2: `${angle.short} work in ${town.name}`,
      paragraphs: [
        `${sentence(town.collect)} Postcodes here start ${town.area}, and the main roads are ${town.roads}.`,
        `For drops into ${town.name}, ${town.deliver}.${town.zone ? ` ${sentence(town.zone)}` : ""}`,
      ],
    },
    {
      h2: `When ${angle.phrase} is the right call in ${town.name}`,
      paragraphs: [
        angle.limits,
        town.base
          ? `Because the van starts in Leicester, a Leicester collection leaves the most of the day for the delivery end of any town we cover.`
          : fromBase < 20
            ? `${town.name} is close to our Leicester base, so the drive to the collection is a small part of the job and afternoon requests can still work.`
            : `${town.name} is about ${fromBase} miles from our Leicester base, so the earlier the request comes in, the more of the day is left once the van has arrived.`,
      ],
    },
    {
      h2: "Which van, and what to tell us",
      paragraphs: [`${sentence(angle.van)} ${sentence(angle.ask)}`],
    },
    {
      h2: `Example runs from ${town.name}`,
      paragraphs: [
        latest
          ? `As a rough guide, ${town.name} to ${first.to.name} needs the van loaded by about ${latest} for a 5pm delivery. The table shows approximate road miles and off-peak driving from the town centre. Your own job is quoted from your postcodes.`
          : `The table shows approximate road miles and off-peak driving from the town centre. Your own job is quoted from your postcodes.`,
      ],
      table: {
        caption: `${angle.short} runs from ${town.name}`,
        headers: ["To", "Road miles", "Drive time, off-peak"],
        rows: examples.map(({ to, f }) => [to.name, `About ${f.miles}`, cap(f.driveText)]),
      },
    },
  ];

  const faqs = [
    angle.faq(town.name),
    {
      q: `What does a ${angle.phrase} from ${town.name} cost?`,
      a: `Each job is quoted from both postcodes, the load, the weight band and the timing. There is no ${town.name} rate card. Send the form and the price comes back by email.`,
    },
    {
      q: `Is ${town.name} inside your same-day area?`,
      a: town.base
        ? `Yes. Leicester is our base, and East Midlands work is the everyday pattern.`
        : `Yes. ${town.name} is about ${fromBase} miles from our Leicester base. Same-day still depends on a free van and enough of the day left for the delivery end.`,
    },
  ];

  const routes = examples.map(({ to }) => routeSlug(town, to)).filter((slug) => routeSlugs.has(slug));
  const otherServices = Object.keys(SERVICE_ANGLES).filter((s) => s !== serviceSlug);

  return {
    slug: `${serviceSlug}/${town.slug}`,
    serviceSlug,
    townSlug: town.slug,
    name: `${angle.short} in ${town.name}`,
    serviceName: `${cap(angle.phrase)} in ${town.name}`,
    serviceType: cap(angle.phrase),
    townName: town.name,
    generated: true,
    title: angle.title(town.name),
    description: `${cap(angle.phrase)} in ${town.name} (${town.area}) from our Leicester base. ${angle.short === "Document courier" ? "Direct van runs for signed originals." : "Small van to Luton."} Send both postcodes for a quote by email.`,
    h1: angle.h1(town.name),
    intro,
    summary: `${cap(angle.phrase)} for ${town.name} jobs, quoted from your postcodes.`,
    sections,
    faqs,
    nearby: [town.slug],
    services: [serviceSlug, ...otherServices],
    guides: [angle.guide],
    routes,
    datePublished: NEW_CONTENT_DATE,
    dateModified: NEW_CONTENT_DATE,
  };
}
