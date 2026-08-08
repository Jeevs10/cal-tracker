import type { LevelInfo } from "@/lib/gamification";

export function LevelBar({ level }: { level: LevelInfo }) {
  return (
    <div className="flex-1">
      <div className="mb-1 flex items-baseline justify-between">
        <span className="font-display text-sm font-semibold text-foreground">
          Lv {level.level} · {level.title}
        </span>
        <span className="text-xs font-semibold text-muted-foreground">
          {level.xpIntoLevel}/{level.xpForNextLevel} XP
        </span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-honey transition-all duration-700 ease-out"
          style={{ width: `${level.progressPct}%` }}
        />
      </div>
    </div>
  );
}
