import { addDays, format, parseISO, startOfDay } from "date-fns";

/**
 * Single demo clock for the whole prototype. Seed data is authored around this
 * date, so occupancy, dashboards, applications and new timestamps must read
 * "today" from here instead of the real system clock.
 */
export const DEMO_TODAY_ISO = "2026-12-01";

/** Local midnight of the demo day. Treat as read-only. */
export const DEMO_TODAY = startOfDay(parseISO(DEMO_TODAY_ISO));

/** "YYYY-MM" of the demo day, for month-to-date filters on ISO strings. */
export const DEMO_MONTH_ISO = DEMO_TODAY_ISO.slice(0, 7);

/** Demo day shifted by `days`, as an ISO date (yyyy-MM-dd). */
export function demoDateIso(days: number) {
  return format(addDays(DEMO_TODAY, days), "yyyy-MM-dd");
}

/**
 * Current instant on the demo day: the demo date combined with the real local
 * time of day, so records created during a session still sort in order.
 */
export function demoNow() {
  const real = new Date();
  const now = new Date(DEMO_TODAY);
  now.setHours(real.getHours(), real.getMinutes(), real.getSeconds(), real.getMilliseconds());
  return now;
}

export function demoNowIso() {
  return demoNow().toISOString();
}
