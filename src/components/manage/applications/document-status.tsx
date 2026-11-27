"use client";

import { useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, CircleAlert, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  summarizeDocChecklist,
  type ApplicationDocItem,
  type DocChecklistStatus,
} from "@/lib/applicant";
import { documentTypeCode, documentTypeLabel } from "@/lib/document-types";
import type { Locale } from "@/lib/types";
import { cn } from "@/lib/utils";

function t(locale: Locale, itText: string, enText: string) {
  return locale === "it" ? itText : enText;
}

export function docChecklistStatusText(locale: Locale, status: DocChecklistStatus) {
  if (status === "uploaded") return t(locale, "Caricato", "Uploaded");
  if (status === "under_review") return t(locale, "In revisione", "Under review");
  return t(locale, "Mancante", "Missing");
}

const STATUS_STYLE: Record<DocChecklistStatus, { icon: typeof Check; tone: string }> = {
  uploaded: { icon: Check, tone: "text-[var(--accent)]" },
  under_review: { icon: Clock, tone: "text-[var(--muted)]" },
  missing: { icon: CircleAlert, tone: "text-[var(--warning)]" },
};

/** Full checklist: icon, canonical label, short code and a status word (never colour alone). */
export function DocumentChecklist({
  items,
  locale,
  className,
}: {
  items: ApplicationDocItem[];
  locale: Locale;
  className?: string;
}) {
  if (items.length === 0) {
    return (
      <p className={cn("text-sm text-[var(--muted)]", className)}>
        {t(locale, "Nessun documento richiesto", "No documents required")}
      </p>
    );
  }
  return (
    <ul className={cn("space-y-1.5", className)}>
      {items.map((item) => {
        const { icon: Icon, tone } = STATUS_STYLE[item.status];
        return (
          <li key={item.key} className="flex items-start gap-2 text-sm">
            <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", tone)} aria-hidden />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <span className="font-medium text-[var(--foreground)]">
                  {documentTypeLabel(locale, item.key)}
                </span>
                <span className="font-mono text-[10px] text-[var(--muted)]">
                  {documentTypeCode(item.key)}
                </span>
              </div>
              {item.document?.fileName ? (
                <div className="truncate text-[11px] text-[var(--muted)]">
                  {item.document.fileName}
                </div>
              ) : null}
              {item.document?.notes ? (
                <div className="truncate text-[11px] text-[var(--muted)]">
                  {item.document.notes}
                </div>
              ) : null}
            </div>
            <span className={cn("shrink-0 text-xs font-medium", tone)}>
              {docChecklistStatusText(locale, item.status)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function documentSummaryLabel(
  locale: Locale,
  summary: { total: number; missing: number },
) {
  if (summary.missing === 0) return t(locale, "Completi", "Complete");
  return t(
    locale,
    `${summary.missing} su ${summary.total} mancanti`,
    `${summary.missing} of ${summary.total} missing`,
  );
}

export function documentSummaryAriaLabel(
  locale: Locale,
  items: ApplicationDocItem[],
) {
  const { missing, missingKeys } = summarizeDocChecklist(items);
  if (missing === 0) return t(locale, "Documenti completi", "All documents complete");
  const names = missingKeys.map((k) => documentTypeLabel(locale, k)).join(", ");
  return t(locale, `Documenti mancanti: ${names}`, `Missing documents: ${names}`);
}

/**
 * One-line status for a table cell: green "Complete" or amber "N of M missing". Hover or
 * keyboard focus opens the full checklist; the badge's aria-label names the missing documents.
 */
export function DocumentStatusBadge({
  items,
  locale,
}: {
  items: ApplicationDocItem[];
  locale: Locale;
}) {
  const anchor = useRef<HTMLSpanElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number; above: boolean } | null>(null);
  const tipId = useId();
  const summary = summarizeDocChecklist(items);
  const complete = summary.missing === 0;

  function open() {
    const rect = anchor.current?.getBoundingClientRect();
    if (!rect) return;
    const width = 288;
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    const above = rect.bottom + 220 > window.innerHeight && rect.top > 220;
    setPos({ left, top: above ? rect.top - 6 : rect.bottom + 6, above });
  }

  return (
    <>
      <span
        ref={anchor}
        tabIndex={0}
        role="group"
        aria-label={documentSummaryAriaLabel(locale, items)}
        aria-describedby={pos ? tipId : undefined}
        onMouseEnter={open}
        onMouseLeave={() => setPos(null)}
        onFocus={open}
        onBlur={() => setPos(null)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setPos(null);
        }}
        className="inline-flex rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
      >
        <Badge
          variant={complete ? "default" : "warning"}
          className="h-6 gap-1 whitespace-nowrap"
        >
          {complete ? (
            <Check className="h-3.5 w-3.5" aria-hidden />
          ) : (
            <CircleAlert className="h-3.5 w-3.5" aria-hidden />
          )}
          {documentSummaryLabel(locale, summary)}
        </Badge>
      </span>
      {pos
        ? createPortal(
            <div
              id={tipId}
              role="tooltip"
              style={{
                position: "fixed",
                left: pos.left,
                top: pos.top,
                transform: pos.above ? "translateY(-100%)" : undefined,
                width: 288,
              }}
              className="pointer-events-none z-[70] rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 shadow-md"
            >
              <DocumentChecklist items={items} locale={locale} />
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
