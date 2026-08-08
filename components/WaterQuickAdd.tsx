"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { todayISO } from "@/lib/date";
import { useCelebrate } from "@/components/AchievementCelebration";

export function WaterQuickAdd({ quickAmounts }: { quickAmounts: [number, number] }) {
  const router = useRouter();
  const celebrate = useCelebrate();
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<[string, string]>([String(quickAmounts[0]), String(quickAmounts[1])]);
  const [savingAmounts, setSavingAmounts] = useState(false);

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

  async function saveAmounts() {
    const parsed: [number, number] = [Number(draft[0]), Number(draft[1])];
    if (parsed.some((a) => !Number.isFinite(a) || a <= 0)) return;
    setSavingAmounts(true);
    try {
      const res = await fetch("/api/water/quick-amounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amounts: parsed }),
      });
      if (res.ok) {
        setEditing(false);
        router.refresh();
      }
    } finally {
      setSavingAmounts(false);
    }
  }

  return (
    <div className="clay-card flex flex-col gap-3 p-4">
      {editing ? (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-bold text-muted-foreground">Set your two quick-add amounts (ml)</p>
          <div className="flex gap-2">
            {([0, 1] as const).map((i) => (
              <input
                key={i}
                type="number"
                value={draft[i]}
                onChange={(e) =>
                  setDraft((d) => (i === 0 ? [e.target.value, d[1]] : [d[0], e.target.value]))
                }
                className="clay-input w-full px-3 py-2 text-sm"
              />
            ))}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                setEditing(false);
                setDraft([String(quickAmounts[0]), String(quickAmounts[1])]);
              }}
              className="clay-btn flex-1 bg-muted py-2 text-sm font-bold text-foreground"
            >
              Cancel
            </button>
            <button
              onClick={saveAmounts}
              disabled={savingAmounts}
              className="clay-btn flex-1 bg-water py-2 text-sm font-bold text-water-foreground disabled:opacity-50"
            >
              {savingAmounts ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex gap-3">
            {quickAmounts.map((amount) => (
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
          <button
            onClick={() => setEditing(true)}
            className="self-end text-xs font-bold text-muted-foreground underline"
          >
            Edit amounts ✏️
          </button>
        </>
      )}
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
