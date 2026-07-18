import { formatInTimeZone, toZonedTime, fromZonedTime } from 'date-fns-tz';

export const TZ = 'Asia/Kolkata';

export function nowIST(): Date {
  return new Date();
}

export function fmtIST(d: Date | string | number, pattern = 'EEE, dd MMM yyyy • HH:mm') {
  return formatInTimeZone(new Date(d), TZ, pattern);
}

export function todayISTBounds() {
  const now = new Date();
  const z = toZonedTime(now, TZ);
  const start = new Date(z); start.setHours(0, 0, 0, 0);
  const end = new Date(z); end.setHours(23, 59, 59, 999);
  return { start: fromZonedTime(start, TZ), end: fromZonedTime(end, TZ) };
}

export function istDateOnly(d: Date | string | number) {
  return formatInTimeZone(new Date(d), TZ, 'yyyy-MM-dd');
}
