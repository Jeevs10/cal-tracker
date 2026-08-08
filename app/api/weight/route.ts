import { NextRequest, NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import { weightLogs } from "@/lib/db/schema";
import { todayISO } from "@/lib/date";
import { evaluateAchievements } from "@/lib/achievements/evaluate";

export async function POST(request: NextRequest) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as { weightKg: number; note?: string; logDate?: string };
  if (typeof body.weightKg !== "number" || body.weightKg <= 0) {
    return NextResponse.json({ error: "weightKg must be a positive number" }, { status: 400 });
  }

  const logDate = body.logDate || todayISO();

  const [upserted] = await db
    .insert(weightLogs)
    .values({ userId, logDate, weightKg: String(body.weightKg), note: body.note || null })
    .onConflictDoUpdate({
      target: [weightLogs.userId, weightLogs.logDate],
      set: { weightKg: String(body.weightKg), note: body.note || null },
    })
    .returning();

  const newAchievements = await evaluateAchievements(userId, logDate, "weight_logged");

  return NextResponse.json({ log: upserted, newAchievements });
}
