"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { todayISO } from "@/lib/date";
import { useCelebrate } from "@/components/AchievementCelebration";
import { pollForEstimate } from "@/lib/pollEstimate";
import type { ExerciseEstimate } from "@/lib/anthropic/exerciseEstimateSchema";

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
  const [estimating, setEstimating] = useState(false);
  const [estimatingNote, setEstimatingNote] = useState<string | null>(null);
  const [estimateInfo, setEstimateInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleEstimate() {
    if (!activityType || !durationMinutes) return;
    setEstimating(true);
    setError(null);
    setEstimateInfo(null);

    try {
      const res = await fetch("/api/exercise/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activityType, durationMinutes: Number(durationMinutes), intensity }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to estimate.");
        setEstimating(false);
        return;
      }

      if (data.requestId) {
        setEstimatingNote("Waiting for the local Claude listener to pick this up…");
        try {
          const estimate = await pollForEstimate<ExerciseEstimate>(
            `/api/exercise/estimate/${data.requestId}`,
            setEstimatingNote
          );
          applyEstimate(estimate);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Failed to estimate.");
        } finally {
          setEstimating(false);
          setEstimatingNote(null);
        }
        return;
      }

      applyEstimate(data.estimate);
      setEstimating(false);
    } catch {
      setError("Failed to estimate. Check your connection and try again.");
      setEstimating(false);
    }
  }

  function applyEstimate(estimate: ExerciseEstimate) {
    setCaloriesBurned(String(Math.round(estimate.calories_burned)));
    setEstimateInfo(`~${Math.round(estimate.met_value * 10) / 10} MET · ${estimate.notes}`);
  }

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
        setEstimateInfo(null);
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
        placeholder="Activity (e.g. running, 5k pace)"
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

      <button
        type="button"
        onClick={handleEstimate}
        disabled={!activityType || !durationMinutes || estimating}
        className="clay-btn bg-muted py-2 text-sm font-bold text-foreground disabled:opacity-50"
      >
        {estimating ? estimatingNote || "Estimating…" : "Estimate calories burned ✨"}
      </button>
      {estimateInfo && <p className="text-xs font-semibold text-muted-foreground">{estimateInfo}</p>}
      {error && <p className="text-sm font-semibold text-destructive">{error}</p>}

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
