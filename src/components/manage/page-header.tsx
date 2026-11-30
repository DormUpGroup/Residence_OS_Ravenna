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
  return (
    <div
      className={cn(
        "sticky top-0 z-10 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 md:px-6",
        className,
      )}
    >
      {crumbs && crumbs.length > 0 ? (
        <nav className="mb-1 flex flex-wrap items-center gap-1 text-[11px] text-[var(--muted)]">
          {crumbs.map((crumb, index) => (
            <span key={`${crumb.label}-${index}`} className="inline-flex items-center gap-1">
              {index > 0 ? <ChevronRight className="h-3 w-3" /> : null}
              {crumb.href ? (
                <Link href={crumb.href} className="hover:text-[var(--foreground)]">
                  {crumb.label}
                </Link>
              ) : (
                <span className="text-[var(--foreground)]">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h1 className="text-base font-semibold text-[var(--foreground)]">{title}</h1>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {description ? <p className="text-xs text-[var(--muted)]">{description}</p> : null}
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      </div>
    </div>
  );
}
