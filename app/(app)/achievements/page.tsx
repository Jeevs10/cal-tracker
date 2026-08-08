import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { userAchievements, streaks } from "@/lib/db/schema";
import { requireUserId } from "@/lib/auth";
import { ACHIEVEMENT_DEFINITIONS } from "@/lib/achievements/definitions";

const STREAK_LABELS: Record<string, string> = {
  food_logged: "Feeding",
  water_goal: "Hydration",
  exercise_goal: "Playtime",
  calorie_goal: "Balanced diet",
  weight_logged: "Weigh-ins",
};

const CATEGORY_LABELS: Record<string, string> = {
  food: "Food",
  water: "Water",
  exercise: "Exercise",
  weight: "Weight",
  streak: "Streaks",
  milestone: "Milestones",
};

export default async function AchievementsPage() {
  const userId = await requireUserId();

  const [unlocked, streakRows] = await Promise.all([
    db.select().from(userAchievements).where(eq(userAchievements.userId, userId)),
    db.select().from(streaks).where(eq(streaks.userId, userId)),
  ]);

  const unlockedMap = new Map(unlocked.map((u) => [u.achievementId, u]));
  const streakByMetric = new Map(streakRows.map((s) => [s.metric, s]));

  const categories = [...new Set(ACHIEVEMENT_DEFINITIONS.map((d) => d.category))];

  return (
    <div className="px-4 pt-6">
      <h1 className="mb-4 font-display text-3xl font-bold text-foreground">🏅 Badges</h1>

      {streakRows.some((s) => s.currentCount > 0) && (
        <div className="mb-6 flex flex-wrap gap-2">
          {streakRows
            .filter((s) => s.currentCount > 0)
            .map((s, i) => (
              <span
                key={s.metric}
                className="clay-btn animate-pop-in flex items-center gap-1 bg-fun px-3 py-1.5 text-sm font-bold text-fun-foreground"
                style={{ animationDelay: `${i * 80}ms` }}
              >
                <span className="animate-flicker inline-block">🔥</span> {STREAK_LABELS[s.metric] || s.metric}: {s.currentCount}d
              </span>
            ))}
        </div>
      )}

      {categories.map((category) => (
        <section key={category} className="mb-6">
          <h2 className="mb-2 font-display text-lg font-bold text-foreground">{CATEGORY_LABELS[category] || category}</h2>
          <div className="grid grid-cols-2 gap-3">
            {ACHIEVEMENT_DEFINITIONS.filter((d) => d.category === category).map((def, i) => {
              const isUnlocked = unlockedMap.has(def.id);
              const progress =
                def.criteria.type === "streak" ? streakByMetric.get(def.criteria.metric)?.currentCount ?? 0 : null;

              return (
                <div
                  key={def.id}
                  className={`clay-card animate-pop-in p-4 ${isUnlocked ? "bg-fun text-fun-foreground" : ""}`}
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <p className={`text-3xl ${isUnlocked ? "animate-wiggle" : "opacity-40 grayscale"}`}>{def.icon}</p>
                  <p className={`mt-1 font-display text-sm font-bold ${isUnlocked ? "" : "text-foreground"}`}>
                    {def.name}
                  </p>
                  <p className={`mt-0.5 text-xs font-semibold ${isUnlocked ? "opacity-90" : "text-muted-foreground"}`}>
                    {def.description}
                  </p>
                  {!isUnlocked && def.criteria.type === "streak" && (
                    <p className="mt-1 text-xs font-bold text-muted-foreground">
                      {progress}/{def.criteria.days} days
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
