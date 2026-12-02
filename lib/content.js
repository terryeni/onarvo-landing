export const ITEM_TYPES = [
  { value: "documents", label: "Documents" },
  { value: "small_parcel", label: "Small parcel" },
  { value: "large_parcel", label: "Large parcel" },
  { value: "pallet", label: "Pallet" },
  { value: "house_item", label: "House item / furniture" },
  { value: "other", label: "Other" },
];

export const WEIGHT_BANDS = [
  { value: "up_to_10", label: "Up to 10 kg" },
  { value: "10_25", label: "10 to 25 kg" },
  { value: "25_50", label: "25 to 50 kg" },
  { value: "50_100", label: "50 to 100 kg" },
  { value: "over_100", label: "Over 100 kg or a pallet" },
];

export const WHEN_NEEDED = [
  { value: "asap", label: "ASAP" },
  { value: "today_by", label: "Today by a time" },
  { value: "scheduled", label: "Scheduled" },
];

export const VEHICLES = [
  {
    name: "Small van",
    summary: "Documents, small parcels and items that fit on a seat or in a compact load space.",
  },
  {
    name: "SWB",
    summary: "Short-wheelbase van for mixed parcels and everyday trade drops.",
  },
  {
    name: "LWB",
    summary: "Long-wheelbase van for bulkier loads that still need same-day timing.",
  },
  {
    name: "Luton",
    summary: "Box van, often with a tail lift, for pallets, retail stock and house items.",
  },
];

export const USE_CASES = [
  { name: "Business urgent", summary: "Parts, samples and time-critical drops that cannot wait until tomorrow." },
  { name: "Documents", summary: "Contracts, packs and papers that need a named same-day run." },
  { name: "Parcels", summary: "One box or several, collected and delivered the same day." },
  { name: "Pallets", summary: "Single pallets for trade, warehouse and shop replenishment." },
  { name: "Retail and trade", summary: "Store stock, display items and supplier collections across the UK." },
  { name: "House items", summary: "Furniture and household pieces that need a van, not a parcel network." },
];

export const HOW_IT_WORKS = [
  {
    step: "1",
    title: "Send the job",
    body: "Tell us the collection and delivery postcodes, what it is, the weight band, and when you need it.",
  },
  {
    step: "2",
    title: "Get a quote",
    body: "We read the request and reply with a quote, or we tell you straight if we cannot do it today.",
  },
  {
    step: "3",
    title: "We collect and deliver",
    body: "Once you accept, we confirm a collection time and keep you updated through to delivery.",
  },
];

export function faqs(config) {
  const brand = config.brandName;
  return [
    {
      q: `Do you collect on the same day?`,
      a: `Yes, when we have a vehicle free. Mark the request as ASAP or today by a time, and we will confirm whether we can collect. If we cannot do it today, we will say so.`,
    },
    {
      q: `Which areas do you cover?`,
      a: `${brand} is based in Leicester. We cover the East Midlands as standard and run same-day jobs UK-wide, depending on collection time and destination.`,
    },
    {
      q: `How do I get a price?`,
      a: `There is no public price list, because every run is different. Fill in the quote form with both postcodes, the item type, weight band and timing. We email a quote back. You are not booked until you accept.`,
    },
    {
      q: `What can you carry?`,
      a: `Documents, parcels, pallets, retail and trade stock, and house items, in a small van, SWB, LWB or Luton. If you are unsure of the vehicle, describe the item in the notes and we will choose.`,
    },
    {
      q: `How quickly will you reply?`,
      a: `Quote requests are emailed to us as soon as you submit them. We aim to reply during working hours the same day, and sooner when you mark the job as ASAP.`,
    },
    {
      q: `Do I need an account?`,
      a: `No. Send a quote request with your name, email and phone. We use those details to quote and to arrange collection.`,
    },
  ];
}

export const SERVICE_SUMMARY =
  "Same-day courier collection and delivery in the United Kingdom. Based in Leicester, covering the East Midlands and UK-wide same-day runs for documents, parcels, pallets, retail and trade, and house items.";

export const AREA_SUMMARY =
  "Based in Leicester. East Midlands same-day as standard. UK-wide same-day according to collection time and destination.";
