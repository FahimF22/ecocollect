/** Business dates (pickup days, report ranges) are in Bangladesh time, UTC+6 with no DST. */
export const BUSINESS_TIME_ZONE = 'Asia/Dhaka';
const DHAKA_OFFSET = '+06:00';

const dateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: BUSINESS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** `YYYY-MM-DD` of the given moment in Bangladesh. */
export const dhakaDateString = (date = new Date()) => dateFormatter.format(date);

/** Midnight in Bangladesh at the start of a `YYYY-MM-DD` day. */
export const startOfDhakaDay = (day: string) => new Date(`${day}T00:00:00${DHAKA_OFFSET}`);

export const addDays = (date: Date, days: number) => new Date(date.getTime() + days * 86_400_000);

/** `YYYY-MM-DD` that is `days` after today in Bangladesh. */
export const dhakaDateFromToday = (days: number) => dhakaDateString(addDays(new Date(), days));

/** True for a real calendar date in `YYYY-MM-DD` format (rejects 2026-02-30). */
export function isValidDateString(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

const readableDate = new Intl.DateTimeFormat('en-GB', {
  timeZone: BUSINESS_TIME_ZONE,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/** "Mon, 28 Dec 2026" in Bangladesh time, for messages and notifications. */
export const formatDhakaDate = (date: Date) => readableDate.format(date);

/** `YYYY-MM` keys of the last `count` months up to this one, in Bangladesh time. */
export function lastMonthKeys(count: number, now = new Date()) {
  const [year, month] = dhakaDateString(now).split('-').map(Number) as [number, number];
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1 - (count - 1 - index), 1));
    return date.toISOString().slice(0, 7);
  });
}
