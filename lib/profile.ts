import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { userProfile } from "@/lib/db/schema";
import type { CompanionNames, CompanionSpecies } from "@/lib/companions";

export async function getOrCreateProfile(userId: string) {
  const [existing] = await db.select().from(userProfile).where(eq(userProfile.userId, userId));
  if (existing) return existing;

  const [created] = await db
    .insert(userProfile)
    .values({ userId })
    .onConflictDoNothing()
    .returning();

  if (created) return created;

  // Lost a race with a concurrent insert — read back the row it created.
  const [row] = await db.select().from(userProfile).where(eq(userProfile.userId, userId));
  return row;
}

export async function setActiveCompanion(userId: string, species: CompanionSpecies) {
  await db
    .insert(userProfile)
    .values({ userId, activeCompanion: species })
    .onConflictDoUpdate({
      target: userProfile.userId,
      set: { activeCompanion: species, updatedAt: new Date() },
    });
}

export async function setCompanionName(userId: string, species: CompanionSpecies, name: string) {
  const profile = await getOrCreateProfile(userId);
  const names = { ...((profile?.companionNames ?? {}) as CompanionNames), [species]: name };

  await db
    .insert(userProfile)
    .values({ userId, companionNames: names })
    .onConflictDoUpdate({
      target: userProfile.userId,
      set: { companionNames: names, updatedAt: new Date() },
    });
}
