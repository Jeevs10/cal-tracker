"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CompanionSpecies } from "@/lib/companions";

const MAX_NAME_LENGTH = 20;

export function RenameCompanion({ species, name }: { species: CompanionSpecies; name: string }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(name);
  const [busy, setBusy] = useState(false);

  function cancel() {
    setEditing(false);
    setValue(name);
  }

  async function save() {
    const trimmed = value.trim();
    if (!trimmed || trimmed === name) {
      cancel();
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/companion/name", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ species, name: trimmed }),
      });
      if (res.ok) {
        setEditing(false);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  if (editing) {
    return (
      <div className="flex items-center gap-2">
        <input
          autoFocus
          value={value}
          maxLength={MAX_NAME_LENGTH}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
            if (e.key === "Escape") cancel();
          }}
          onBlur={save}
          className="clay-input w-36 px-2 py-1 font-display text-xl font-bold text-foreground"
        />
        {busy && <span className="text-xs font-semibold text-muted-foreground">Saving…</span>}
      </div>
    );
  }

  return (
    <button onClick={() => setEditing(true)} className="flex items-center gap-1.5 text-left" aria-label={`Rename ${name}`}>
      <h1 className="font-display text-2xl font-bold text-foreground">{name}</h1>
      <span className="text-sm opacity-60">✏️</span>
    </button>
  );
}
