/** Business days are counted in Bangladesh time, like the API does. */
const dhakaDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Dhaka",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const DAY_MS = 24 * 60 * 60 * 1000;

/** YYYY-MM-DD in Dhaka, `days` from today (Bangladesh has no daylight saving). */
export const dhakaDateFromToday = (days = 0) =>
  dhakaDay.format(new Date(Date.now() + days * DAY_MS));

/** "Mon, 28 Dec 2026" for a YYYY-MM-DD date. */
export const formatDateOnly = (value: string) =>
  new Date(`${value}T00:00:00+06:00`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  });
