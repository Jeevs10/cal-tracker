import { NextRequest, NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { setCompanionName } from "@/lib/profile";
import { COMPANIONS, type CompanionSpecies } from "@/lib/companions";

const MAX_NAME_LENGTH = 20;

export async function POST(request: NextRequest) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { species, name } = (await request.json()) as { species?: string; name?: string };
  const valid = COMPANIONS.some((c) => c.id === species);
  if (!species || !valid) {
    return NextResponse.json({ error: "Unknown companion" }, { status: 400 });
  }

  const trimmed = name?.trim() ?? "";
  if (!trimmed || trimmed.length > MAX_NAME_LENGTH) {
    return NextResponse.json({ error: `Name must be 1-${MAX_NAME_LENGTH} characters` }, { status: 400 });
  }

  await setCompanionName(userId, species as CompanionSpecies, trimmed);
  return NextResponse.json({ ok: true, name: trimmed });
}
