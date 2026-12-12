/**
 * Nightly rates for the WHOLE property, in INR, before taxes.
 *
 * Single source of truth for every price shown on the site (property cards,
 * desktop booking panel, mobile booking bar).
 *
 * How a night's rate is picked, most specific first:
 *   1. dates  — a single night, keyed "YYYY-MM-DD" (the check-in date of that night)
 *   2. months — every night in a month, keyed "YYYY-MM"
 *   3. base   — every other night
 *
 * Leave a property out to hide its price.
 */
export type RateSchedule = {
  base: number;
  months?: Record<string, number>;
  dates?: Record<string, number>;
};

export const RATES: Record<string, RateSchedule> = {
  "Kankas House": {
    base: 25000,
    months: {
      "2026-12": 30000,
    },
    dates: {
      "2026-12-30": 40000,
      "2026-12-31": 70000,
      "2027-01-01": 40000,
    },
  },
  "Choti Haveli": {
    base: 8000,
  },
};

export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

/** Today's date in India (YYYY-MM-DD), shifted by offsetDays. */
export function istISO(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
}

function addDays(iso: string, days: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Rate for the night that starts on `iso`. */
export function nightlyRate(property: string, iso: string): number | undefined {
  const s = RATES[property];
  if (!s) return undefined;
  return s.dates?.[iso] ?? s.months?.[iso.slice(0, 7)] ?? s.base;
}

/**
 * The "From" price to show today: the current month's rate if one is set,
 * otherwise the base rate. Single high-demand dates (e.g. New Year's Eve)
 * never become the headline price.
 */
export function fromRate(property: string, todayIso = istISO()): number | undefined {
  const s = RATES[property];
  if (!s) return undefined;
  return s.months?.[todayIso.slice(0, 7)] ?? s.base;
}

/** Total for a stay, night by night. */
export function stayQuote(property: string, checkIn: string, checkOut: string) {
  const rates: number[] = [];
  if (!RATES[property] || !checkIn || !checkOut) return { nights: 0, total: 0, rates, flat: true };
  for (let d = checkIn; d < checkOut && rates.length < 60; d = addDays(d, 1)) {
    rates.push(nightlyRate(property, d)!);
  }
  const total = rates.reduce((a, b) => a + b, 0);
  const flat = rates.every((r) => r === rates[0]);
  return { nights: rates.length, total, rates, flat };
}
