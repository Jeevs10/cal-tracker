import Link from "next/link";
import { and, eq, gte, lte } from "drizzle-orm";
import { db } from "@/lib/db";
import { foodLogs } from "@/lib/db/schema";
import { requireUserId } from "@/lib/auth";
import {
  currentMonthISO,
  formatMonthLabel,
  getMonthGrid,
  shiftMonth,
  todayISO,
} from "@/lib/date";

const WEEKDAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const userId = await requireUserId();
  const { month: monthParam } = await searchParams;
  const month = monthParam || currentMonthISO();

  const weeks = getMonthGrid(month);
  const rangeStart = weeks[0][0].date;
  const rangeEnd = weeks[weeks.length - 1][6].date;

  const entries = await db
    .select({ logDate: foodLogs.logDate, calories: foodLogs.calories })
    .from(foodLogs)
    .where(and(eq(foodLogs.userId, userId), gte(foodLogs.logDate, rangeStart), lte(foodLogs.logDate, rangeEnd)));

  const caloriesByDate = new Map<string, number>();
  for (const entry of entries) {
    caloriesByDate.set(entry.logDate, (caloriesByDate.get(entry.logDate) || 0) + Number(entry.calories));
  }

  const today = todayISO();

  return (
    <div className="px-4 pt-6">
      <div className="mb-4 flex items-center justify-between">
        <Link
          href={`/calendar?month=${shiftMonth(month, -1)}`}
          className="clay-btn flex h-9 w-9 items-center justify-center rounded-full bg-card text-lg font-bold text-foreground"
        >
          ‹
        </Link>
        <h1 className="font-display text-2xl font-bold text-foreground">{formatMonthLabel(month)}</h1>
        <Link
          href={`/calendar?month=${shiftMonth(month, 1)}`}
          className="clay-btn flex h-9 w-9 items-center justify-center rounded-full bg-card text-lg font-bold text-foreground"
        >
          ›
        </Link>
      </div>

      <div className="mb-2 grid grid-cols-7 text-center text-xs font-bold text-muted-foreground">
        {WEEKDAY_LABELS.map((d, i) => (
          <div key={i}>{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {weeks.flat().map((cell) => {
          const calories = caloriesByDate.get(cell.date);
          const dayNum = Number(cell.date.slice(8, 10));
          const isToday = cell.date === today;
          return (
            <Link
              key={cell.date}
              href={`/calendar/${cell.date}`}
              className={`flex aspect-square flex-col items-center justify-center rounded-2xl text-sm transition-transform active:scale-90 ${
                cell.inMonth ? "text-foreground" : "text-muted-foreground/40"
              } ${isToday ? "border-2 border-primary bg-primary/10 font-bold" : ""}`}
            >
              <span className="font-bold">{dayNum}</span>
              {calories != null && <span className="mt-0.5 h-1.5 w-1.5 rounded-full bg-accent" />}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
