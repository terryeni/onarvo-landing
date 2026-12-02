function location(data) {
  return {
    kind: "location",
    path: `/locations/${data.slug}`,
    serviceType: "Same-day courier",
    serviceName: `Same-day courier in ${data.name}`,
    ...data,
  };
}

export const LOCATIONS = [
  location({
    slug: "leicester",
    name: "Leicester",
    region: "East Midlands",
    title: "Same-day courier in Leicester | Same Day Courier",
    description:
      "Same-day courier collection and delivery in Leicester. We are based here. Send both postcodes for a quote. No public price list.",
    h1: "Same-day courier collection from Leicester",
    intro:
      "Yes. Leicester is our base, so same-day collection across the city, the LE postcodes and nearby towns is the work we can often confirm first. Send the collection and delivery postcodes, what you are moving and when you need it. We email a quote, or we tell you if a vehicle is not free today.",
    sections: [
      {
        h2: "What a Leicester same-day run looks like",
        paragraphs: [
          "Typical Leicester jobs are city-centre documents, warehouse parcels on the ring road, hospital and campus drops, and trade parts that have to move before close of play. Because we start from here, a morning request for a local collection has a clearer path than a late request that still has to reach Manchester or London the same day.",
          "We do not publish a price list. Distance, vehicle size, timing and access all change the quote. Use the form on this page rather than guessing from a national rate card.",
        ],
      },
      {
        h2: "From Leicester to the rest of the UK",
        paragraphs: [
          "The M1 and M69 sit on our doorstep, so East Midlands same-day is the everyday pattern, with UK-wide runs when collection time and destination still leave enough of the day. If you need a dedicated vehicle that does not share the load, say so in the notes.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can you collect in Leicester today?",
        a: "Often, if a suitable vehicle is free. Mark the request as ASAP or today by a time. We confirm whether we can collect. If we cannot do it today, we will say so.",
      },
      {
        q: "Do you only cover the city centre?",
        a: "No. Leicester city collections are common, but we also run from industrial estates, homes and nearby towns. The postcodes on the form are what we quote from.",
      },
      {
        q: "How do I get a price for a Leicester job?",
        a: "There is no walk-up tariff. Fill in both postcodes, the item, weight band and timing. We reply by email. You are not booked until you accept.",
      },
      {
        q: "What can you carry from Leicester?",
        a: "Documents, parcels, pallets, retail stock and single house items, in a small van, SWB, LWB or Luton. If you are unsure of the vehicle, describe the item in the notes.",
      },
    ],
    nearby: ["loughborough", "hinckley", "nuneaton", "nottingham"],
    services: ["same-day-van-courier", "parcel-courier", "document-courier"],
    guides: ["how-fast-can-a-courier-collect"],
  }),
  location({
    slug: "nottingham",
    name: "Nottingham",
    region: "East Midlands",
    title: "Same-day courier in Nottingham | Same Day Courier",
    description:
      "Same-day courier in Nottingham and the NG postcodes, quoted from a Leicester base. Send collection and delivery postcodes. No invented prices.",
    h1: "Need a same-day courier in Nottingham?",
    intro:
      "Yes, we collect and deliver in Nottingham on a same-day basis when a vehicle can reach the NG postcodes with enough of the day left. We are based in Leicester, not in Nottingham, so earlier requests are easier to confirm than a late afternoon ASAP across the city. Send both postcodes for a quote.",
    sections: [
      {
        h2: "Nottingham jobs we actually quote",
        paragraphs: [
          "Nottingham work is often a mix of Lace Market and city-office documents, QMC and campus packs, and warehouse parcels on the west of the city towards Derby. Retail replenishment and single pallets show up as well. We quote the job you describe, not a generic Nottingham zone fee.",
          "If the delivery is still in the East Midlands, same-day is a straightforward ask. If the other end is Scotland or the far south-west, say when you need collection and we will tell you what is possible today.",
        ],
      },
      {
        h2: "How the M1 changes the day",
        paragraphs: [
          "Nottingham sits a short run up the M1 from our Leicester base. That helps morning collections. It does not mean every Nottingham request is automatic. Vehicle type, waiting time and a tight delivery window still decide the quote.",
        ],
      },
    ],
    faqs: [
      {
        q: "Are you based in Nottingham?",
        a: "No. We are based in Leicester and cover Nottingham same-day when routing and vehicle availability allow. The form is the way to check today's capacity.",
      },
      {
        q: "Can you collect from NG postcodes this afternoon?",
        a: "Sometimes. It depends on when you send the request, where the delivery is, and whether a suitable van is free. Mark today by a time if there is a hard cut-off.",
      },
      {
        q: "Do you move pallets in Nottingham?",
        a: "Yes, single pallets when a Luton or similar is the right vehicle. Describe size, weight and whether a tail lift is needed in the notes.",
      },
      {
        q: "Will you quote without a delivery postcode?",
        a: "No. Both postcodes are required. Nottingham to Leicester is a different job from Nottingham to Leeds.",
      },
    ],
    nearby: ["derby", "mansfield", "leicester", "loughborough"],
    services: ["urgent-pallet-delivery", "business-to-business-courier", "parcel-courier"],
    guides: ["how-much-does-a-same-day-courier-cost"],
  }),
  location({
    slug: "derby",
    name: "Derby",
    region: "East Midlands",
    title: "Same-day courier in Derby | Same Day Courier",
    description:
      "Same-day van and pallet courier in Derby. Quoted from Leicester using your postcodes, item and timing. No public price list.",
    h1: "Same-day van and pallet runs from Derby",
    intro:
      "We collect in Derby when a same-day vehicle is free. Derby sits west of our Leicester base on the A52, with a mix of city, Pride Park and industrial collections. Send the DE postcodes, what is moving and whether you need ASAP or a timed slot. We reply with a quote or an honest no for today.",
    sections: [
      {
        h2: "Derby work is often trade, not envelopes",
        paragraphs: [
          "A Derby same-day job is as likely to be a supplier part, a sample, or a single pallet as it is a document pouch. Aerospace, rail and manufacturing supply chains around the city care about the clock, not a next-day network. Tell us if the site has booking-in times or a goods-in cut-off.",
          "We will not invent a Derby depot or a local driver roster. Capacity is whatever vehicle we can assign from Leicester on the day you ask.",
        ],
      },
      {
        h2: "Timed collections",
        paragraphs: [
          "If the collection has to happen before a factory shuts, choose today by a time and put the gate hours in the notes. A scheduled date is the right choice when the job is real but not today.",
        ],
      },
    ],
    faqs: [
      {
        q: "Do you collect from Derby industrial estates?",
        a: "Yes, when the postcode, access and vehicle match. Mention height barriers, tail-lift needs and booking-in on the form.",
      },
      {
        q: "Can you do Derby to Birmingham same day?",
        a: "Often, if you ask early enough and a van is free. Put both postcodes on the form and we will confirm.",
      },
      {
        q: "Is there a Derby price list?",
        a: "No. Quotes are built from distance, vehicle, timing and access. The form is the only way to ask.",
      },
      {
        q: "What if goods-in will not take the delivery after 15:00?",
        a: "Say so in the notes and choose today by a time. We would rather decline a job we cannot make than arrive after the dock is closed.",
      },
    ],
    nearby: ["nottingham", "burton-upon-trent", "leicester", "sheffield"],
    services: ["urgent-pallet-delivery", "business-to-business-courier", "same-day-van-courier"],
    guides: ["what-size-van-do-i-need"],
  }),
  location({
    slug: "birmingham",
    name: "Birmingham",
    region: "West Midlands",
    title: "Same-day courier in Birmingham | Same Day Courier",
    description:
      "Birmingham same-day courier, quoted from a Leicester base. Collection and delivery across B postcodes and the UK. Send the form for a price.",
    h1: "Birmingham same-day courier, quoted from the postcodes",
    intro:
      "We run same-day collections in Birmingham when time and a suitable vehicle allow. Birmingham is a larger city than our Leicester base, with M6 and M42 traffic that can swallow a late request. Ask with both postcodes as soon as you know the job. We quote the actual run, not a Birmingham zone average.",
    sections: [
      {
        h2: "City, estate and onward UK",
        paragraphs: [
          "Birmingham jobs range from centre and Jewellery Quarter documents to estate parcels in Aston, Tyseley or the airport fringe, then onward to the East Midlands or further. A dedicated vehicle that stays with your load is a different quote from a run we can combine. Say which you need.",
          "We do not claim a Birmingham warehouse or a 24-hour counter. Out-of-hours is possible only when we can staff it. Ask on the form.",
        ],
      },
      {
        h2: "Why early requests matter here",
        paragraphs: [
          "Crossing the West Midlands in the afternoon is slower than a Leicester local collection. If the delivery is London, Manchester or a coastal port the same day, send the request in the morning so we can say yes or no while there is still a day left.",
        ],
      },
    ],
    faqs: [
      {
        q: "Do you have an office in Birmingham?",
        a: "No. Same Day Courier is based in Leicester. Birmingham is a regular same-day area, not a second head office.",
      },
      {
        q: "Can you collect from a city-centre hotel or office?",
        a: "Yes, if we can park and reach reception in the time you give. Put floor, reception hours and any loading-bay rules in the notes.",
      },
      {
        q: "Do you carry pallets in Birmingham?",
        a: "Single pallets, yes, on a suitable vehicle. Multi-pallet trunking is not what this form is for. Describe the load.",
      },
      {
        q: "How fast will you reply?",
        a: "Requests are emailed as soon as you submit. We aim to reply the same working day, sooner when you mark ASAP.",
      },
    ],
    nearby: ["coventry", "wolverhampton", "nuneaton", "leicester"],
    services: ["dedicated-direct-courier", "document-courier", "out-of-hours-courier"],
    guides: ["how-fast-can-a-courier-collect"],
  }),
  location({
    slug: "coventry",
    name: "Coventry",
    region: "West Midlands",
    title: "Same-day courier in Coventry | Same Day Courier",
    description:
      "Same-day courier between Coventry and the rest of the UK. Leicester-based. Quote from postcodes, item and timing. No public rates.",
    h1: "Same-day courier between Coventry and the rest of the UK",
    intro:
      "Coventry sits between our Leicester base and Birmingham, with the A46 and M6 doing most of the heavy lifting. We collect there same-day when a vehicle is free. University, manufacturing and city-centre jobs all come through the same form. We do not guess a Coventry-to-anywhere price without both postcodes.",
    sections: [
      {
        h2: "Campus, plant and city",
        paragraphs: [
          "Coventry requests are often course materials, engineering samples, dealer parts or a single parcel that missed a network cut-off. If the collection is a plant with induction or PPE rules, write that in the notes so we do not quote a van that cannot enter.",
          "A Coventry to Leicester run is a different day from Coventry to Leeds. The form exists so we price the one you actually have.",
        ],
      },
      {
        h2: "Same-day is not next-day in disguise",
        paragraphs: [
          "If we cannot make the delivery today, we will say so. We will not silently turn your request into a next-day job and call it same-day.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can you collect from the University of Warwick campus as well as Coventry city?",
        a: "Yes, if the postcode and access work. Warwick has its own page. Use the notes for porter or reception instructions.",
      },
      {
        q: "Do you move a single crate or only full vans?",
        a: "A single crate or parcel is a normal request. Choose the item type that fits and add dimensions in the notes if it is awkward.",
      },
      {
        q: "What if the delivery is a dealership with a closing time?",
        a: "Choose today by a time and put the closing time in the notes. We quote against that constraint.",
      },
      {
        q: "Are quotes binding before I accept?",
        a: "No. Sending the form is a request. The job is booked only when you accept a quote we have given.",
      },
    ],
    nearby: ["warwick", "nuneaton", "birmingham", "leicester"],
    services: ["parcel-courier", "business-to-business-courier", "same-day-van-courier"],
    guides: ["how-much-does-a-same-day-courier-cost"],
  }),
  location({
    slug: "northampton",
    name: "Northampton",
    region: "East Midlands",
    title: "Same-day courier in Northampton | Same Day Courier",
    description:
      "Northampton same-day collection and delivery on the M1 south of Leicester. Send both postcodes for a quote. No invented prices.",
    h1: "Northampton same-day collection and delivery",
    intro:
      "Northampton is a same-day collection point for us on the M1 south of Leicester, with a large warehouse belt as well as town-centre work. We quote NN postcode jobs from the details you send, not from a county average. If the other end is London, the Midlands or further north, say so on the form.",
    sections: [
      {
        h2: "Warehouse belt versus town",
        paragraphs: [
          "Many Northampton collections are from logistics sheds rather than a high-street shop. Those sites often need a booking reference, a yard wait or a specified vehicle height. Put those facts in the notes. A town-centre parcel with parking stress is a different quote from a dock collection.",
          "We are not a Northampton network depot. Same-day means a vehicle we can assign today, starting from Leicester.",
        ],
      },
      {
        h2: "South on the M1",
        paragraphs: [
          "Northampton is a useful springboard toward Bedford, Milton Keynes and London when the clock still allows. It is also a normal drop from Leicester and Coventry. Timing decides more than mileage on a map.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can you collect from a Northampton warehouse with a booked slot?",
        a: "Yes, if you give the slot, site name and vehicle restrictions. We would rather know the wait than guess it.",
      },
      {
        q: "Do you deliver into London from Northampton the same day?",
        a: "Often, when you ask early and a vehicle is free. London traffic still has the last word. Send the postcodes.",
      },
      {
        q: "Is furniture a Northampton job you will quote?",
        a: "A single item or a small house move piece, yes, on a suitable van. Full house moves are not this service.",
      },
      {
        q: "How do I contact you except the form?",
        a: "The quote form is the contact path for this service. We reply by email to the address you give.",
      },
    ],
    nearby: ["kettering", "rugby", "milton-keynes", "leicester"],
    services: ["retail-and-marketplace-collection", "furniture-and-single-item-move", "parcel-courier"],
    guides: ["what-size-van-do-i-need"],
  }),
  location({
    slug: "loughborough",
    name: "Loughborough",
    region: "East Midlands",
    title: "Same-day courier in Loughborough | Same Day Courier",
    description:
      "Same-day courier for Loughborough and the Soar Valley, close to our Leicester base. Send postcodes for a quote. No public rates.",
    h1: "Same-day courier for Loughborough and the Soar Valley",
    intro:
      "Loughborough is close to our Leicester base, which makes same-day collection across town, the university and the industrial estates a frequent ask. We still need both postcodes, because a campus pouch to Nottingham is not the same job as a pallet to Sheffield. Send the form and we will quote or decline today honestly.",
    sections: [
      {
        h2: "Town, campus and estates",
        paragraphs: [
          "Loughborough jobs are often university materials, small manufacturing parts, or parcels from the estates toward the A6 and M1. Student and house-item moves happen too, as single pieces rather than a full household. Describe stairs, waiting and whether the item is assembled.",
          "Proximity to Leicester helps. It does not remove the need for a free vehicle of the right size.",
        ],
      },
      {
        h2: "Nearby towns",
        paragraphs: [
          "Collections in Loughborough often pair with Leicester, Nottingham, Derby or Hinckley the same day. If both ends are in this cluster, say so. If one end is much further, we still quote, and we still say if the day is too short.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can you collect from Loughborough University?",
        a: "Yes, with a clear postcode and where to report. Add porter or department detail in the notes.",
      },
      {
        q: "Do you move a single sofa in Loughborough?",
        a: "A single furniture item is a normal request on the right van. A whole house is not. Use the furniture service page if that is the job.",
      },
      {
        q: "Is Loughborough cheaper than a London run?",
        a: "Usually distance and time work in your favour, but we still quote the job. We do not publish a town tariff.",
      },
      {
        q: "What if I only know the collection postcode so far?",
        a: "Wait until you have both, or put the missing end in the notes as a town only if you truly do not have it. We cannot firm a quote on one postcode.",
      },
    ],
    nearby: ["leicester", "nottingham", "derby", "hinckley"],
    services: ["document-courier", "furniture-and-single-item-move", "same-day-van-courier"],
    guides: ["how-fast-can-a-courier-collect"],
  }),
  location({
    slug: "peterborough",
    name: "Peterborough",
    region: "East of England",
    title: "Same-day courier in Peterborough | Same Day Courier",
    description:
      "Peterborough same-day courier on the A1 corridor. Leicester-based collections and deliveries. Quote from your postcodes. No invented prices.",
    h1: "Peterborough same-day courier on the A1 corridor",
    intro:
      "Peterborough sits east of our Leicester base, with the A1 carrying a lot of same-day freight that never belongs on a next-day parcel network. We collect PE postcodes when a vehicle can be there in time. Distribution parks, city parcels and documents all use the same form. We will not quote a Peterborough rate without the other end.",
    sections: [
      {
        h2: "A1 jobs and town jobs",
        paragraphs: [
          "A park collection on the edge of Peterborough is a different wait from a city-centre pickup. Gateway sites can need vehicle registration in advance. Put that in the notes. If the delivery is still on the A1 corridor, north or south, same-day is a fair question. If it is a coastal or western destination late in the day, ask early.",
        ],
      },
      {
        h2: "What we will not invent",
        paragraphs: [
          "We will not claim a Peterborough depot, a guaranteed 60-minute collect, or a fixed pound price. Those would be guesses. The form is how we look at the actual day.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can you collect from a Peterborough distribution park?",
        a: "Yes, if access and the vehicle match. Send site rules, dock hours and the delivery postcode.",
      },
      {
        q: "Do you run Peterborough to London same day?",
        a: "That is a common ask. It still depends on collection time and traffic. Mark ASAP or today by a time.",
      },
      {
        q: "Are documents and pallets both possible?",
        a: "Yes, on different vehicles. Choose the item type that is closest and add weight. We will not put a pallet in a small van to win the job.",
      },
      {
        q: "How do you reply?",
        a: "By email, to the address on the form. The quote form is the contact path for this service.",
      },
    ],
    nearby: ["kettering", "leicester", "cambridge", "northampton"],
    services: ["urgent-pallet-delivery", "dedicated-direct-courier", "parcel-courier"],
    guides: ["how-much-does-a-same-day-courier-cost"],
  }),
  location({
    slug: "leeds",
    name: "Leeds",
    region: "Yorkshire",
    title: "Same-day courier in Leeds | Same Day Courier",
    description:
      "Same-day courier in Leeds and West Yorkshire, run from our Leicester base when the day is long enough. Send postcodes for a quote.",
    h1: "Same-day courier in Leeds and West Yorkshire",
    intro:
      "Leeds is a same-day destination and collection point for us when the M1 still leaves enough of the working day. We are based in Leicester, so a Leeds ASAP at 16:00 is a harder ask than a morning collection. City, Kirkstall, and estate work all go through the quote form. No Leeds price list, and no claim that we sit in LS1.",
    sections: [
      {
        h2: "West Yorkshire, not only the city core",
        paragraphs: [
          "A Leeds job might be a city-centre pouch, a warehouse carton, or a onward drop to Bradford, Wakefield or Sheffield the same day. Those are different mileages and different parking realities. Give both postcodes and any loading-bay limit.",
          "If you need the vehicle to wait, or to go dedicated with no other freight, say so. Waiting and exclusivity change the quote.",
        ],
      },
      {
        h2: "Clock versus map",
        paragraphs: [
          "The map says Leicester to Leeds is a motorway run. The clock says collection time, delivery window and vehicle type still decide whether same-day is real. We would rather decline than arrive tomorrow and call it today.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can you collect in Leeds and deliver in Leicester today?",
        a: "Yes, when you ask with enough day left and a van is free. Morning requests are easier to confirm.",
      },
      {
        q: "Do you cover Bradford and Wakefield as well?",
        a: "We quote those postcodes on the same basis as Leeds. Put the actual postcodes on the form rather than the city name only.",
      },
      {
        q: "Is there a Leeds courier counter we can walk up to?",
        a: "No. This service is quote-by-form, then a vehicle assigned if we can do the job.",
      },
      {
        q: "Can you take a pallet from a Leeds trade site?",
        a: "A single pallet, yes, on a Luton or similar. Tell us about tail lifts and dock height.",
      },
    ],
    nearby: ["sheffield", "york", "manchester", "doncaster"],
    services: ["business-to-business-courier", "dedicated-direct-courier", "urgent-pallet-delivery"],
    guides: ["how-fast-can-a-courier-collect"],
  }),
  location({
    slug: "sheffield",
    name: "Sheffield",
    region: "Yorkshire",
    title: "Same-day courier in Sheffield | Same Day Courier",
    description:
      "Sheffield same-day courier for trade and urgent drops. Leicester-based. Quote from postcodes, item and timing. No fake reviews or prices.",
    h1: "Sheffield same-day courier for trade and urgent drops",
    intro:
      "Sheffield same-day work for us is often trade: parts, samples, a pallet off a mill or a parcel that cannot wait for a network. We run from Leicester up the M1. That is workable in the morning and tighter after lunch. Send both postcodes. We will not invent a Sheffield depot or a steel-city surcharge table.",
    sections: [
      {
        h2: "Hills, estates and the M1",
        paragraphs: [
          "Sheffield collections can be slower than a flat city because of hills, site access and city parking. An estate on the M1 side is a different job from a walk-up in the centre. Tell us about access. If the other end is Chesterfield, Derby or Leeds, same-day is a normal question. If it is further and late, ask anyway, and expect an honest no if the day is gone.",
        ],
      },
      {
        h2: "Trade notes help the quote",
        paragraphs: [
          "PPE, induction, fork assistance and whether the item is packed all belong in the notes. We would rather read that before we quote than discover it at the gate.",
        ],
      },
    ],
    faqs: [
      {
        q: "Do you collect from Sheffield manufacturing sites?",
        a: "Yes, when a vehicle can enter. Put site rules and a contact name for the gate in the notes.",
      },
      {
        q: "Can you do Sheffield to Derby same day?",
        a: "That corridor is a regular same-day ask. It still needs a free vehicle and a realistic collection time.",
      },
      {
        q: "Will you quote a weight you have not been given?",
        a: "No. Choose a weight band. If you are unsure, estimate high and describe the item.",
      },
      {
        q: "Do you publish ratings from Sheffield customers?",
        a: "No. This site does not invent reviews, scores or job counts.",
      },
    ],
    nearby: ["chesterfield", "leeds", "doncaster", "derby"],
    services: ["urgent-pallet-delivery", "business-to-business-courier", "same-day-van-courier"],
    guides: ["what-size-van-do-i-need"],
  }),
  location({
    slug: "manchester",
    name: "Manchester",
    region: "North West",
    title: "Same-day courier in Manchester | Same Day Courier",
    description:
      "Manchester same-day courier, including dedicated runs, quoted from Leicester. Send both postcodes. No public price list.",
    h1: "Manchester same-day courier, including dedicated runs",
    intro:
      "Manchester is further from our Leicester base than the East Midlands towns, so same-day is a dedicated-looking day more often than a casual add-on. We still quote collections across the city, Salford and the estate ring when the clock allows. Send postcodes and say if the vehicle must stay with your load only.",
    sections: [
      {
        h2: "When Manchester same-day is realistic",
        paragraphs: [
          "A morning collection in Manchester with an East Midlands or Yorkshire delivery can still be same-day. A late request with a London delivery the same evening may not. M6 and M62 traffic is part of the quote, not a footnote. We will not promise a 90-minute collect we cannot measure from here.",
        ],
      },
      {
        h2: "City centre versus Trafford and the estates",
        paragraphs: [
          "A spin around Deansgate with nowhere to stop is not the same as a dock at Trafford Park. Parking, waiting and vehicle size all move the price. Put the constraints in the notes.",
        ],
      },
    ],
    faqs: [
      {
        q: "Are you a Manchester courier company with a local yard?",
        a: "No. We are Leicester-based. Manchester is a same-day area we quote when routing works, not a second base.",
      },
      {
        q: "Can I request a direct vehicle that carries only my goods?",
        a: "Yes. Use the dedicated courier notes, or say dedicated in the form notes. That is a different quote from a shared run.",
      },
      {
        q: "Do you collect from Manchester Airport area?",
        a: "We can quote it. Airport sites have extra access rules. Put terminal, cargo shed or hotel detail in the notes.",
      },
      {
        q: "How will I get the quote?",
        a: "By email. There is no click-to-call on this site. The form is the contact path.",
      },
    ],
    nearby: ["leeds", "stoke-on-trent", "sheffield", "liverpool"],
    services: ["dedicated-direct-courier", "out-of-hours-courier", "parcel-courier"],
    guides: ["how-much-does-a-same-day-courier-cost"],
  }),
  location({
    slug: "london",
    name: "London",
    region: "Greater London",
    title: "Same-day courier to and from London | Same Day Courier",
    description:
      "Same-day courier to and from London, quoted from Leicester. Dedicated runs when the day allows. No zone price list and no invented ETAs.",
    h1: "Same-day courier to and from London",
    intro:
      "We move goods to and from London on a same-day basis when collection time, congestion and a free vehicle line up. We are not a London motorcycle fleet and we do not sell a central-London zone card. Leicester to a London postcode is a van or dedicated run, quoted from the two ends you give us.",
    sections: [
      {
        h2: "What London same-day is, for us",
        paragraphs: [
          "Typical asks are a timed document or parcel into an office, a return of goods to the Midlands, or a dedicated van that must not share the load. Congestion charging, ULEZ, parking and loading bays all belong in the notes if you know them. We will not invent a 30-minute central collection from Leicester.",
        ],
      },
      {
        h2: "Inner, outer and onward",
        paragraphs: [
          "SW1 and a park in Enfield are different days. So is London to Birmingham versus London back to Leicester. Give full postcodes. If the job is a pushbike envelope across two London streets, this is probably the wrong service. If it is a van-sized same-day between London and the Midlands or North, it is the right question.",
        ],
      },
    ],
    faqs: [
      {
        q: "Do you do intra-London same-day on bikes?",
        a: "No. This service is van-based same-day, usually between London and other UK regions, or larger London collections.",
      },
      {
        q: "Can you collect in London this morning and deliver in Leicester today?",
        a: "That is a job we quote often. It still depends on the collection time and traffic. Use ASAP or today by a time.",
      },
      {
        q: "Will you wait at a London reception?",
        a: "If you tell us. Waiting time is part of the quote. Surprise waits are how same-day jobs miss the delivery window.",
      },
      {
        q: "Is there a London phone number on this site?",
        a: "No. Send the quote form. We reply by email.",
      },
    ],
    nearby: ["northampton", "milton-keynes", "birmingham", "leicester"],
    services: ["dedicated-direct-courier", "document-courier", "out-of-hours-courier"],
    guides: ["how-fast-can-a-courier-collect"],
  }),
  location({
    slug: "lincoln",
    name: "Lincoln",
    region: "East Midlands",
    title: "Same-day courier in Lincoln | Same Day Courier",
    description:
      "Lincoln same-day courier across Lincolnshire, quoted from Leicester. Send postcodes, item and timing. No public price list.",
    h1: "Lincoln same-day courier across Lincolnshire",
    intro:
      "Lincoln is east of our base, with a cathedral city centre, a university, and a county of longer rural runs that do not behave like an M1 dash. We quote LN collections when a vehicle can get there and still make the delivery today. Town-centre documents and county pallets are both valid asks. They are not the same quote.",
    sections: [
      {
        h2: "City hill and county miles",
        paragraphs: [
          "A collection up in the city is a parking and access problem. A collection on an industrial estate toward the bypass is a different wait. A delivery deeper into Lincolnshire can use the rest of the day even when the map looks short. Tell us both ends.",
        ],
      },
      {
        h2: "Honesty on rural same-day",
        paragraphs: [
          "If the delivery is a remote farm after a late city collect, we may decline today. That is better than a missed window. Ask anyway if the job is real.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can you collect from Lincoln city centre?",
        a: "Yes, with a realistic wait and a place to stop. Put access notes on the form.",
      },
      {
        q: "Do you cover Lincolnshire villages the same day?",
        a: "We quote them. Same-day depends on the other postcode and the remaining daylight of the working day.",
      },
      {
        q: "Is a single pallet from Lincoln possible?",
        a: "Yes, on a suitable vehicle. Add whether a tail lift or extra labour is needed.",
      },
      {
        q: "How do I get a quote?",
        a: "Use the form on this page. We email the reply. There is no phone number published for this service.",
      },
    ],
    nearby: ["nottingham", "peterborough", "leicester", "doncaster"],
    services: ["parcel-courier", "urgent-pallet-delivery", "same-day-van-courier"],
    guides: ["how-much-does-a-same-day-courier-cost"],
  }),
  location({
    slug: "warwick",
    name: "Warwick",
    region: "West Midlands",
    title: "Same-day courier in Warwick | Same Day Courier",
    description:
      "Same-day courier in Warwick and the south Midlands. Leicester-based. Quote from collection and delivery postcodes. No invented rates.",
    h1: "Same-day courier in Warwick and the south Midlands",
    intro:
      "Warwick collections are often smaller than Birmingham's: town offices, castle-side hospitality, and the business parks toward Leamington and the M40. We cover them same-day from Leicester when a vehicle is free. Send both postcodes. A Warwick to Coventry pouch is not priced like a Warwick to Leeds van.",
    sections: [
      {
        h2: "Town, parks and the M40",
        paragraphs: [
          "If the job is a park on the edge of Warwick, access is usually simpler than the town centre. If it is a timed drop into a restricted street, say so. M40 runs toward London are possible same-day when you ask with enough clock left.",
        ],
      },
      {
        h2: "Leamington and Warwick together",
        paragraphs: [
          "People often mean both towns when they say Warwick. Use the real postcodes. We would rather quote CV31 and CV34 correctly than guess the neighbour.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can you collect in Leamington Spa as well as Warwick?",
        a: "Yes. Put the Leamington postcode on the form. Nearby is not the same as identical.",
      },
      {
        q: "Do you move exhibition goods for events in Warwick?",
        a: "A single item or a van-sized load, yes. A full event build is not this form. Describe dimensions and timing.",
      },
      {
        q: "Are you a local Warwick courier on the high street?",
        a: "No. We are based in Leicester and quote Warwick same-day as part of the Midlands coverage.",
      },
      {
        q: "What if I need collection before 09:00?",
        a: "Ask. Early and out-of-hours work depends on whether we can staff it. Mark the time and use the notes.",
      },
    ],
    nearby: ["coventry", "nuneaton", "birmingham", "rugby"],
    services: ["document-courier", "out-of-hours-courier", "same-day-van-courier"],
    guides: ["how-fast-can-a-courier-collect"],
  }),
  location({
    slug: "rugby",
    name: "Rugby",
    region: "West Midlands",
    title: "Same-day courier in Rugby | Same Day Courier",
    description:
      "Rugby same-day courier on the M1 and M6. Warehouse and town collections quoted from Leicester. Send both postcodes.",
    h1: "Rugby same-day courier on the M1 and M6",
    intro:
      "Rugby sits on a knot of motorways, which is why so many same-day warehouse jobs start or finish there. We quote CV21 and nearby collections from our Leicester base. Town parcels exist too, but the distinctive Rugby ask is a logistics-park crate that missed a trunking cut-off. Send the postcodes and the booking-in time.",
    sections: [
      {
        h2: "Parks first, town second",
        paragraphs: [
          "If we are collecting from a shed, we need vehicle height, dock or tail lift, and how long the yard usually holds a visiting van. If we are collecting from town, we need somewhere to stop. Either way, the other postcode still drives whether same-day is real.",
        ],
      },
      {
        h2: "M1 north and M6 west",
        paragraphs: [
          "Rugby is a useful same-day hinge toward the North West and the East Midlands. It is not a magic hub that makes every destination today. Late requests with long deliveries get an honest no.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can you collect from a Rugby logistics park today?",
        a: "That is a common request. We still need a free vehicle and the site rules. Use the form.",
      },
      {
        q: "Do you need a PO number on the collection?",
        a: "If the site does, put it in the notes. We cannot invent one.",
      },
      {
        q: "Will you wait for a dock to call you on?",
        a: "If you tell us to expect a wait, we can quote it. An unplanned hour in the yard can break the delivery window.",
      },
      {
        q: "Is there a published Rugby rate?",
        a: "No. Quotes are per job.",
      },
    ],
    nearby: ["coventry", "northampton", "leicester", "nuneaton"],
    services: ["urgent-pallet-delivery", "business-to-business-courier", "retail-and-marketplace-collection"],
    guides: ["what-size-van-do-i-need"],
  }),
  location({
    slug: "kettering",
    name: "Kettering",
    region: "East Midlands",
    title: "Same-day courier in Kettering | Same Day Courier",
    description:
      "Kettering same-day collection and delivery, including A14 jobs. Leicester-based quotes from your postcodes. No invented prices.",
    h1: "Kettering same-day collection and delivery",
    intro:
      "Kettering same-day work sits on the A14 as much as the town itself: warehouse cartons, retail stock, and parcels that have to move east or west today. We quote from Leicester. A Kettering to Peterborough run is a different day from Kettering to Manchester. Both start with the form on this page.",
    sections: [
      {
        h2: "A14 and town",
        paragraphs: [
          "Tell us if the collection is a town address or a park off the A14. Parks often need booked arrival times. Town addresses often need a parking plan. We will not assume which Kettering you mean from the town name alone.",
        ],
      },
      {
        h2: "Marketplace and retail collections",
        paragraphs: [
          "Kettering and nearby towns generate a lot of single-item collections for shops and online sellers. If that is the job, say how many pieces, whether they are packed, and whether we need to wait for a label. There is a dedicated service page for marketplace collections.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can you collect a sold eBay item in Kettering today?",
        a: "Yes, as a same-day collection, if a vehicle is free. Use the marketplace collection notes and both postcodes.",
      },
      {
        q: "Do you go east on the A14 the same day?",
        a: "We quote it. Same-day still depends on the remaining day and the delivery postcode.",
      },
      {
        q: "Are you based in Kettering?",
        a: "No. Leicester is the base. Kettering is inside the area we quote for same-day.",
      },
      {
        q: "What if the seller is only free after work?",
        a: "Ask as out-of-hours in the notes. We will say if we can staff it. We will not pretend we have evening crews on every street.",
      },
    ],
    nearby: ["northampton", "peterborough", "corby", "leicester"],
    services: ["retail-and-marketplace-collection", "parcel-courier", "out-of-hours-courier"],
    guides: ["how-fast-can-a-courier-collect"],
  }),
  location({
    slug: "mansfield",
    name: "Mansfield",
    region: "East Midlands",
    title: "Same-day courier in Mansfield | Same Day Courier",
    description:
      "Same-day courier in Mansfield and north Nottinghamshire. Quoted from Leicester. Send postcodes for a price. No public rates.",
    h1: "Same-day courier in Mansfield and north Nottinghamshire",
    intro:
      "Mansfield sits north of Nottingham, with town collections and industrial work that often heads for the M1. We cover it same-day from Leicester when a vehicle is free. We do not treat Mansfield as a suburb of Nottingham for pricing. The NG postcode still needs its pair at the other end.",
    sections: [
      {
        h2: "Town and former pit-town industry",
        paragraphs: [
          "Mansfield jobs are a mix of high-street parcels, trade counters and small plants. Access can be tighter than a purpose-built park. If we need to carry through a shop or wait for a manager, write that down. Labour and time are part of the quote.",
        ],
      },
      {
        h2: "North Nottinghamshire onward",
        paragraphs: [
          "From Mansfield we often quote onward to Sheffield, Derby, Nottingham or Leicester the same day. Longer north or west runs need an earlier start. The form is how we see the clock.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can you collect from a Mansfield shop before it opens?",
        a: "Ask with a time. Early collections depend on staffing that day, not a standing Mansfield roster.",
      },
      {
        q: "Do you take pallets from north Nottinghamshire?",
        a: "Single pallets, yes, on the right vehicle. Describe the pallet and the forklift situation.",
      },
      {
        q: "Is Mansfield the same price as Nottingham?",
        a: "Not automatically. Different miles, different access. We quote each job.",
      },
      {
        q: "How do I ask?",
        a: "Send the quote form. We reply by email.",
      },
    ],
    nearby: ["nottingham", "chesterfield", "sheffield", "derby"],
    services: ["parcel-courier", "business-to-business-courier", "urgent-pallet-delivery"],
    guides: ["how-much-does-a-same-day-courier-cost"],
  }),
  location({
    slug: "chesterfield",
    name: "Chesterfield",
    region: "East Midlands",
    title: "Same-day courier in Chesterfield | Same Day Courier",
    description:
      "Chesterfield same-day courier for Peak and M1 jobs. Leicester-based. Quote from your postcodes. No invented prices or reviews.",
    h1: "Chesterfield same-day courier for Peak and M1 jobs",
    intro:
      "Chesterfield sits between Derby, Sheffield and the Peak, which makes same-day asks a split personality: fast M1 freight, or a slower run into hill towns. We quote both from Leicester. Tell us which you actually have. A Chesterfield estate pallet is not a Bakewell shop collection.",
    sections: [
      {
        h2: "M1 side versus Peak side",
        paragraphs: [
          "If the job hugs the M1, timing looks like other East Midlands motorway work. If it climbs into the Peak, miles are slower and vans need to match the lanes and parking. We will not quote a Peak delivery as if it were a dual-carriageway dash.",
        ],
      },
      {
        h2: "Trade and town",
        paragraphs: [
          "Chesterfield trade counters, small plants and town parcels all come through the same form. Add weight, awkward size and whether the item is packed.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can you deliver into the Peak District the same day?",
        a: "We quote it. Same-day depends on collection time and how far into the hills the postcode sits.",
      },
      {
        q: "Do you collect from Chesterfield trading estates?",
        a: "Yes. Put unit number, dock detail and the delivery postcode on the form.",
      },
      {
        q: "Are you a local Chesterfield firm?",
        a: "No. We are based in Leicester. Chesterfield is part of the same-day area we will quote.",
      },
      {
        q: "Will you give a price on the phone?",
        a: "There is no phone number on this site. Use the form and we email the quote.",
      },
    ],
    nearby: ["sheffield", "derby", "mansfield", "doncaster"],
    services: ["same-day-van-courier", "urgent-pallet-delivery", "furniture-and-single-item-move"],
    guides: ["what-size-van-do-i-need"],
  }),
  location({
    slug: "doncaster",
    name: "Doncaster",
    region: "Yorkshire",
    title: "Same-day courier in Doncaster | Same Day Courier",
    description:
      "Doncaster same-day courier on the A1(M). Logistics parks and town collections quoted from Leicester. Send both postcodes.",
    h1: "Doncaster same-day courier on the A1(M)",
    intro:
      "Doncaster is a logistics town as much as a market town, which is why same-day requests here often start on a park next to the A1(M). We quote those collections from Leicester, along with town parcels. A Doncaster dock with a booked slot is a different job from a high-street pickup. Put the facts on the form.",
    sections: [
      {
        h2: "Parks, rail and town",
        paragraphs: [
          "If your site needs a vehicle registration list or a half-hour wait for a dock, say so. If we are collecting a parcel from a shop, say whether it is packed and labelled. Doncaster to Leeds, Sheffield or the East Midlands can still be same-day. Doncaster to the far south late in the afternoon may not.",
        ],
      },
      {
        h2: "Airport and iPort style sites",
        paragraphs: [
          "Named logistics sites around Doncaster have their own rules. We do not pretend to know every code. Paste the instruction you were given into the notes.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can you collect from a Doncaster logistics park today?",
        a: "That is a normal request. We still need a free vehicle, the site rules and the delivery postcode.",
      },
      {
        q: "Do you move a single pallet from Doncaster?",
        a: "Yes, on a suitable vehicle. Multi-drop pallet networks are not this service.",
      },
      {
        q: "Is Doncaster same-day cheaper because it is on the A1?",
        a: "Motorway access helps the clock. It does not create a published tariff. We quote the job.",
      },
      {
        q: "How do I book?",
        a: "You do not book on this page. You request a quote. Booking happens only after you accept.",
      },
    ],
    nearby: ["sheffield", "leeds", "york", "lincoln"],
    services: ["urgent-pallet-delivery", "dedicated-direct-courier", "business-to-business-courier"],
    guides: ["how-fast-can-a-courier-collect"],
  }),
  location({
    slug: "york",
    name: "York",
    region: "Yorkshire",
    title: "Same-day courier in York | Same Day Courier",
    description:
      "Same-day courier in York, including city-centre access constraints. Leicester-based quotes. No public prices or invented ETAs.",
    h1: "Same-day courier in York",
    intro:
      "York same-day work is shaped by a tight historic centre as much as by the A64. We quote collections from Leicester when the day is long enough. A walled-city document with nowhere to stop is not the same job as a retail park carton. Tell us which. We will not invent a York scooter fleet to dodge vans.",
    sections: [
      {
        h2: "Inside the walls and outside",
        paragraphs: [
          "If the address is inside restricted streets, we need a meeting point or a loading window. If it is a business park on the ring, access is usually simpler. Same-day from York to Leeds or the East Midlands is a fair question in the morning. Late city collections with a long delivery are how jobs fall off today.",
        ],
      },
      {
        h2: "Tourism days and working days",
        paragraphs: [
          "Busy visitor days make city-centre waits longer. If you know it will be slow, say so. Surprise congestion is still congestion, and it still eats the delivery window.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can a van collect inside York city centre?",
        a: "Sometimes, with a plan. Give access notes. If a van cannot reach the door, name a collection point.",
      },
      {
        q: "Do you collect from the university or hospitals?",
        a: "Yes, with a postcode and where to report. Add department or ward detail in the notes.",
      },
      {
        q: "Are you based in York?",
        a: "No. Leicester is the base. York is a same-day area we quote when time allows.",
      },
      {
        q: "Will you quote without a delivery postcode?",
        a: "No. York to Hull and York to Leicester are different jobs.",
      },
    ],
    nearby: ["leeds", "hull", "doncaster", "sheffield"],
    services: ["document-courier", "parcel-courier", "dedicated-direct-courier"],
    guides: ["how-much-does-a-same-day-courier-cost"],
  }),
  location({
    slug: "hull",
    name: "Hull",
    region: "Yorkshire",
    title: "Same-day courier in Hull | Same Day Courier",
    description:
      "Hull same-day courier to the East Midlands and beyond. Port, city and estate collections quoted from Leicester. No invented prices.",
    h1: "Hull same-day courier to the East Midlands and beyond",
    intro:
      "Hull is a longer same-day reach from Leicester than Nottingham or Derby. Port documents, city parcels and estate freight still get quoted when a vehicle can make the Humber and the delivery on the same day. We will not pretend Hull is local. We will say yes or no based on the clock you give us.",
    sections: [
      {
        h2: "Port, city and estates",
        paragraphs: [
          "A port or dock-related collection can involve extra checks. An estate on the edge of Hull is usually simpler. A city-centre parcel needs a stop. Put the constraint in the notes. Hull to the East Midlands same-day is the classic ask. Hull to the South West late in the day is the one we often decline.",
        ],
      },
      {
        h2: "Why the form asks for both postcodes",
        paragraphs: [
          "Hull is not a zone with one price. The other end of the job is half the quote. If you only have a town name so far, wait until you have a postcode, or say so in the notes and expect a range rather than a firm figure.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can you collect from the port area?",
        a: "We can quote it if you give access rules. We cannot invent a port pass.",
      },
      {
        q: "Is same-day from Hull to Leicester realistic?",
        a: "In the morning, often. In the late afternoon, less so. Send the request and we will tell you.",
      },
      {
        q: "Do you take pallets out of Hull?",
        a: "Single pallets, yes, on a suitable vehicle. Describe weight and whether a tail lift is needed.",
      },
      {
        q: "How do I reach you?",
        a: "The quote form on this page. We reply by email. There is no published phone number for this service.",
      },
    ],
    nearby: ["york", "doncaster", "leeds", "lincoln"],
    services: ["urgent-pallet-delivery", "document-courier", "dedicated-direct-courier"],
    guides: ["how-fast-can-a-courier-collect"],
  }),
  location({
    slug: "stoke-on-trent",
    name: "Stoke-on-Trent",
    region: "West Midlands",
    title: "Same-day courier in Stoke-on-Trent | Same Day Courier",
    description:
      "Stoke-on-Trent same-day courier for the Potteries. Leicester-based quotes for city, factory and estate jobs. No public price list.",
    h1: "Stoke-on-Trent same-day courier for the Potteries",
    intro:
      "Stoke-on-Trent same-day work is a string of towns and factories rather than one centre. We quote collections across the Potteries from Leicester when a vehicle can cross and still deliver today. Ceramics, parts, parcels and documents all appear. Fragile notes matter here more than on a generic Midlands page.",
    sections: [
      {
        h2: "Six towns, one form",
        paragraphs: [
          "Hanley is not Fenton, and a factory collection is not a city parcel. Use the correct postcode. If the item is fragile finished ware, say how it is packed. We will not assume a crate is ready to stack.",
        ],
      },
      {
        h2: "West toward the M6",
        paragraphs: [
          "Stoke sits toward the M6, so Manchester and Birmingham same-day from here is a different clock than a run back to Leicester. Tell us the other end. Dedicated space for fragile loads is a reasonable note to add.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can you collect fragile ceramics same day?",
        a: "Yes, if they are packed for a van. We are not a fine-art installer. Describe packing and whether a cage or extra care is needed.",
      },
      {
        q: "Do you collect from factory goods-in?",
        a: "Yes, with booking-in times and vehicle limits in the notes.",
      },
      {
        q: "Are you a Stoke courier based in the city?",
        a: "No. Leicester is the base. Stoke-on-Trent is an area we quote for same-day.",
      },
      {
        q: "Will you quote several small drops around the Potteries?",
        a: "List them in the notes. Multi-drop is a different quote from a single collection and delivery.",
      },
    ],
    nearby: ["manchester", "wolverhampton", "derby", "birmingham"],
    services: ["parcel-courier", "business-to-business-courier", "dedicated-direct-courier"],
    guides: ["what-size-van-do-i-need"],
  }),
  location({
    slug: "wolverhampton",
    name: "Wolverhampton",
    region: "West Midlands",
    title: "Same-day courier in Wolverhampton | Same Day Courier",
    description:
      "Wolverhampton same-day courier across the Black Country. Quoted from Leicester. Send postcodes, item and timing. No invented rates.",
    h1: "Wolverhampton same-day courier across the Black Country",
    intro:
      "Wolverhampton same-day asks are often Black Country trade: parts between plants, a pallet, or a parcel that has to beat a factory cut-off. We quote from Leicester, not from a Wolverhampton counter. WV postcodes still need the other end. Birmingham is next door and still a different job.",
    sections: [
      {
        h2: "Black Country access",
        paragraphs: [
          "Industrial collections here can mean tight yards, height bars and a wait at goods-in. Put those on the form. A city-centre pouch with nowhere to stop is the other flavour. We will not quote them as one Wolverhampton average.",
        ],
      },
      {
        h2: "M6 and the rest of the day",
        paragraphs: [
          "From Wolverhampton, the M6 can take a job north or south the same day if you ask early. A late collection with a long delivery is how same-day becomes tomorrow. We will say that plainly.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can you collect from a Black Country plant today?",
        a: "Yes, when a vehicle and the site rules match. Send access notes and the delivery postcode.",
      },
      {
        q: "Is Wolverhampton priced the same as Birmingham?",
        a: "Not automatically. Different miles and access. Each job is quoted.",
      },
      {
        q: "Do you take Luton-size loads?",
        a: "When that is the right vehicle. Choose the weight band and describe the piece.",
      },
      {
        q: "How do I ask for a quote?",
        a: "Use the form. We email the reply. This site does not publish a phone number.",
      },
    ],
    nearby: ["birmingham", "stoke-on-trent", "coventry", "derby"],
    services: ["business-to-business-courier", "urgent-pallet-delivery", "same-day-van-courier"],
    guides: ["how-much-does-a-same-day-courier-cost"],
  }),
  location({
    slug: "hinckley",
    name: "Hinckley",
    region: "East Midlands",
    title: "Same-day courier in Hinckley | Same Day Courier",
    description:
      "Hinckley same-day courier, close to our Leicester base. M69 collections and town parcels quoted from your postcodes. No public rates.",
    h1: "Hinckley same-day courier, close to our Leicester base",
    intro:
      "Hinckley is one of the closest same-day collection towns to our Leicester base, on the M69 toward Coventry. That makes local collects easier to confirm than a late Manchester ask, but we still quote from the two postcodes you send. Town parcels, warehouse cartons and single items all use this form.",
    sections: [
      {
        h2: "Town, A5 and M69",
        paragraphs: [
          "Hinckley work is often a short run into Leicester or Coventry, or a warehouse collection toward the A5. Proximity helps the clock. It does not create a published Hinckley tariff, and it does not mean every vehicle is sitting on the high street waiting.",
        ],
      },
      {
        h2: "What to put in the notes",
        paragraphs: [
          "If the collection is a shop with no rear access, say so. If it is a unit with a dock, say so. Small towns still have awkward doors.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can you collect in Hinckley this morning?",
        a: "Often, because it is close to Leicester. It still depends on a free vehicle of the right size. Ask on the form.",
      },
      {
        q: "Do you go Hinckley to Coventry same day?",
        a: "That is a short same-day ask when a van is free. Send both postcodes.",
      },
      {
        q: "Can you move a single furniture item from a Hinckley home?",
        a: "Yes, on a suitable van. Stairs, parking and whether the item is assembled belong in the notes.",
      },
      {
        q: "Is the quote a booking?",
        a: "No. You are not booked until you accept.",
      },
    ],
    nearby: ["leicester", "nuneaton", "coventry", "loughborough"],
    services: ["furniture-and-single-item-move", "parcel-courier", "same-day-van-courier"],
    guides: ["how-fast-can-a-courier-collect"],
  }),
  location({
    slug: "nuneaton",
    name: "Nuneaton",
    region: "West Midlands",
    title: "Same-day courier in Nuneaton | Same Day Courier",
    description:
      "Nuneaton same-day courier on the A5 and M69. Leicester-based quotes for town and estate collections. No invented prices.",
    h1: "Nuneaton same-day courier on the A5 and M69",
    intro:
      "Nuneaton sits on the A5 and toward the M69, which makes it a same-day hinge between Leicester, Coventry and Birmingham. We quote CV10 and nearby collections from our Leicester base. Town parcels and estate freight both appear. We will not treat Nuneaton as a Coventry add-on for pricing.",
    sections: [
      {
        h2: "A5 freight and town parcels",
        paragraphs: [
          "If the job is an A5 unit, expect yard rules and perhaps a wait. If it is a town address, expect parking notes. The delivery postcode still decides whether the rest of the day is enough. Nuneaton to Leicester is not Nuneaton to Manchester.",
        ],
      },
      {
        h2: "Nearby does not mean identical",
        paragraphs: [
          "Hinckley, Coventry and Nuneaton are close on a map and different at the kerb. Use real postcodes. If you need a dedicated van along the A5, say dedicated in the notes.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can you collect from a Nuneaton industrial unit today?",
        a: "Yes, when a vehicle is free and the unit can take it. Add access notes.",
      },
      {
        q: "Do you deliver into Birmingham from Nuneaton same day?",
        a: "That is a normal ask. Traffic still matters. Send the request as soon as you can.",
      },
      {
        q: "Are you based in Nuneaton?",
        a: "No. Leicester is the base. Nuneaton is inside the same-day area we quote.",
      },
      {
        q: "How do I get a price?",
        a: "The form on this page. We email the quote. There is no click-to-call.",
      },
    ],
    nearby: ["hinckley", "coventry", "leicester", "birmingham"],
    services: ["same-day-van-courier", "parcel-courier", "business-to-business-courier"],
    guides: ["how-much-does-a-same-day-courier-cost"],
  }),
];
