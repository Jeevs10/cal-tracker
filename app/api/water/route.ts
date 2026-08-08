import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import { waterLogs } from "@/lib/db/schema";
import { todayISO } from "@/lib/date";
import { evaluateAchievements } from "@/lib/achievements/evaluate";

export async function POST(request: NextRequest) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { amountMl, logDate } = (await request.json()) as { amountMl: number; logDate?: string };
  if (typeof amountMl !== "number" || amountMl <= 0) {
    return NextResponse.json({ error: "amountMl must be a positive number" }, { status: 400 });
  }

  const [inserted] = await db
    .insert(waterLogs)
    .values({ userId, logDate: logDate || todayISO(), amountMl })
    .returning();

  const newAchievements = await evaluateAchievements(userId, inserted.logDate, "water_goal");

  return NextResponse.json({ log: inserted, newAchievements });
}

export async function DELETE(request: NextRequest) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = (await request.json()) as { id: string };
  const [deleted] = await db
    .delete(waterLogs)
    .where(and(eq(waterLogs.id, id), eq(waterLogs.userId, userId)))
    .returning();

  if (!deleted) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
