"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { flOzToMl } from "@/lib/units";

type GoalsValues = {
  calorieTarget: string;
  proteinTargetG: string;
  carbsTargetG: string;
  fatTargetG: string;
  waterTargetFlOz: string;
  exerciseMinutesTarget: string;
};

export function GoalsForm({ initial }: { initial: GoalsValues }) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  function field(key: keyof GoalsValues, label: string, placeholder?: string) {
    return (
      <div className="flex flex-col gap-1">
        <label className="text-sm font-bold text-foreground">{label}</label>
        <input
          type="number"
          value={values[key]}
          onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
          placeholder={placeholder}
          className="clay-input px-4 py-3 text-base"
        />
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setSaved(false);
    try {
      const res = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          calorieTarget: values.calorieTarget ? Number(values.calorieTarget) : undefined,
          proteinTargetG: values.proteinTargetG ? Number(values.proteinTargetG) : undefined,
          carbsTargetG: values.carbsTargetG ? Number(values.carbsTargetG) : undefined,
          fatTargetG: values.fatTargetG ? Number(values.fatTargetG) : undefined,
          waterTargetMl: values.waterTargetFlOz ? Math.round(flOzToMl(Number(values.waterTargetFlOz))) : undefined,
          exerciseMinutesTarget: values.exerciseMinutesTarget ? Number(values.exerciseMinutesTarget) : undefined,
        }),
      });
      if (res.ok) {
        setSaved(true);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="clay-card flex flex-col gap-4 p-5">
      {field("calorieTarget", "Daily calorie target", "e.g. 2000")}
      <div className="grid grid-cols-3 gap-3">
        {field("proteinTargetG", "Protein (g)")}
        {field("carbsTargetG", "Carbs (g)")}
        {field("fatTargetG", "Fat (g)")}
      </div>
      {field("waterTargetFlOz", "Daily water target (fl oz)", "e.g. 68")}
      {field("exerciseMinutesTarget", "Daily exercise target (min)", "e.g. 30")}

      <button
        type="submit"
        disabled={busy}
        className="clay-btn bg-primary px-4 py-3 text-base font-bold text-primary-foreground disabled:opacity-50"
      >
        {busy ? "Saving…" : saved ? "Saved ✓" : "Save goals 🎯"}
      </button>
    </form>
  );
}
