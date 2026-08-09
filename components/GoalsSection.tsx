"use client";

import { useState } from "react";
import { GoalsSurvey } from "@/components/GoalsSurvey";
import { GoalsForm } from "@/components/GoalsForm";

type GoalsValues = {
  calorieTarget: string;
  proteinTargetG: string;
  carbsTargetG: string;
  fatTargetG: string;
  waterTargetFlOz: string;
  exerciseMinutesTarget: string;
};

export function GoalsSection({
  surveyCompleted,
  initialGoals,
}: {
  surveyCompleted: boolean;
  initialGoals: GoalsValues;
}) {
  const [showSurvey, setShowSurvey] = useState(!surveyCompleted);

  if (showSurvey) {
    return <GoalsSurvey onDone={() => setShowSurvey(false)} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <GoalsForm key={JSON.stringify(initialGoals)} initial={initialGoals} />
      <button
        onClick={() => setShowSurvey(true)}
        className="text-sm font-bold text-muted-foreground underline"
      >
        Retake the goals survey
      </button>
    </div>
  );
}
