"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/ConfirmDialog";

export type FoodEntry = {
  id: string;
  name: string | null;
  servingSize: string | null;
  calories: string;
  proteinG: string | null;
  carbsG: string | null;
  fatG: string | null;
  photoUrl: string | null;
};

const MACRO_FIELDS = [
  { key: "calories", label: "Calories" },
  { key: "proteinG", label: "Protein (g)" },
  { key: "carbsG", label: "Carbs (g)" },
  { key: "fatG", label: "Fat (g)" },
] as const;

export function FoodEntryCard({ entry }: { entry: FoodEntry }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: entry.name || "",
    servingSize: entry.servingSize || "",
    calories: entry.calories,
    proteinG: entry.proteinG || "0",
    carbsG: entry.carbsG || "0",
    fatG: entry.fatG || "0",
  });

  async function handleSave() {
    setBusy(true);
    try {
      const res = await fetch(`/api/food/log/${entry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          servingSize: form.servingSize,
          calories: Number(form.calories),
          proteinG: Number(form.proteinG),
          carbsG: Number(form.carbsG),
          fatG: Number(form.fatG),
        }),
      });
      if (res.ok) {
        setEditing(false);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    setBusy(true);
    try {
      const res = await fetch(`/api/food/log/${entry.id}`, { method: "DELETE" });
      if (res.ok) router.refresh();
    } finally {
      setBusy(false);
      setConfirmingDelete(false);
    }
  }

  if (editing) {
    return (
      <div className="clay-card p-4">
        <div className="flex flex-col gap-2">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-bold text-muted-foreground">Name</span>
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="clay-input px-3 py-2 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-bold text-muted-foreground">Serving size</span>
            <input
              value={form.servingSize}
              onChange={(e) => setForm((f) => ({ ...f, servingSize: e.target.value }))}
              className="clay-input px-3 py-2 text-sm"
            />
          </label>
          <div className="grid grid-cols-4 gap-2">
            {MACRO_FIELDS.map(({ key, label }) => (
              <label key={key} className="flex flex-col gap-1">
                <span className="text-xs font-bold text-muted-foreground">{label}</span>
                <input
                  type="number"
                  value={form[key]}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                  className="clay-input px-2 py-2 text-sm"
                />
              </label>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setEditing(false)}
              className="clay-btn flex-1 bg-muted py-2 text-sm font-bold text-foreground"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={busy}
              className="clay-btn flex-1 bg-primary py-2 text-sm font-bold text-primary-foreground disabled:opacity-50"
            >
              {busy ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="clay-card flex items-center gap-3 p-4">
        {entry.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={entry.photoUrl}
            alt={entry.name || "Food"}
            className="h-14 w-14 rounded-2xl border-2 border-border object-cover"
          />
        ) : (
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-border bg-muted text-2xl">
            🍽️
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold text-foreground">{entry.name || "Food entry"}</p>
          <p className="text-sm font-semibold text-muted-foreground">{entry.servingSize}</p>
        </div>
        <p className="font-display text-lg font-bold text-primary">{Math.round(Number(entry.calories))}</p>
        <div className="flex flex-col gap-1">
          <button onClick={() => setEditing(true)} className="text-xs font-bold text-muted-foreground underline">
            Edit
          </button>
          <button onClick={() => setConfirmingDelete(true)} className="text-xs font-bold text-destructive underline">
            Delete
          </button>
        </div>
      </div>
      <ConfirmDialog
        open={confirmingDelete}
        title="Delete this entry?"
        message={`${entry.name || "This food entry"} will be removed from your log.`}
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setConfirmingDelete(false)}
      />
    </>
  );
}
