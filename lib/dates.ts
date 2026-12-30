// Plan dates are plain calendar days ("2026-12-28"). Working in UTC keeps them clear of clock changes.

const DAY_MS = 86_400_000;
const HOME_TIME_ZONE = "Europe/London";

const parse = (day: string) => new Date(`${day}T00:00:00Z`);
const toDay = (date: Date) => date.toISOString().slice(0, 10);
const show = (day: string, options: Intl.DateTimeFormatOptions) =>
  parse(day).toLocaleDateString("en-GB", { ...options, timeZone: "UTC" });

export const isDay = (value: unknown): value is string =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(parse(value).getTime()) && toDay(parse(value)) === value;

const homeDay = (moment: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: HOME_TIME_ZONE }).format(moment);

export const today = () => homeDay(new Date());

/** "today at 15:21" or "on 28 December" */
export const whenLabel = (moment: Date) =>
  homeDay(moment) === today()
    ? `today at ${moment.toLocaleTimeString("en-GB", { timeZone: HOME_TIME_ZONE, hour: "2-digit", minute: "2-digit" })}`
    : `on ${show(homeDay(moment), { day: "numeric", month: "long" })}`;

export const addDays = (day: string, count: number) => toDay(new Date(parse(day).getTime() + count * DAY_MS));

/** Every day from one to another, including both. */
export const daysBetween = (from: string, to: string) =>
  Array.from({ length: Math.max(0, Math.round((parse(to).getTime() - parse(from).getTime()) / DAY_MS) + 1) }, (_, i) => addDays(from, i));

export const weekdayName = (day: string) => show(day, { weekday: "long" });

/** "Monday 28" */
export const dayLabel = (day: string) => `${weekdayName(day)} ${show(day, { day: "numeric" })}`;

/** "28 December to 3 January", or "28 December" for one day */
export const rangeLabel = (from: string, to: string) => {
  const last = show(to, { day: "numeric", month: "long" });
  if (from === to) return last;
  const sameMonth = from.slice(0, 7) === to.slice(0, 7);
  return `${show(from, sameMonth ? { day: "numeric" } : { day: "numeric", month: "long" })} to ${last}`;
};
