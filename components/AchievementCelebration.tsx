"use client";

import { createContext, useCallback, useContext, useState } from "react";
import type { AchievementDefinition } from "@/lib/achievements/definitions";

type CelebrateFn = (achievements: AchievementDefinition[]) => void;

const CelebrateContext = createContext<CelebrateFn>(() => {});

export function useCelebrate() {
  return useContext(CelebrateContext);
}

export function AchievementCelebrationProvider({ children }: { children: React.ReactNode }) {
  const [queue, setQueue] = useState<AchievementDefinition[]>([]);

  const celebrate = useCallback<CelebrateFn>((achievements) => {
    if (achievements.length === 0) return;
    setQueue((prev) => [...prev, ...achievements]);

    import("canvas-confetti").then(({ default: confetti }) => {
      confetti({
        particleCount: 160,
        spread: 100,
        origin: { y: 0.6 },
        colors: ["#e39569", "#dd85a3", "#5fa6c4", "#5f9d6c", "#dcab4c"],
        shapes: [confetti.shapeFromText({ text: "🍃" }), confetti.shapeFromText({ text: "🐾" }), "circle"],
        scalar: 1.1,
      });
    });

    for (const achievement of achievements) {
      const delay = 4200;
      setTimeout(() => {
        setQueue((prev) => prev.filter((a) => a.id !== achievement.id));
      }, delay);
    }
  }, []);

  return (
    <CelebrateContext.Provider value={celebrate}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex flex-col items-center gap-2 px-4">
        {queue.map((achievement) => (
          <div
            key={achievement.id}
            className="clay-card animate-bounce-in pointer-events-auto flex items-center gap-3 bg-fun px-4 py-3 text-fun-foreground"
          >
            <span className="animate-wiggle text-3xl">{achievement.icon}</span>
            <div>
              <p className="font-display text-base font-bold">{achievement.name}</p>
              <p className="text-xs font-semibold opacity-90">{achievement.description}</p>
            </div>
          </div>
        ))}
      </div>
    </CelebrateContext.Provider>
  );
}
