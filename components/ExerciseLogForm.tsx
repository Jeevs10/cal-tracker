"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { todayISO } from "@/lib/date";
import { useCelebrate } from "@/components/AchievementCelebration";

const INTENSITIES = ["low", "moderate", "high"] as const;

export function ExerciseLogForm() {
  const router = useRouter();
  const celebrate = useCelebrate();
  const [activityType, setActivityType] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [caloriesBurned, setCaloriesBurned] = useState("");
  const [intensity, setIntensity] = useState<(typeof INTENSITIES)[number]>("moderate");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activityType || !durationMinutes) return;

    setBusy(true);
    try {
      const res = await fetch("/api/exercise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activityType,
          durationMinutes: Number(durationMinutes),
          caloriesBurned: caloriesBurned ? Number(caloriesBurned) : undefined,
          intensity,
          note: note || undefined,
          logDate: todayISO(),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        celebrate(data.newAchievements || []);
        setActivityType("");
        setDurationMinutes("");
        setCaloriesBurned("");
        setNote("");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="clay-card flex flex-col gap-3 p-4">
      <input
        type="text"
        value={activityType}
        onChange={(e) => setActivityType(e.target.value)}
        placeholder="Activity (e.g. running)"
        className="clay-input px-4 py-3 text-base"
      />
      <div className="grid grid-cols-2 gap-3">
        <input
          type="number"
          value={durationMinutes}
          onChange={(e) => setDurationMinutes(e.target.value)}
          placeholder="Minutes"
          className="clay-input px-4 py-3 text-base"
        />
        <input
          type="number"
          value={caloriesBurned}
          onChange={(e) => setCaloriesBurned(e.target.value)}
          placeholder="Calories (optional)"
          className="clay-input px-4 py-3 text-base"
        />
      </div>
      <div className="flex gap-2">
        {INTENSITIES.map((level) => (
          <button
            key={level}
            type="button"
            onClick={() => setIntensity(level)}
            className={`clay-btn flex-1 py-2 text-sm font-bold capitalize ${
              intensity === level ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"
            }`}
          >
            {level}
          </button>
        ))}
      </div>
      <input
        type="text"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Note (optional)"
        className="clay-input px-4 py-2 text-sm"
      />
      <button
        type="submit"
        disabled={busy}
        className="clay-btn bg-accent px-4 py-3 text-base font-bold text-accent-foreground disabled:opacity-50"
      >
        {busy ? "Saving…" : "Log exercise 💪"}
      </button>
    </form>
  );
}
