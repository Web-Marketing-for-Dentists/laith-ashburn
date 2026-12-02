/* The limited-time implant offer, in one place so every variant stays in step.

   The page is server-rendered, so `getOffer()` runs per request: on the end date the copy reads
   "Ends today", before it "Ends Dec 2", and after it the offer disappears and the pages fall back
   to the standing $2,999 price instead of advertising a deal that is over. To run the next promo,
   change `endsOn` (YYYY-MM-DD, practice local time) and `price`. */

export const offer = {
  price: "$2,900",
  standardPrice: "$2,999",
  name: "Implant, Abutment & Crown",
  endsOn: "2026-12-02",
  timeZone: "America/New_York",
  consultValue: "$199",
} as const;

const ymd = (date: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: offer.timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);

export function getOffer(now: Date = new Date()) {
  const today = ymd(now);
  const active = today <= offer.endsOn;
  const endsToday = today === offer.endsOn;
  const endDate = new Date(`${offer.endsOn}T12:00:00Z`);
  const endsLabel = !active
    ? ""
    : endsToday
      ? "Ends today"
      : `Ends ${new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" }).format(endDate)}`;
  return {
    active,
    endsToday,
    endsLabel,
    price: active ? offer.price : offer.standardPrice,
    name: offer.name,
    consultValue: offer.consultValue,
  };
}

export const requestHref = "/appointment-request?interest=Dental%20Implants";
