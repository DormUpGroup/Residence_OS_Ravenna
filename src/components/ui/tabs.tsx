"use client";

import { cn } from "@/lib/utils";

export function Tabs({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: Array<{ id: string; label: string }>;
  value: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-nowrap gap-0.5 overflow-x-auto overflow-y-hidden border-b border-[var(--border)]",
        className,
      )}
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={cn(
            // Same weight and box for every tab; the active underline is an inset shadow so
            // selecting a tab never changes its size, shifts the text or adds a vertical scroll.
            "relative shrink-0 whitespace-nowrap px-3 py-2 text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--foreground)]",
            value === tab.id &&
              "text-[var(--foreground)] shadow-[inset_0_-2px_0_var(--accent)]",
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
