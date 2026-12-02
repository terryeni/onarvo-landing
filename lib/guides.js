function guide(data) {
  return {
    kind: "guide",
    path: `/guides/${data.slug}`,
    serviceName: data.serviceName,
    serviceType: data.serviceType,
    ...data,
  };
}

export const GUIDES = [
  guide({
    slug: "how-much-does-a-same-day-courier-cost",
    name: "How much does a same-day courier cost?",
    serviceName: "Same-day courier quote",
    serviceType: "Same-day courier",
    title: "How much does a same-day courier cost? | Same Day Courier",
    description:
      "What affects a same-day courier price: distance, vehicle, timing and access. No invented rates. Send the form for a quote from Leicester.",
    h1: "How much does a same-day courier cost?",
    intro:
      "There is no honest public price for a same-day courier job without the two postcodes, the load and the clock. We do not show sample fares, from-prices or a per-mile table, because those figures would be invented for jobs we have not seen. What we can do is explain what changes the quote, then take the details on the form.",
    sections: [
      {
        h2: "What actually moves the price",
        paragraphs: [
          "Distance and the remaining day. Leicester to Loughborough in the morning is not Leicester to Manchester at 15:00. Vehicle size comes next: a small van, SWB, LWB or Luton are different costs to run, and the wrong one fails at the door. Timing matters: ASAP, a hard goods-in cut-off, or a scheduled date are not the same job. Access and waiting matter: docks, receptions, stairs, permits and tail lifts add time. Dedicated space, with no other freight, is a different quote from a run we might combine.",
        ],
      },
      {
        h2: "What we will not put on this page",
        paragraphs: [
          "Pound amounts, typical averages, or city-to-city example fares. Those would be guesses dressed as facts. We also will not show insurance products, job counts or customer scores to make a price feel safer.",
        ],
      },
      {
        h2: "How to get a real figure",
        paragraphs: [
          "Use the quote form with collection postcode, delivery postcode, item type, weight band and when you need it. We email a quote, or we tell you we cannot do it today. You are not booked until you accept. If the details change, the quote can change.",
        ],
      },
    ],
    faqs: [
      {
        q: "Why will you not list starting prices?",
        a: "A starting price without postcodes would be a marketing figure, not a quote. We would rather leave the number off the page.",
      },
      {
        q: "Does weight always change the price?",
        a: "Weight chooses the vehicle and whether a tail lift is needed. A light but bulky item can still need a larger van.",
      },
      {
        q: "Is same-day always more than next-day?",
        a: "Same-day is a different product: a vehicle on today's clock, not a depot sort. We do not sell next-day on this site, so we do not compare published tariffs.",
      },
      {
        q: "Will you negotiate on the form?",
        a: "Send the real job. We quote that. If the job can flex on time or vehicle, put the constraint in the notes.",
      },
    ],
    locations: ["leicester", "nottingham", "birmingham", "manchester"],
    services: ["same-day-van-courier", "urgent-pallet-delivery", "dedicated-direct-courier"],
    guides: ["how-fast-can-a-courier-collect", "what-size-van-do-i-need"],
  }),
  guide({
    slug: "how-fast-can-a-courier-collect",
    name: "How fast can a courier collect?",
    serviceName: "Same-day courier collection",
    serviceType: "Same-day courier",
    title: "How fast can a courier collect? | Same Day Courier",
    description:
      "How fast a same-day courier can collect depends on vehicle, location and time of day. No invented ETAs. Ask with the form.",
    h1: "How fast can a courier collect?",
    intro:
      "A same-day courier can collect today when a suitable vehicle is free and the remaining day still covers the delivery. That is the honest answer. We will not print a 60-minute promise, a city SLA, or a live map of vans. We are based in Leicester, so a local morning collect is a different clock from a late collection in Manchester or Hull.",
    sections: [
      {
        h2: "What speed actually depends on",
        paragraphs: [
          "Where the collection is, relative to Leicester and to the delivery. Whether a small van, SWB, LWB or Luton is free. Whether the site will release the goods immediately or hold us at a dock. Time of day, including school-run and motorway traffic we cannot wish away. If you mark ASAP, we treat it as soon as we can confirm a vehicle, not as a measured product with a public ETA.",
        ],
      },
      {
        h2: "ASAP, today by a time, or scheduled",
        paragraphs: [
          "ASAP means you want the next vehicle that fits. Today by a time means there is a hard window, often a closing dock. Scheduled means the job is real but not this minute. Choose the one you mean. A fake ASAP on a job that cannot leave until 16:00 wastes the morning capacity.",
        ],
      },
      {
        h2: "How to ask without a phone number",
        paragraphs: [
          "Send the form. We reply by email. If the collect has to happen inside a short window, say that window in the notes and on the time field. If we cannot make it, you still have your entries to adjust the time and try again.",
        ],
      },
    ],
    faqs: [
      {
        q: "Do you guarantee collection within an hour?",
        a: "No. We do not publish collection ETAs. We confirm whether we can collect the job you describe today.",
      },
      {
        q: "Is Leicester faster than other cities?",
        a: "Leicester is our base, so local collects are often easier to confirm. That is geography, not a published city ranking.",
      },
      {
        q: "Can you collect this evening?",
        a: "That is an out-of-hours ask. Use the time field and the notes. We will say if we can staff it.",
      },
      {
        q: "What if I need the vehicle to come now and you are busy?",
        a: "We will decline today rather than accept a job we cannot reach. You can send a different window without losing the rest of the form.",
      },
    ],
    locations: ["leicester", "loughborough", "hinckley", "london"],
    services: ["out-of-hours-courier", "dedicated-direct-courier", "same-day-van-courier"],
    guides: ["how-much-does-a-same-day-courier-cost", "what-size-van-do-i-need"],
  }),
  guide({
    slug: "what-size-van-do-i-need",
    name: "What size van do I need?",
    serviceName: "Same-day courier vehicle matching",
    serviceType: "Same-day van courier",
    title: "What size van do I need? | Same Day Courier",
    description:
      "Choose a same-day van size from the load: small van, SWB, LWB or Luton. No invented load charts. Describe the item on the form.",
    h1: "What size van do I need?",
    intro:
      "You need the smallest van that will actually take the load, with space to move it safely, not the smallest name on a list. We run small vans, short-wheelbase, long-wheelbase and Luton. There is no public load chart with tick boxes for every object. Describe what you have. We will match a vehicle or tell you we cannot carry it today.",
    sections: [
      {
        h2: "A practical way to choose",
        paragraphs: [
          "Documents and bags that sit on a seat: small van. One or several parcels that fill the floor: usually SWB. Long or bulky pieces that are still not pallet freight: LWB. A pallet, a sofa, retail cages or anything that needs a tail lift: Luton. If it is awkward, give length, width, height and weight in the notes. If two people must lift it, say so. If you pick a small van for a pallet, we will not play along in the quote.",
        ],
      },
      {
        h2: "Height, docks and houses",
        paragraphs: [
          "Some sites have height barriers that block a Luton. Some houses have no place to stand a box van. A tail lift needs flat ground. These constraints change the vehicle even when the item would physically fit. Put them in the notes.",
        ],
      },
      {
        h2: "Still unsure",
        paragraphs: [
          "Take a photo for yourself so you can describe the item, then use the form. We would rather read a careful description than a guess at the vehicle name. The quote is not a booking until you accept, so a correction is possible if the first description was off.",
        ],
      },
    ],
    faqs: [
      {
        q: "Will a small van take a bicycle?",
        a: "Often, if it can be loaded without damage. Describe whether it is boxed. We will say if we need a larger van.",
      },
      {
        q: "Does a pallet always need a Luton?",
        a: "Usually, and often a tail lift. A pallet in a small van is how jobs fail. Choose the pallet item type.",
      },
      {
        q: "Can I book two van sizes to compare prices?",
        a: "Send one honest description. We will quote one suitable vehicle. Shopping van names without the load is how numbers get invented.",
      },
      {
        q: "Do you list internal van measurements?",
        a: "Not on this page. Measurements without your item still would not be a quote. Give us the item size instead.",
      },
    ],
    locations: ["leicester", "derby", "northampton", "sheffield"],
    services: ["same-day-van-courier", "furniture-and-single-item-move", "urgent-pallet-delivery"],
    guides: ["how-much-does-a-same-day-courier-cost", "how-fast-can-a-courier-collect"],
  }),
];
