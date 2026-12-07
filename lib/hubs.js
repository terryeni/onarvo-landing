import { hubPage } from "./page-factory.js";

export const HUBS = [
  hubPage({
    slug: "locations",
    path: "/locations",
    name: "Locations",
    listKind: "locations",
    title: "Same-day courier locations | Same Day Courier",
    description:
      "Same-day courier collection and delivery from a Leicester base, covering East Midlands towns and UK-wide runs. Browse location pages and send both postcodes for a quote.",
    h1: "Same-day courier locations",
    intro:
      "Same Day Courier is based in Leicester. East Midlands collections are the everyday pattern. UK-wide same-day still depends on when you ask, which vehicle the load needs, and how much of the day is left. These pages describe how that works in each town. They are not a promise that a van is sitting on every high street.",
    summary: "Index of town pages for same-day collection and delivery from a Leicester base.",
    sections: [
      {
        h2: "How to read a location page",
        paragraphs: [
          "Each town page is written for that place: postcode areas, typical runs back to Leicester or onward, parking and site access, and an honest note on timing. A Loughborough collect in the morning is a different clock from a Hull collect after lunch. We do not treat neighbouring towns as the same job.",
          "There is no public price list and no walk-up counter. The quote form on each page is the contact path. Send both postcodes, the item and when you need it. We email a quote, or we tell you if we cannot do it today.",
        ],
      },
      {
        h2: "What we will not claim",
        paragraphs: [
          "We will not invent a depot in every city, a motorbike fleet, a medical courier service, or a guaranteed collection time. If a page names a motorway, that is geography, not a published SLA. If you need a dedicated vehicle that carries only your load, say so on the form.",
        ],
      },
    ],
    faqs: [
      {
        q: "Do you collect in every town listed today?",
        a: "We quote those towns. Same-day still depends on a free vehicle of the right size and enough of the day left for the delivery postcode.",
      },
      {
        q: "Are you based only in Leicester?",
        a: "Yes. Leicester is the base. Other towns are same-day areas we will quote, not second head offices.",
      },
      {
        q: "How do I get a price for a town?",
        a: "Open the town page or the home form, enter both postcodes, and send the request. We reply by email.",
      },
    ],
  }),
  hubPage({
    slug: "services",
    path: "/services",
    name: "Services",
    listKind: "services",
    title: "Same-day courier services | Same Day Courier",
    description:
      "Van, parcel, document, pallet, dedicated, out-of-hours and marketplace same-day courier services from Leicester. Quote from your postcodes. No public rate card.",
    h1: "Same-day courier services",
    intro:
      "These are the jobs we quote: vans matched to the load, documents and parcels that missed a network, single pallets, trade drops, marketplace collections, furniture as a single item, dedicated vehicles, out-of-hours when we can staff them, and urgent same-day runs. Each service page explains what it is and what it is not. None of them is a next-day depot product.",
    summary: "Index of same-day van, parcel, pallet, dedicated and related courier services.",
    sections: [
      {
        h2: "Pick the closest description",
        paragraphs: [
          "If you are unsure, describe the item in the notes rather than picking the smallest label to chase a lower quote. A pallet in a small van is how a same-day job fails at the door. A dedicated run is a different quote from a job we might combine. Out-of-hours is by request, not a 24-hour counter.",
          "We do not run a motorcycle courier, a medical courier, or a full house-move service. Those would be invented claims on this site.",
        ],
      },
    ],
    faqs: [
      {
        q: "Is every service available every day?",
        a: "We quote them when a suitable vehicle is free. Out-of-hours and some Luton jobs depend on staffing that day.",
      },
      {
        q: "Do I need an account?",
        a: "No. Send the form with your name, email and phone. You are not booked until you accept a quote.",
      },
      {
        q: "Where are prices listed?",
        a: "They are not. Every job is quoted from postcodes, load and timing.",
      },
    ],
  }),
  hubPage({
    slug: "guides",
    path: "/guides",
    name: "Guides",
    listKind: "guides",
    title: "Same-day courier guides | Same Day Courier",
    description:
      "Practical guides to same-day courier work from Leicester: cost factors, collection speed, van size, packing, cut-offs and corridor runs. No invented prices.",
    h1: "Same-day courier guides",
    intro:
      "These articles answer the questions people actually ask before they send a same-day job: what changes the quote, how fast collection can be, which van fits, how to pack, when the day runs out, and how Leicester to London, Birmingham or Manchester works in practice. They do not invent pound figures, reviews or collection ETAs.",
    summary: "Index of practical same-day courier articles, written without invented prices or ETAs.",
    sections: [
      {
        h2: "How these guides are written",
        paragraphs: [
          "Each guide is a full article with a direct answer at the top, then the detail. Where a table helps, we use factors or vehicle-to-load notes, not prices. Corridor guides sit alongside the /routes pages: the guide explains the day, the route page is the landing with a quote form.",
          "If you already know the job, skip to the form on the article, or go back to the home page. The form is the only contact path.",
        ],
      },
    ],
    faqs: [
      {
        q: "Will a guide tell me the price?",
        a: "No. Guides explain what affects a quote. The number comes back by email after you send both postcodes.",
      },
      {
        q: "Are the corridor guides the same as the route pages?",
        a: "No. Guides are articles. Route pages are service landings for a specific from-and-to, with typical drive time stated as an approximation.",
      },
      {
        q: "Do the guides replace the quote form?",
        a: "No. They help you describe the job honestly. Booking still starts with the form.",
      },
    ],
  }),
  hubPage({
    slug: "routes",
    path: "/routes",
    name: "Routes",
    listKind: "routes",
    listTitle: "Routes by starting town",
    title: "Same-day courier routes | Same Day Courier",
    description:
      "Same-day courier routes between East Midlands towns and to London, Manchester, Glasgow, the ports and other UK cities. Estimated miles and drive times. Quote from postcodes.",
    h1: "Same-day courier routes",
    intro:
      "A route page is for a specific from-and-to, such as Leicester to London or Corby to Felixstowe. Pick the town the job starts in, then the destination. Every page gives an estimated road distance and off-peak drive time between the town centres, how far our van drives from Leicester before the collection, and a rough latest collection time for a 5pm delivery. Same-day is still a van we can assign today, not a timetable. Send the form on any page for a quote.",
    summary: "Index of same-day from-and-to routes, grouped by starting town.",
    sections: [
      {
        h2: "Why the two postcodes still matter",
        paragraphs: [
          "Leicester to London is not one job. LE1 to SW1 and LE8 to an Enfield park are different days. A route page gives the honest road picture between the town centres. The form prices the actual ends.",
          "If your towns are not listed, use the form anyway. We quote UK-wide same-day when the clock allows.",
        ],
      },
      {
        id: "how-we-estimate",
        h2: "How we estimate distance and drive time",
        paragraphs: [
          "Distances start from the straight line between the two town centres, using postcodes.io coordinates (ONS and Ordnance Survey open data). Roads wind, so we multiply by a road factor: about 1.38 for short hops falling to 1.19 for long motorway runs. Those factors come from comparing hundreds of real OpenStreetMap road routes between UK towns with their straight-line distances.",
          "Drive times divide the road miles by a typical free-flow van speed for that length of run, from about 39 mph on short hops to 53 mph on long runs, then add 30 per cent at the top of the range for ordinary traffic. They are off-peak driving only: no loading, no waiting, no breaks, and not a delivery promise. Your quote uses your actual postcodes.",
          "The rough latest collection for a 5pm delivery is 5pm minus the slower drive time and half an hour for loading and the last streets. It is a rule of thumb to help you plan, not a booking cut-off.",
        ],
      },
    ],
    faqs: [
      {
        q: "Is the drive time a delivery promise?",
        a: "No. It is an estimated off-peak driving window between the town centres. Collection time, vehicle and traffic still decide whether the job is today.",
      },
      {
        q: "Do you only run the routes listed?",
        a: "No. These are common asks from the towns we collect in. Other from-and-to combinations use the same quote form.",
      },
      {
        q: "Can I book a route without postcodes?",
        a: "No. Both postcodes are required. A town pair is not a quote.",
      },
      {
        q: "Why does the van's starting point matter?",
        a: "Our vans start the day in Leicester. A collection in another town includes the drive from Leicester first, which is why each route page says how far that is.",
      },
    ],
  }),
];
