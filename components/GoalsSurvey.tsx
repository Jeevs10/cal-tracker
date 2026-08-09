"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ACTIVITY_LEVELS, GOAL_TYPES, type ActivityLevel, type GoalType, type Sex } from "@/lib/goalCalculator";
import { lbsToKg, ftInToCm } from "@/lib/units";

type SurveyValues = {
  weightLbs: string;
  heightFt: string;
  heightIn: string;
  age: string;
  sex: Sex | "";
  activityLevel: ActivityLevel | "";
  goalType: GoalType | "";
};

const EMPTY: SurveyValues = {
  weightLbs: "",
  heightFt: "",
  heightIn: "",
  age: "",
  sex: "",
  activityLevel: "",
  goalType: "",
};

export function GoalsSurvey({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const [values, setValues] = useState<SurveyValues>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const complete =
    values.weightLbs &&
    values.heightFt &&
    values.heightIn !== "" &&
    values.age &&
    values.sex &&
    values.activityLevel &&
    values.goalType;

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
          weightKg: lbsToKg(Number(values.weightLbs)),
          heightCm: ftInToCm(Number(values.heightFt), Number(values.heightIn)),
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
          <span className="text-sm font-bold text-foreground">Current weight (lbs)</span>
          <input
            type="number"
            inputMode="decimal"
            value={values.weightLbs}
            onChange={(e) => setValues((v) => ({ ...v, weightLbs: e.target.value }))}
            placeholder="e.g. 155"
            className="clay-input px-4 py-3 text-base"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-bold text-foreground">Height</span>
          <div className="flex gap-2">
            <input
              type="number"
              inputMode="numeric"
              value={values.heightFt}
              onChange={(e) => setValues((v) => ({ ...v, heightFt: e.target.value }))}
              placeholder="ft"
              className="clay-input w-full px-4 py-3 text-base"
            />
            <input
              type="number"
              inputMode="numeric"
              value={values.heightIn}
              onChange={(e) => setValues((v) => ({ ...v, heightIn: e.target.value }))}
              placeholder="in"
              className="clay-input w-full px-4 py-3 text-base"
            />
          </div>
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
