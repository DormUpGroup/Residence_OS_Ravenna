"use client";

import { Button } from "@/components/ui/button";
import type { DocumentRecord } from "@/lib/types";

export function DocumentPreview({
  doc,
  title,
  closeLabel,
  onClose,
}: {
  doc: DocumentRecord;
  title: string;
  closeLabel: string;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center">
      <div className="max-h-[85vh] w-full max-w-lg overflow-auto rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-lg">
        <div className="sticky top-0 flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3">
          <div>
            <div className="text-sm font-semibold">{title}</div>
            <div className="text-xs text-[var(--muted)]">{doc.fileName}</div>
          </div>
          <Button variant="outline" size="sm" onClick={onClose}>
            {closeLabel}
          </Button>
        </div>
        <div className="space-y-3 p-4">
          <div className="rounded-md border border-dashed border-[var(--border)] bg-[var(--surface-muted)] p-4">
            <h3 className="text-base font-semibold">{doc.title}</h3>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[var(--foreground)]">
              {doc.previewBody ?? `${doc.title}\n\n${doc.fileName}`}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
