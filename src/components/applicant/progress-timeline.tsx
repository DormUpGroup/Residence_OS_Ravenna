"use client";

import { applicationStatusLabel } from "@/lib/selectors";
import { APPLICATION_PIPELINE, type ApplicationStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const VISIBLE = APPLICATION_PIPELINE.filter(
  (s) => s !== "offer_accepted" && s !== "confirmed",
);

export function ProgressTimeline({
  status,
  locale,
}: {
  status: ApplicationStatus;
  locale: "it" | "en";
}) {
  const currentIdx = APPLICATION_PIPELINE.indexOf(status);

  return (
    <ol className="space-y-2">
      {VISIBLE.map((step) => {
        const stepIdx = APPLICATION_PIPELINE.indexOf(step);
        const done = currentIdx > stepIdx || status === "checked_in";
        const current = status === step || (status === "offer_accepted" && step === "documents_pending");
        return (
          <li key={step} className="flex items-start gap-3">
            <span
              className={cn(
                "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold",
                done || current
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]",
              )}
            >
              {done ? "✓" : stepIdx + 1}
            </span>
            <div className="min-w-0 pt-0.5">
              <div
                className={cn(
                  "text-sm",
                  current ? "font-semibold text-[var(--foreground)]" : "text-[var(--muted)]",
                  done && !current && "text-[var(--foreground)]",
                )}
              >
                {applicationStatusLabel(step, locale)}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
