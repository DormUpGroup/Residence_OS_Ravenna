"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * Card that starts collapsed to its title on phones (below `md`) and is always
 * open from `md` up, where the toggle is inert and the chevron hidden.
 */
export function CollapsibleCard({
  title,
  count,
  action,
  className,
  contentClassName,
  children,
}: {
  title: string;
  /** Item count shown next to the title on phones, so a closed card still says how much is inside. */
  count?: number;
  /** Extra header control (e.g. a link), kept outside the toggle button. */
  action?: React.ReactNode;
  className?: string;
  contentClassName?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const contentId = useId();

  return (
    <Card className={className}>
      <div className="flex items-center justify-between gap-2 px-4 pt-2 md:pt-4 md:pb-2">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={contentId}
          onClick={() => setOpen((v) => !v)}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left md:pointer-events-none md:min-h-0"
        >
          <CardTitle className="truncate">{title}</CardTitle>
          {count !== undefined ? (
            <span className="rounded-md bg-[var(--surface-muted)] px-1.5 text-[11px] font-medium tabular-nums text-[var(--muted)] md:hidden">
              {count}
            </span>
          ) : null}
          <ChevronDown
            aria-hidden
            className={cn(
              "ml-auto h-4 w-4 shrink-0 text-[var(--muted)] transition-transform md:hidden",
              open && "rotate-180",
            )}
          />
        </button>
        {action}
      </div>
      <CardContent
        id={contentId}
        className={cn(open ? "block" : "hidden", "md:block", contentClassName)}
      >
        {children}
      </CardContent>
    </Card>
  );
}
