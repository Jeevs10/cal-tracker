"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ACTIVITY_LEVELS, GOAL_TYPES, type ActivityLevel, type GoalType, type Sex } from "@/lib/goalCalculator";

type SurveyValues = {
  weightKg: string;
  heightCm: string;
  age: string;
  sex: Sex | "";
  activityLevel: ActivityLevel | "";
  goalType: GoalType | "";
};

const EMPTY: SurveyValues = { weightKg: "", heightCm: "", age: "", sex: "", activityLevel: "", goalType: "" };

export function GoalsSurvey({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const [values, setValues] = useState<SurveyValues>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const complete = values.weightKg && values.heightCm && values.age && values.sex && values.activityLevel && values.goalType;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!complete) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/goals/survey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weightKg: Number(values.weightKg),
          heightCm: Number(values.heightCm),
          age: Number(values.age),
          sex: values.sex,
          activityLevel: values.activityLevel,
          goalType: values.goalType,
        }),
      });
      if (res.ok) {
        router.refresh();
        onDone();
      } else {
        setError("Something went wrong — please check your entries.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="clay-card flex flex-col gap-5 p-5">
      <div>
        <p className="font-display text-lg font-bold text-foreground">Let&apos;s set up your goals 🌱</p>
        <p className="mt-1 text-sm font-semibold text-muted-foreground">
          Tell us a bit about yourself so we can suggest calorie, macro, water, and exercise targets.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-bold text-foreground">Current weight (kg)</span>
          <input
            type="number"
            inputMode="decimal"
            value={values.weightKg}
            onChange={(e) => setValues((v) => ({ ...v, weightKg: e.target.value }))}
            placeholder="e.g. 70"
            className="clay-input px-4 py-3 text-base"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-bold text-foreground">Height (cm)</span>
          <input
            type="number"
            inputMode="decimal"
            value={values.heightCm}
            onChange={(e) => setValues((v) => ({ ...v, heightCm: e.target.value }))}
            placeholder="e.g. 170"
            className="clay-input px-4 py-3 text-base"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-bold text-foreground">Age</span>
          <input
            type="number"
            inputMode="numeric"
            value={values.age}
            onChange={(e) => setValues((v) => ({ ...v, age: e.target.value }))}
            placeholder="e.g. 30"
            className="clay-input px-4 py-3 text-base"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-bold text-foreground">Sex</span>
          <select
            value={values.sex}
            onChange={(e) => setValues((v) => ({ ...v, sex: e.target.value as Sex }))}
            className="clay-input px-4 py-3 text-base"
          >
            <option value="" disabled>
              Select
            </option>
            <option value="female">Female</option>
            <option value="male">Male</option>
          </select>
        </label>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-bold text-foreground">Activity level</span>
        <div className="flex flex-col gap-2">
          {ACTIVITY_LEVELS.map((opt) => (
            <button
              type="button"
              key={opt.value}
              onClick={() => setValues((v) => ({ ...v, activityLevel: opt.value }))}
              className={`clay-btn flex flex-col items-start gap-0.5 rounded-2xl border-2 px-4 py-2 text-left ${
                values.activityLevel === opt.value
                  ? "border-primary bg-primary/10"
                  : "border-border bg-card"
              }`}
            >
              <span className="text-sm font-bold text-foreground">{opt.label}</span>
              <span className="text-xs font-semibold text-muted-foreground">{opt.hint}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-bold text-foreground">Goal</span>
        <div className="flex flex-col gap-2">
          {GOAL_TYPES.map((opt) => (
            <button
              type="button"
              key={opt.value}
              onClick={() => setValues((v) => ({ ...v, goalType: opt.value }))}
              className={`clay-btn flex flex-col items-start gap-0.5 rounded-2xl border-2 px-4 py-2 text-left ${
                values.goalType === opt.value ? "border-primary bg-primary/10" : "border-border bg-card"
              }`}
            >
              <span className="text-sm font-bold text-foreground">{opt.label}</span>
              <span className="text-xs font-semibold text-muted-foreground">{opt.hint}</span>
            </button>
          ))}
        </div>
      </div>

      {error && <p className="text-sm font-semibold text-destructive">{error}</p>}

      <button
        type="submit"
        disabled={!complete || busy}
        className="clay-btn bg-primary px-4 py-3 text-base font-bold text-primary-foreground disabled:opacity-50"
      >
        {busy ? "Calculating…" : "Get my goals 🎯"}
      </button>
    </form>
  );
}
