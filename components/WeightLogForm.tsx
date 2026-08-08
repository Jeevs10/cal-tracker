"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { lbsToKg } from "@/lib/units";
import { todayISO } from "@/lib/date";
import { useCelebrate } from "@/components/AchievementCelebration";

export function WeightLogForm({ defaultLbs }: { defaultLbs?: number }) {
  const router = useRouter();
  const celebrate = useCelebrate();
  const [lbs, setLbs] = useState(defaultLbs ? String(defaultLbs) : "");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(lbs);
    if (!value || value <= 0) return;

    setBusy(true);
    try {
      const res = await fetch("/api/weight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weightKg: lbsToKg(value), note: note || undefined, logDate: todayISO() }),
      });
      if (res.ok) {
        const data = await res.json();
        celebrate(data.newAchievements || []);
        setNote("");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="clay-card flex flex-col gap-3 p-4">
      <div className="flex items-end gap-3">
        <div className="flex-1">
          <label className="text-sm font-bold text-foreground">Weight today (lbs)</label>
          <input
            type="number"
            step="0.1"
            value={lbs}
            onChange={(e) => setLbs(e.target.value)}
            className="clay-input mt-1 w-full px-4 py-3 text-base"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="clay-btn bg-primary px-5 py-3 text-base font-bold text-primary-foreground disabled:opacity-50"
        >
          {busy ? "Saving…" : "Log ⚖️"}
        </button>
      </div>
      <input
        type="text"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Note (optional)"
        className="clay-input px-4 py-2 text-sm"
      />
    </form>
  );
}
