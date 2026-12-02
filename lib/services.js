function service(data) {
  return {
    kind: "service",
    path: `/services/${data.slug}`,
    ...data,
  };
}

export const SERVICES = [
  service({
    slug: "same-day-van-courier",
    name: "Same-day van courier",
    serviceName: "Same-day van courier",
    serviceType: "Same-day van courier",
    title: "Same-day van courier | Same Day Courier",
    description:
      "Same-day van courier from Leicester. Small van, SWB, LWB or Luton, quoted from your postcodes. No public rate card.",
    h1: "Same-day van courier, matched to the load",
    intro:
      "A same-day van courier is a vehicle assigned to collect and deliver today, not a parcel that joins a depot network overnight. We quote from Leicester using the two postcodes, the size of the load and when you need it. If we cannot make today, we say so. We do not publish per-mile van rates.",
    sections: [
      {
        h2: "Which van, and why it changes the quote",
        paragraphs: [
          "Documents and small parcels often fit a small van. Mixed trade drops usually want a short-wheelbase. Bulkier loads need a long-wheelbase. Pallets and many house items need a Luton, sometimes with a tail lift. The wrong van is how a same-day job fails at the door. If you are unsure, describe the item in the notes rather than picking the smallest option to chase a lower quote.",
        ],
      },
      {
        h2: "Dedicated versus a van we can route",
        paragraphs: [
          "If the goods must travel alone, say dedicated in the notes. If they can share space with another job on a similar route, say that too. Sharing can be possible on some days and impossible on others. It is never assumed.",
        ],
      },
    ],
    faqs: [
      {
        q: "Do you only use vans, or cars as well?",
        a: "This service is van-based. Small vans cover documents and compact parcels. We do not run a motorcycle or bicycle fleet.",
      },
      {
        q: "Can I choose the van size?",
        a: "You can say what you prefer in the notes. We still match the vehicle to the load you describe. We will not send a small van for a pallet.",
      },
      {
        q: "Is a same-day van a booking as soon as I submit?",
        a: "No. The form is a quote request. A vehicle is assigned only after you accept.",
      },
      {
        q: "Do you show a van price before the postcodes?",
        a: "No. Distance, timing and access sit alongside vehicle size. Use the form.",
      },
    ],
    locations: ["leicester", "birmingham", "nottingham", "coventry"],
    services: ["dedicated-direct-courier", "parcel-courier", "urgent-pallet-delivery"],
    guides: ["what-size-van-do-i-need"],
  }),
  service({
    slug: "urgent-pallet-delivery",
    name: "Urgent pallet delivery",
    serviceName: "Urgent pallet delivery",
    serviceType: "Same-day pallet courier",
    title: "Urgent pallet delivery, same day | Same Day Courier",
    description:
      "Urgent same-day pallet delivery from a Leicester base. Single pallets, quoted from postcodes and access. No invented pallet prices.",
    h1: "Urgent pallet delivery, when today is the point",
    intro:
      "Urgent pallet delivery here means a single pallet collected and delivered the same day on a suitable vehicle, usually a Luton, often with a tail lift. It is not a booked-in pallet network with depot dwell. We quote from both postcodes, the pallet size and weight, and whether the sites have docks. We do not publish a per-pallet menu.",
    sections: [
      {
        h2: "What we need to quote a pallet",
        paragraphs: [
          "Length, width, height, weight, whether it is stackable, and whether a tail lift or pump truck is required. If goods-in closes at 15:00, that belongs on the form as today by a time. If a forklift will be waiting, say so. If nobody can help offload, say that too.",
        ],
      },
      {
        h2: "What this is not",
        paragraphs: [
          "It is not multi-pallet trunking, not a standing trailer contract, and not a promise that every pallet in the UK moves today. A second pallet is a different quote. Oversized or unstable loads may be declined.",
        ],
      },
    ],
    faqs: [
      {
        q: "Do you take more than one pallet?",
        a: "Describe the count in the notes. One pallet is the standard ask. Several pallets may need a different vehicle or a no for today.",
      },
      {
        q: "Is a tail lift always available?",
        a: "No. Ask for one in the notes if the site has no dock. We will say if that vehicle is free.",
      },
      {
        q: "Can you collect a pallet from a site without a fork truck?",
        a: "Only if a tail lift and the weight make that safe. Tell us the weight. We will not guess.",
      },
      {
        q: "Why will you not show a pallet price here?",
        a: "Because miles, waiting, timing and vehicle type change it. The form is the quote path.",
      },
    ],
    locations: ["derby", "rugby", "doncaster", "sheffield"],
    services: ["same-day-van-courier", "business-to-business-courier", "dedicated-direct-courier"],
    guides: ["how-much-does-a-same-day-courier-cost"],
  }),
  service({
    slug: "document-courier",
    name: "Document courier",
    serviceName: "Same-day document courier",
    serviceType: "Same-day document courier",
    title: "Same-day document courier | Same Day Courier",
    description:
      "Same-day document courier from Leicester. Contracts, packs and papers quoted from postcodes. No bike fleet and no public rates.",
    h1: "Same-day document courier, with a named run",
    intro:
      "A same-day document courier here is a van run for contracts, packs, deeds and papers that need to arrive today, not a city-bike hop across two postcodes. We are based in Leicester. London, Birmingham and Leeds document jobs are quoted when the day is long enough. We do not sell a per-envelope tariff.",
    sections: [
      {
        h2: "What to tell us",
        paragraphs: [
          "Whether the pack is an envelope or a box, whether it needs a signature, and whether reception closes at a hard time. If the collection is a law firm or a council building with security, put the floor and the hours in the notes. Waiting at reception is a real cost on same-day work.",
        ],
      },
      {
        h2: "What we will not claim",
        paragraphs: [
          "We will not claim a motorcycle in every city, a 30-minute central collection from Leicester, or a tracked pouch product with public SLAs. If you need a dedicated vehicle that carries only the pack, say so.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can you take original documents rather than copies?",
        a: "Yes. Say if they cannot be folded or left with a concierge. We still need a realistic collection and delivery window.",
      },
      {
        q: "Do you photograph the handover?",
        a: "Ask in the notes if you need a name on collection or delivery. We will say what we can do for that job.",
      },
      {
        q: "Is this cheaper than a van because it is only paper?",
        a: "Sometimes the vehicle is smaller. The miles and the timing still dominate. We quote the job.",
      },
      {
        q: "Can you collect from a London office and bring papers to Leicester today?",
        a: "That is a job we quote. It depends on collection time and traffic. Use the form.",
      },
    ],
    locations: ["leicester", "london", "birmingham", "nottingham"],
    services: ["dedicated-direct-courier", "parcel-courier", "same-day-van-courier"],
    guides: ["how-fast-can-a-courier-collect"],
  }),
  service({
    slug: "parcel-courier",
    name: "Parcel courier",
    serviceName: "Same-day parcel courier",
    serviceType: "Same-day parcel courier",
    title: "Same-day parcel courier | Same Day Courier",
    description:
      "Same-day parcel courier for one box or several. Leicester-based. Quoted from postcodes and size. No network cut-off table.",
    h1: "Same-day parcel courier for jobs that missed the network",
    intro:
      "Same-day parcel courier work is usually one box, or a few, that cannot wait for a depot sort. We collect and deliver today when a van is free. This is not a cheap overnight label and it is not a locker network. Send both postcodes, a size or weight band, and whether the parcel is ready now.",
    sections: [
      {
        h2: "One parcel versus a van of parcels",
        paragraphs: [
          "A single carton is a normal request. Several cartons still fit if they share a destination and a vehicle. A multi-drop round across a city is a different quote. List extra drops in the notes rather than hiding them.",
        ],
      },
      {
        h2: "Packed and labelled",
        paragraphs: [
          "If the parcel is not packed, say so. If someone has to print a label while we wait, say so. Waiting time is how a same-day parcel misses the delivery window you wanted.",
        ],
      },
    ],
    faqs: [
      {
        q: "Do you scan into a national parcel network?",
        a: "No. This is a same-day vehicle assigned to your collection and delivery, not a hub-and-spoke product.",
      },
      {
        q: "What if I do not know the exact weight?",
        a: "Choose the band that is safely above your estimate and describe the box. Do not pick the lightest band to chase a lower quote.",
      },
      {
        q: "Can you collect a parcel from a home as well as a business?",
        a: "Yes. Parking and whether someone will be in belong in the notes.",
      },
      {
        q: "Will you publish example parcel prices?",
        a: "No. Example prices would be invented. Use the form.",
      },
    ],
    locations: ["leicester", "loughborough", "hinckley", "coventry"],
    services: ["retail-and-marketplace-collection", "same-day-van-courier", "document-courier"],
    guides: ["how-much-does-a-same-day-courier-cost"],
  }),
  service({
    slug: "furniture-and-single-item-move",
    name: "Furniture and single-item move",
    serviceName: "Same-day furniture and single-item courier",
    serviceType: "Same-day furniture courier",
    title: "Furniture and single-item same-day move | Same Day Courier",
    description:
      "Same-day move for furniture or a single house item. Leicester-based van quote from postcodes and access. Not a full house move.",
    h1: "Furniture or a single item, moved today",
    intro:
      "This is for one piece, or a small set of pieces, that need a van rather than a parcel network: a sofa, a desk, a packed appliance, a single room's worth at most. It is not a full house move and not a two-person man-and-van brand with published hourly rates. We quote from access, stairs and the two postcodes.",
    sections: [
      {
        h2: "Access is the job",
        paragraphs: [
          "Stairs, lifts, long carries, parking permits and whether the item is assembled matter more than the town name. A ground-floor collection with parking outside is a different quote from a third-floor flat on a permit street. If you need two people, say so. If the item will not fit in a Luton, say the dimensions.",
        ],
      },
      {
        h2: "What we decline",
        paragraphs: [
          "Whole-house moves, piano specialists, and jobs that need dismantling we have not been told about. Same-day furniture work only holds if the piece is ready to go.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can you take a sofa up a flight of stairs?",
        a: "Only if you tell us about the stairs and whether you need extra labour. We will say if we can do it.",
      },
      {
        q: "Do you supply blankets and straps?",
        a: "Ask in the notes. Do not assume a furniture-restorer service. Packed items are easier to quote.",
      },
      {
        q: "Is a bed frame plus mattress one item?",
        a: "Describe both. Two large pieces can still be one job on the right van.",
      },
      {
        q: "Will you quote an hourly man-and-van rate?",
        a: "No. We quote the collection and delivery you describe, not a public hourly board.",
      },
    ],
    locations: ["leicester", "hinckley", "loughborough", "northampton"],
    services: ["same-day-van-courier", "parcel-courier", "dedicated-direct-courier"],
    guides: ["what-size-van-do-i-need"],
  }),
  service({
    slug: "business-to-business-courier",
    name: "Business-to-business courier",
    serviceName: "Business-to-business same-day courier",
    serviceType: "B2B same-day courier",
    title: "Business-to-business same-day courier | Same Day Courier",
    description:
      "B2B same-day courier for parts, samples and trade drops. Leicester-based. Quoted from site rules and postcodes. No account required.",
    h1: "Business-to-business same-day courier",
    intro:
      "Business-to-business same-day courier work is parts, samples, stock and paperwork moving between sites that have clocks: goods-in windows, production lines, stores that close. You do not need an account to ask. You do need both postcodes, a contact at each end if the site is picky, and an honest weight. We do not publish a trade tariff.",
    sections: [
      {
        h2: "Sites quote differently from shops",
        paragraphs: [
          "Induction, PPE, vehicle registration, dock booking and a named purchase order are normal. Paste what the site sent you into the notes. A van that cannot enter is a wasted same-day. A wait at goods-in is billable time whether or not it appeared on the original ask.",
        ],
      },
      {
        h2: "Repeat work",
        paragraphs: [
          "If you have similar jobs often, say so in the notes after the first quote. This site still does not invent volume discounts or contract rates in public. Each request is quoted until you and we agree otherwise off this page.",
        ],
      },
    ],
    faqs: [
      {
        q: "Do I need a business account?",
        a: "No. Send the form with a name, email and phone. Accounts are not a gate on this page.",
      },
      {
        q: "Can you book into a warehouse slot?",
        a: "If you give the slot. We cannot invent a reference the site will accept.",
      },
      {
        q: "Will you wait on a dock?",
        a: "If you tell us to expect it. Unplanned waits break same-day deliveries.",
      },
      {
        q: "Do you carry dangerous goods?",
        a: "Not as a general DG service. If the item has restrictions, say so. We may decline.",
      },
    ],
    locations: ["derby", "sheffield", "wolverhampton", "nottingham"],
    services: ["urgent-pallet-delivery", "dedicated-direct-courier", "same-day-van-courier"],
    guides: ["how-fast-can-a-courier-collect"],
  }),
  service({
    slug: "retail-and-marketplace-collection",
    name: "Retail and marketplace collection",
    serviceName: "Retail and marketplace same-day collection",
    serviceType: "Same-day retail collection",
    title: "Retail and eBay marketplace same-day collection | Same Day Courier",
    description:
      "Same-day collection for retail stock and eBay or marketplace items. Quoted from postcodes. No seller fees and no invented prices.",
    h1: "Retail and marketplace items, collected today",
    intro:
      "This is same-day collection of shop stock, display pieces, or a sold marketplace item that has to move today. It is not an eBay label, not a locker, and not a seller programme with public fees. We collect from a shop, warehouse or home and deliver to the postcode you give. The seller and buyer details stay on your side except what you put on the form.",
    sections: [
      {
        h2: "What usually goes wrong",
        paragraphs: [
          "The item is not packed when we arrive. The seller is out. The buyer postcode was a town name. The collection is a flat with no parking. Write the packing state, the window someone is in, and both full postcodes. Marketplace jobs fail on waiting, not on motorways.",
        ],
      },
      {
        h2: "Retail stock",
        paragraphs: [
          "Store-to-store stock and supplier collections use the same form. If there are several cartons, count them. If a delivery must beat a store closing time, choose today by a time.",
        ],
      },
    ],
    faqs: [
      {
        q: "Do you integrate with eBay or Etsy?",
        a: "No. You request a same-day collection here. We do not pull orders from a marketplace.",
      },
      {
        q: "Can you collect from a home seller this evening?",
        a: "Ask as out-of-hours in the notes. We will say if we can staff it.",
      },
      {
        q: "Will you photograph the item for the listing?",
        a: "That is not this service. We collect and deliver the piece you describe.",
      },
      {
        q: "Is there a marketplace handling fee listed here?",
        a: "No. We quote the same-day run. We do not invent seller fees.",
      },
    ],
    locations: ["kettering", "northampton", "leicester", "nottingham"],
    services: ["parcel-courier", "furniture-and-single-item-move", "out-of-hours-courier"],
    guides: ["how-much-does-a-same-day-courier-cost"],
  }),
  service({
    slug: "dedicated-direct-courier",
    name: "Dedicated direct courier",
    serviceName: "Dedicated direct same-day courier",
    serviceType: "Dedicated courier",
    title: "Dedicated direct same-day courier | Same Day Courier",
    description:
      "Dedicated same-day courier: a vehicle that carries only your load. Leicester-based. Quoted from postcodes. No shared-rate card.",
    h1: "Dedicated direct courier, one job on the vehicle",
    intro:
      "A dedicated direct courier means the vehicle is on your collection and delivery only. Nothing else is loaded around your goods. That is the right ask for sensitive documents, fragile loads, tight windows, or a run that cannot wait while another stop is made. It is a different quote from a job we might combine. We do not publish a dedicated-vehicle menu.",
    sections: [
      {
        h2: "When dedicated is worth asking for",
        paragraphs: [
          "Chain-of-custody paperwork, a load that cannot be stacked against, a customer site that will not wait, or a long same-day such as Leicester to Manchester or London where an extra stop would kill the window. If you are not sure, say what cannot happen (no extra stops, no overnight, no shared space) and we will quote dedicated or tell you a combined run is enough.",
        ],
      },
      {
        h2: "What dedicated is not",
        paragraphs: [
          "It is not a named driver on every job, not a tracked public SLA, and not a standing exclusive fleet in every city. It is a vehicle assigned to your two ends today, if we have one.",
        ],
      },
    ],
    faqs: [
      {
        q: "Will you still make another stop if I ask for dedicated?",
        a: "No. Dedicated means your job only. If we cannot offer that today, we will say so rather than quietly add a stop.",
      },
      {
        q: "Is dedicated always a Luton?",
        a: "No. The vehicle still matches the load. Dedicated is about exclusivity, not automatically the largest van.",
      },
      {
        q: "Can dedicated include waiting time?",
        a: "Yes, if you tell us. Waiting is part of the quote.",
      },
      {
        q: "Do you show a dedicated day-rate on this page?",
        a: "No. Day-rates without postcodes would be invented. Use the form.",
      },
    ],
    locations: ["manchester", "london", "leeds", "birmingham"],
    services: ["same-day-van-courier", "document-courier", "out-of-hours-courier"],
    guides: ["how-fast-can-a-courier-collect"],
  }),
  service({
    slug: "out-of-hours-courier",
    name: "Out-of-hours courier",
    serviceName: "Out-of-hours same-day courier",
    serviceType: "Out-of-hours courier",
    title: "Out-of-hours same-day courier | Same Day Courier",
    description:
      "Out-of-hours courier collections when we can staff them. Leicester-based. Ask with a time on the form. No 24/7 claim.",
    h1: "Out-of-hours courier, asked for honestly",
    intro:
      "Out-of-hours courier work means a collection or delivery outside ordinary working hours: early morning, evening, or a weekend slot. We will quote it when we can staff a suitable vehicle. We will not claim a 24-hour control room, a night counter, or a guaranteed two-hour night collect. The form is how we check that specific evening or morning.",
    sections: [
      {
        h2: "Say the clock, not just ASAP",
        paragraphs: [
          "ASAP at 21:00 is not the same as a 07:00 collect. Use today by a time or a scheduled date, and write the window in the notes. Sites that are shut, homes where someone is back after work, and factories that want a dawn drop all belong here.",
        ],
      },
      {
        h2: "What we will not advertise",
        paragraphs: [
          "We will not advertise night crews in every town. Capacity is the people and vehicles we can actually assign. If the answer is no for that evening, you still have the form filled to try a morning collect.",
        ],
      },
    ],
    faqs: [
      {
        q: "Are you 24 hours?",
        a: "No. Out-of-hours is by request. We confirm whether we can staff the window you name.",
      },
      {
        q: "Can you collect after 18:00 from a home seller?",
        a: "Ask with the time. Evening home collects are a normal out-of-hours question, not a standing promise.",
      },
      {
        q: "Do weekends count as out-of-hours?",
        a: "Yes. Use scheduled and the date, and say it is a weekend job in the notes.",
      },
      {
        q: "Is out-of-hours a published extra percentage?",
        a: "No. We quote the job, including the time of day. We do not show a night tariff here.",
      },
    ],
    locations: ["leicester", "birmingham", "london", "kettering"],
    services: ["retail-and-marketplace-collection", "dedicated-direct-courier", "same-day-van-courier"],
    guides: ["how-fast-can-a-courier-collect"],
  }),
];
