"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  widthClass = "w-[min(92vw,72rem)]",
  placement = "center",
  hideHeader = false,
  bodyClassName,
  stableHeight = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  widthClass?: string;
  /** center = modal (default); right = side sheet */
  placement?: "right" | "center";
  /** When true, title/close chrome is omitted — children own the header. */
  hideHeader?: boolean;
  bodyClassName?: string;
  /** Center placement only: fixed height, so switching tabs never resizes or re-centers the modal. */
  stableHeight?: boolean;
}) {
  if (!open) return null;

  if (placement === "center") {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
        <button
          type="button"
          aria-label="Close drawer"
          className="absolute inset-0 bg-stone-900/25"
          onClick={onClose}
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className={cn(
            "relative z-10 flex min-w-0 flex-col overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-lg",
            stableHeight ? "h-[min(90vh,46rem)]" : "max-h-[90vh]",
            widthClass,
          )}
        >
          {hideHeader ? null : (
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
              <div className="min-w-0">
                <h2 className="truncate text-sm font-semibold text-[var(--foreground)]">
                  {title}
                </h2>
                {description ? (
                  <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                    {description}
                  </p>
                ) : null}
              </div>
              <Button size="icon" variant="ghost" className="shrink-0" onClick={onClose}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}
          <div
            className={cn(
              "min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-4",
              bodyClassName,
            )}
          >
            {children}
          </div>
        </aside>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close drawer"
        className="absolute inset-0 bg-stone-900/20"
        onClick={onClose}
      />
      <aside
        className={cn(
          "relative z-10 flex h-full max-h-dvh flex-col border-l border-[var(--border)] bg-[var(--surface)] shadow-sm",
          widthClass,
        )}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[var(--foreground)]">
              {title}
            </h2>
            {description ? (
              <p className="mt-0.5 text-xs text-[var(--muted)]">{description}</p>
            ) : null}
          </div>
          <Button size="icon" variant="ghost" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
      </aside>
    </div>
  );
}
