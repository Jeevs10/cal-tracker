const TIMEZONE = process.env.NEXT_PUBLIC_TIMEZONE || "UTC";

/** Today's date as YYYY-MM-DD in the app's configured timezone. */
export function todayISO(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(new Date());
}

export function formatDateLong(dateISO: string): string {
  const [year, month, day] = dateISO.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/** Current month as YYYY-MM in the app's configured timezone. */
export function currentMonthISO(): string {
  return todayISO().slice(0, 7);
}

export function shiftMonth(monthISO: string, delta: number): string {
  const [year, month] = monthISO.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function formatMonthLabel(monthISO: string): string {
  const [year, month] = monthISO.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, 1));
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

/** Weeks (Sun-Sat) of dates covering the given month, padded with adjacent-month days. */
export function getMonthGrid(monthISO: string): { date: string; inMonth: boolean }[][] {
  const [year, month] = monthISO.split("-").map(Number);
  const firstOfMonth = new Date(Date.UTC(year, month - 1, 1));
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const startWeekday = firstOfMonth.getUTCDay();

  const cells: { date: string; inMonth: boolean }[] = [];

  for (let i = 0; i < startWeekday; i++) {
    const d = new Date(Date.UTC(year, month - 1, 1 - (startWeekday - i)));
    cells.push({ date: isoFromUTCDate(d), inMonth: false });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({ date: isoFromUTCDate(new Date(Date.UTC(year, month - 1, day))), inMonth: true });
  }
  while (cells.length % 7 !== 0) {
    const last = new Date(cells[cells.length - 1].date + "T00:00:00Z");
    cells.push({ date: isoFromUTCDate(new Date(last.getTime() + 86400000)), inMonth: false });
  }

  const weeks: { date: string; inMonth: boolean }[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export function daysBetween(fromISO: string, toISO: string): number {
  const from = new Date(fromISO + "T00:00:00Z").getTime();
  const to = new Date(toISO + "T00:00:00Z").getTime();
  return Math.round((to - from) / 86400000);
}

export function previousDayISO(dateISO: string): string {
  const date = new Date(dateISO + "T00:00:00Z");
  return isoFromUTCDate(new Date(date.getTime() - 86400000));
}

function isoFromUTCDate(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}
