import { NextRequest, NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import { userProfile } from "@/lib/db/schema";

export async function POST(request: NextRequest) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { amounts } = (await request.json()) as { amounts?: number[] };
  if (
    !Array.isArray(amounts) ||
    amounts.length !== 2 ||
    amounts.some((a) => !Number.isFinite(a) || a <= 0 || a > 5000)
  ) {
    return NextResponse.json({ error: "amounts must be two positive numbers (max 5000ml)" }, { status: 400 });
  }

  await db
    .insert(userProfile)
    .values({ userId, waterQuickAmounts: amounts })
    .onConflictDoUpdate({
      target: userProfile.userId,
      set: { waterQuickAmounts: amounts, updatedAt: new Date() },
    });

  return NextResponse.json({ ok: true, amounts });
}
