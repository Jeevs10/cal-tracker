"use client";

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-6" onClick={onCancel}>
      <div
        className="clay-card animate-pop-in w-full max-w-xs bg-card p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="font-display text-lg font-bold text-foreground">{title}</p>
        <p className="mt-1 text-sm font-semibold text-muted-foreground">{message}</p>
        <div className="mt-4 flex gap-2">
          <button
            onClick={onCancel}
            disabled={busy}
            className="clay-btn flex-1 bg-muted py-2 text-sm font-bold text-foreground disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            disabled={busy}
            className="clay-btn flex-1 bg-destructive py-2 text-sm font-bold text-destructive-foreground disabled:opacity-50"
          >
            {busy ? "…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
