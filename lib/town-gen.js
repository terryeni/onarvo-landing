/**
 * Location pages for core towns that have no hand-written record in
 * lib/data/locations-*.js. Built from the same facts as the route pages:
 * postcode area, county, roads, the collection and delivery notes in
 * lib/data/places.js, and computed distances from our Leicester base and to
 * nearby towns and the main cities. No prices, no claims of a local depot.
 */
import { NEW_CONTENT_DATE } from "./copy.js";
import { direction, driveMinutes, formatRange, latestCollectionFor5pm, roadMiles, straightMiles } from "./geo.js";
import { BASE, CORE, place, routeFacts, townTableDestinations } from "./route-gen.js";

function cap(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function sentence(text) {
  const t = cap(String(text).trim());
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

function listNames(names) {
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names.join("");
}

function nearestCore(town, n, exclude = []) {
  return CORE.filter((p) => p !== town && !exclude.includes(p.slug))
    .sort((a, b) => straightMiles(town, a) - straightMiles(town, b))
    .slice(0, n);
}

export function townPage(town, locationSlugs) {
  const fromBase = roadMiles(BASE, town);
  const baseDrive = formatRange(driveMinutes(BASE, town));
  const dir = direction(BASE, town);
  const london = place("london");
  const toLondon = routeFacts(town, london);
  const latestLondon = latestCollectionFor5pm(toLondon.drive);
  const destinations = townTableDestinations(town);
  const near = nearestCore(town, 3);

  const intro = `Same Day Courier collects in ${town.name} (${town.area}, ${town.county}) and delivers the same day anywhere we can reach in time, in a small van, SWB, LWB or Luton. ${town.name} is about ${fromBase} road miles ${dir} of our Leicester base, ${baseDrive} off-peak. Send both postcodes on the form for a quote.`;

  const sections = [
    {
      h2: `Collecting and delivering in ${town.name}`,
      paragraphs: [
        `${sentence(town.collect)} ${town.name} postcodes start ${town.area}, and the town is served by ${town.roads}.`,
        `For a delivery into ${town.name}, ${town.deliver}. Nearby towns we also quote for are ${listNames(near.map((p) => p.name))}.`,
      ],
    },
    {
      h2: `How far ${town.name} is from our base`,
      paragraphs: [
        `Our vans start the day in Leicester. The drive to ${town.name} is about ${fromBase} miles, ${baseDrive} off-peak. That leg comes before your collection, so the earlier you send the request, the more of the day is left for the delivery end.`,
        fromBase < 20
          ? `${town.name} is close to base, so short local runs and afternoon requests are realistic when a van is free.`
          : `${town.name} is far enough from base that the positioning drive is a real part of the job, which is one reason we quote from your two postcodes rather than a town-wide rate.`,
      ],
    },
    {
      h2: `Same-day runs from ${town.name}`,
      paragraphs: [
        latestLondon
          ? `As a rough guide, a ${town.name} to London job needs the van loaded by about ${latestLondon} for a 5pm drop. Shorter runs to nearby towns leave much more of the day. These are driving estimates from the town centres, not delivery promises.`
          : `London and the other long runs from ${town.name} need an early collection. Shorter runs to nearby towns leave much more of the day. These are driving estimates from the town centres, not delivery promises.`,
      ],
      table: {
        caption: `Approximate road miles and off-peak drive times from ${town.name}`,
        headers: ["To", "Road miles", "Drive time, off-peak"],
        rows: destinations.map((to) => {
          const f = routeFacts(town, to);
          return [to.name, `About ${f.miles}`, cap(f.driveText)];
        }),
      },
    },
    {
      h2: `What to put on the form for a ${town.name} job`,
      paragraphs: [
        `Both full postcodes, the item and its weight band, and when you need it: ASAP, today by a time, or a scheduled date. Add the unit name, any booking reference and a contact for each end${town.zone ? `, and note that ${town.zone}` : ""}. We reply by email with a quote, or tell you honestly if today will not work. You are not booked until you accept.`,
      ],
    },
  ];

  const faqs = [
    {
      q: `Do you collect in ${town.name}?`,
      a: `Yes. We quote collections across ${town.area} when a van of the right size is free and enough of the day is left for the delivery postcode. The van comes from our Leicester base.`,
    },
    {
      q: `How far is ${town.name} from Leicester?`,
      a: `About ${fromBase} miles by road, ${baseDrive} off-peak. Your own distance depends on the postcode.`,
    },
    {
      q: `Can you take something from ${town.name} to London today?`,
      a: latestLondon
        ? `It can be, if the van can be loaded by about ${latestLondon} for a 5pm drop. The run is about ${toLondon.miles} miles, ${toLondon.driveText} off-peak. Send the form and we reply with a quote or an honest no.`
        : `Only with an early collection: the run is about ${toLondon.miles} miles, ${toLondon.driveText} off-peak. Send the form and we reply with a quote or an honest no.`,
    },
    {
      q: `Which van do I need for a ${town.name} collection?`,
      a: `The smallest van that safely takes the load: a small van for documents and parts, SWB or LWB for more boxes or long items, and a Luton for pallets and furniture. Describe the load on the form.`,
    },
  ];

  return {
    slug: town.slug,
    name: town.name,
    region: town.region,
    generated: true,
    title: `Same-day courier in ${town.name} | Same Day Courier`,
    description: `Same-day courier collections in ${town.name} (${town.area}), about ${fromBase} miles from our Leicester base. Small van to Luton. Send both postcodes for a quote.`,
    h1: `Same-day courier in ${town.name}`,
    intro,
    summary: `Same-day collection and delivery in ${town.name}, ${town.county}, about ${fromBase} miles from our Leicester base.`,
    sections,
    faqs,
    nearby: nearestCore(town, 6)
      .map((p) => p.slug)
      .filter((slug) => locationSlugs.has(slug))
      .slice(0, 4),
    services: ["same-day-van-courier", "urgent-same-day-courier"],
    guides: ["what-affects-a-same-day-courier-quote"],
    routes: [],
    datePublished: NEW_CONTENT_DATE,
    dateModified: NEW_CONTENT_DATE,
  };
}
