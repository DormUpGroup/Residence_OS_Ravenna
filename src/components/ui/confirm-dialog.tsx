"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/** Small centered confirmation, stacked above any open drawer. Escape and the backdrop cancel. */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  /** Empty hides the confirm button (a step that only offers choices). */
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label={cancelLabel}
        className="absolute inset-0 bg-stone-900/35"
        onClick={onCancel}
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        className="relative z-10 w-[min(92vw,28rem)] rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 shadow-lg"
      >
        <h2 className="text-sm font-semibold text-[var(--foreground)]">{title}</h2>
        <div className="mt-2 space-y-2 text-sm text-[var(--muted)]">{children}</div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onCancel}>
            {cancelLabel}
          </Button>
          {confirmLabel ? (
            <Button size="sm" onClick={onConfirm} autoFocus>
              {confirmLabel}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
