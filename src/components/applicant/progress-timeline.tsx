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
    <ol className="space-y-2 lg:flex lg:space-y-0">
      {VISIBLE.map((step, index) => {
        const stepIdx = APPLICATION_PIPELINE.indexOf(step);
        const done = currentIdx > stepIdx || status === "checked_in";
        const current = status === step || (status === "offer_accepted" && step === "documents_pending");
        const reached = done || current;
        return (
          <li
            key={step}
            className="relative flex items-start gap-3 lg:min-w-0 lg:flex-1 lg:flex-col lg:items-center lg:gap-2 lg:text-center"
          >
            {index > 0 ? (
              <span
                aria-hidden
                className={cn(
                  "absolute top-2.5 hidden h-0.5 lg:block",
                  "left-[calc(-50%+0.875rem)] right-[calc(50%+0.875rem)]",
                  reached ? "bg-[var(--accent)]" : "bg-[var(--border)]",
                )}
              />
            ) : null}
            <span
              className={cn(
                "relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold lg:mt-0",
                reached
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]",
              )}
            >
              {done ? "✓" : stepIdx + 1}
            </span>
            <div className="min-w-0 pt-0.5 lg:pt-0">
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
