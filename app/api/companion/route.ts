import { NextRequest, NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { getLevelInfo } from "@/lib/gamification";
import { setActiveCompanion } from "@/lib/profile";
import { COMPANIONS, isCompanionUnlocked, type CompanionSpecies } from "@/lib/companions";

export async function POST(request: NextRequest) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { species } = (await request.json()) as { species?: string };
  const valid = COMPANIONS.some((c) => c.id === species);
  if (!species || !valid) {
    return NextResponse.json({ error: "Unknown companion" }, { status: 400 });
  }

  const { level } = await getLevelInfo(userId);
  if (!isCompanionUnlocked(species as CompanionSpecies, level)) {
    return NextResponse.json({ error: "That companion isn't unlocked yet" }, { status: 403 });
  }

  await setActiveCompanion(userId, species as CompanionSpecies);
  return NextResponse.json({ ok: true });
}
