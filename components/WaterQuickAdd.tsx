"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { todayISO } from "@/lib/date";
import { useCelebrate } from "@/components/AchievementCelebration";

const QUICK_AMOUNTS = [250, 500];

export function WaterQuickAdd() {
  const router = useRouter();
  const celebrate = useCelebrate();
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);

  async function add(amountMl: number) {
    if (amountMl <= 0) return;
    setBusy(true);
    try {
      const res = await fetch("/api/water", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountMl, logDate: todayISO() }),
      });
      if (res.ok) {
        const data = await res.json();
        celebrate(data.newAchievements || []);
        setCustom("");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="clay-card flex flex-col gap-3 p-4">
      <div className="flex gap-3">
        {QUICK_AMOUNTS.map((amount) => (
          <button
            key={amount}
            onClick={() => add(amount)}
            disabled={busy}
            className="clay-btn flex-1 bg-water py-4 text-base font-bold text-water-foreground disabled:opacity-50"
          >
            💧 +{amount} ml
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          type="number"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          placeholder="Custom amount (ml)"
          className="clay-input flex-1 px-4 py-2 text-sm"
        />
        <button
          onClick={() => add(Number(custom))}
          disabled={busy || !custom}
          className="clay-btn bg-muted px-4 py-2 text-sm font-bold text-foreground disabled:opacity-50"
        >
          Add
        </button>
      </div>
    </div>
  );
}
