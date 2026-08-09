import { requireUserId } from "@/lib/auth";
import { getActiveGoal } from "@/lib/goals";
import { getOrCreateProfile } from "@/lib/profile";
import { todayISO } from "@/lib/date";
import { mlToFlOz } from "@/lib/units";
import { GoalsSection } from "@/components/GoalsSection";

export default async function GoalsPage() {
  const userId = await requireUserId();
  const [goal, profile] = await Promise.all([getActiveGoal(userId, todayISO()), getOrCreateProfile(userId)]);

  return (
    <div className="px-4 pt-6">
      <h1 className="mb-4 font-display text-3xl font-bold text-foreground">🎯 Goals</h1>
      <p className="mb-4 text-sm font-semibold text-muted-foreground">
        Changes apply from today onward — past days keep the goals that were active then.
      </p>
      <GoalsSection
        surveyCompleted={!!profile?.surveyCompletedAt}
        initialGoals={{
          calorieTarget: goal?.calorieTarget ? String(Math.round(Number(goal.calorieTarget))) : "",
          proteinTargetG: goal?.proteinTargetG ? String(Math.round(Number(goal.proteinTargetG))) : "",
          carbsTargetG: goal?.carbsTargetG ? String(Math.round(Number(goal.carbsTargetG))) : "",
          fatTargetG: goal?.fatTargetG ? String(Math.round(Number(goal.fatTargetG))) : "",
          waterTargetFlOz: goal?.waterTargetMl ? String(Math.round(mlToFlOz(goal.waterTargetMl))) : "",
          exerciseMinutesTarget: goal?.exerciseMinutesTarget ? String(goal.exerciseMinutesTarget) : "",
        }}
      />
    </div>
  );
}
