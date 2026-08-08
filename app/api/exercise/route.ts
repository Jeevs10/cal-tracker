import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import { exerciseLogs } from "@/lib/db/schema";
import { todayISO } from "@/lib/date";
import { evaluateAchievements } from "@/lib/achievements/evaluate";

export async function POST(request: NextRequest) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    activityType: string;
    durationMinutes: number;
    caloriesBurned?: number;
    intensity?: string;
    note?: string;
    logDate?: string;
  };

  if (!body.activityType || typeof body.durationMinutes !== "number") {
    return NextResponse.json({ error: "activityType and durationMinutes are required" }, { status: 400 });
  }

  const [inserted] = await db
    .insert(exerciseLogs)
    .values({
      userId,
      logDate: body.logDate || todayISO(),
      activityType: body.activityType,
      durationMinutes: body.durationMinutes,
      caloriesBurned: body.caloriesBurned != null ? String(body.caloriesBurned) : null,
      intensity: body.intensity || null,
      note: body.note || null,
    })
    .returning();

  const newAchievements = await evaluateAchievements(userId, inserted.logDate, "exercise_goal");

  return NextResponse.json({ log: inserted, newAchievements });
}

export async function DELETE(request: NextRequest) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = (await request.json()) as { id: string };
  const [deleted] = await db
    .delete(exerciseLogs)
    .where(and(eq(exerciseLogs.id, id), eq(exerciseLogs.userId, userId)))
    .returning();

  if (!deleted) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
