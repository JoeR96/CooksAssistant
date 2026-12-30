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

/** The Monday of the week that holds this day. */
export const weekStart = (day: string) => addDays(day, -((parse(day).getUTCDay() + 6) % 7));

export const weekDays = (monday: string) => Array.from({ length: 7 }, (_, i) => addDays(monday, i));

export const weekdayName = (day: string) => show(day, { weekday: "long" });

/** "Monday 28" */
export const dayLabel = (day: string) => `${weekdayName(day)} ${show(day, { day: "numeric" })}`;

/** "28 December to 3 January" */
export const weekLabel = (monday: string) => {
  const sunday = addDays(monday, 6);
  const sameMonth = monday.slice(0, 7) === sunday.slice(0, 7);
  return `${show(monday, sameMonth ? { day: "numeric" } : { day: "numeric", month: "long" })} to ${show(sunday, { day: "numeric", month: "long" })}`;
};

export const weekPlanName = (monday: string) => `Week of ${show(monday, { day: "numeric", month: "long" })}`;
