"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  crumbs,
  actions,
  className,
}: {
  title: string;
  description?: string;
  crumbs?: Array<{ label: string; href?: string }>;
  actions?: React.ReactNode;
  className?: string;
}) {
  // The page title is the last step of the trail, so a final crumb that repeats it is dropped.
  const trail = (crumbs ?? []).filter(
    (crumb, i, all) => !(i === all.length - 1 && crumb.label.toLowerCase() === title.toLowerCase()),
  );
  return (
    <div
      className={cn(
        "sticky top-0 z-10 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 md:px-6",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
          {trail.length > 0 ? (
            <nav className="flex flex-wrap items-center gap-1 text-xs text-[var(--muted)]">
              {trail.map((crumb, index) => (
                <span key={`${crumb.label}-${index}`} className="inline-flex items-center gap-1">
                  {index > 0 ? <ChevronRight className="h-3 w-3" /> : null}
                  {crumb.href ? (
                    <Link href={crumb.href} className="hover:text-[var(--foreground)]">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span>{crumb.label}</span>
                  )}
                </span>
              ))}
              <ChevronRight className="h-3 w-3" />
            </nav>
          ) : null}
          <h1 className="text-base font-semibold text-[var(--foreground)]">{title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {description ? <p className="text-xs text-[var(--muted)]">{description}</p> : null}
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      </div>
    </div>
  );
}
