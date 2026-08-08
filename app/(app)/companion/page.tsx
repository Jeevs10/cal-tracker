import Link from "next/link";
import { requireUserId } from "@/lib/auth";
import { getLevelInfo } from "@/lib/gamification";
import { getOrCreateProfile } from "@/lib/profile";
import { CompanionPicker } from "@/components/CompanionPicker";
import { LevelBar } from "@/components/LevelBar";
import type { CompanionSpecies } from "@/lib/companions";

export default async function CompanionPage() {
  const userId = await requireUserId();
  const [level, profile] = await Promise.all([getLevelInfo(userId), getOrCreateProfile(userId)]);

  return (
    <div className="px-4 pt-6">
      <div className="mb-4 flex items-center gap-3">
        <Link href="/today" className="clay-btn flex h-9 w-9 items-center justify-center rounded-full bg-card text-lg font-bold text-foreground">
          ‹
        </Link>
        <h1 className="font-display text-2xl font-bold text-foreground">Companions</h1>
      </div>

      <div className="clay-card mb-6 p-4">
        <LevelBar level={level} />
      </div>

      <CompanionPicker
        level={level.level}
        activeCompanion={(profile?.activeCompanion ?? "corgi") as CompanionSpecies}
        companionNames={profile?.companionNames}
      />

      <p className="mt-6 text-center text-sm font-semibold text-muted-foreground">
        Keep logging meals, water, and exercise to level up and unlock new companions.
      </p>
    </div>
  );
}
