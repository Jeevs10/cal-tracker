"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CompanionMascot } from "@/components/CompanionMascot";
import { BiomeScene } from "@/components/BiomeScene";
import { COMPANIONS, getCompanionName, type CompanionSpecies } from "@/lib/companions";

export function CompanionPicker({
  level,
  activeCompanion,
  companionNames,
}: {
  level: number;
  activeCompanion: CompanionSpecies;
  companionNames?: unknown;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<CompanionSpecies | null>(null);
  const [active, setActive] = useState(activeCompanion);

  async function select(species: CompanionSpecies) {
    if (species === active) return;
    setBusy(species);
    try {
      const res = await fetch("/api/companion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ species }),
      });
      if (res.ok) {
        setActive(species);
        router.refresh();
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {COMPANIONS.map((c) => {
        const unlocked = level >= c.unlockLevel;
        const isActive = c.id === active;
        const nickname = getCompanionName(companionNames, c.id);
        const hasNickname = nickname !== c.name;
        return (
          <button
            key={c.id}
            onClick={() => unlocked && select(c.id)}
            disabled={!unlocked || busy === c.id}
            className={`clay-card relative flex min-h-[220px] flex-col justify-end overflow-hidden p-0 text-center transition-transform active:scale-95 ${
              isActive ? "ring-4 ring-primary" : ""
            }`}
          >
            <BiomeScene species={c.id} className={!unlocked ? "opacity-30 grayscale" : "opacity-90"} />
            <div className={`absolute inset-0 z-10 ${!unlocked ? "grayscale" : ""}`}>
              <CompanionMascot species={c.id} mood="happy" fill animated={unlocked} className="drop-shadow-xl" />
            </div>
            <div className="relative z-20 m-3 rounded-xl bg-card/85 px-3 py-2 backdrop-blur-sm">
              <p className="font-display text-lg font-semibold text-foreground">
                {unlocked && hasNickname ? nickname : c.name}
              </p>
              {unlocked ? (
                <p className="text-xs font-semibold text-muted-foreground">
                  {hasNickname ? `${c.name} — ${c.tagline}` : c.tagline}
                </p>
              ) : (
                <p className="text-xs font-bold text-muted-foreground">🔒 Unlocks at Lv {c.unlockLevel}</p>
              )}
              {isActive && (
                <span className="mt-1 inline-block rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">
                  Active
                </span>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
