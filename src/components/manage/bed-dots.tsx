import type { Apartment, Bed } from "@/lib/types";

export type BedKind = "free" | "taken" | "blocked";

/** Free = green, taken (occupied or reserved) = grey, out of service = red. */
export function bedKind(apartment: Apartment | undefined, bed: Bed): BedKind {
  if (apartment?.status === "maintenance" || bed.status === "maintenance") return "blocked";
  return bed.status === "available" ? "free" : "taken";
}

const ORDER: Record<BedKind, number> = { free: 0, taken: 1, blocked: 2 };

export const BED_DOT_CLASS: Record<BedKind, string> = {
  free: "bg-[var(--accent)]",
  taken: "bg-[var(--muted)]/40",
  blocked: "bg-[var(--danger)]",
};

export function BedDots({
  apartment,
  beds,
  highlightBedId,
  onSelect,
  selectableBedIds,
  className,
}: {
  apartment: Apartment | undefined;
  beds: Bed[];
  /** Bed to mark with a ring (the chosen one). */
  highlightBedId?: string;
  /** When set the dots become buttons; only beds in `selectableBedIds` can be picked. */
  onSelect?: (bedId: string) => void;
  selectableBedIds?: ReadonlySet<string>;
  className?: string;
}) {
  const dots = beds
    .map((bed) => ({ bed, kind: bedKind(apartment, bed) }))
    .sort((a, b) => ORDER[a.kind] - ORDER[b.kind] || a.bed.code.localeCompare(b.bed.code));
  const ring = "ring-2 ring-[var(--foreground)]/60 ring-offset-1";
  if (!onSelect) {
    return (
      <div className={`flex items-center gap-1.5 ${className ?? ""}`} aria-hidden>
        {dots.map(({ bed, kind }) => (
          <span
            key={bed.id}
            className={`h-2.5 w-2.5 rounded-full ${BED_DOT_CLASS[kind]} ${bed.id === highlightBedId ? ring : ""}`}
          />
        ))}
      </div>
    );
  }
  return (
    <div className={`flex items-center gap-2 ${className ?? ""}`}>
      {dots.map(({ bed, kind }) => {
        const selectable = selectableBedIds ? selectableBedIds.has(bed.id) : kind === "free";
        return (
          <button
            key={bed.id}
            type="button"
            disabled={!selectable}
            title={bed.code}
            aria-label={bed.code}
            aria-pressed={bed.id === highlightBedId}
            onClick={() => onSelect(bed.id)}
            className={`h-3.5 w-3.5 rounded-full ${BED_DOT_CLASS[kind]} ${
              bed.id === highlightBedId ? ring : ""
            } ${selectable ? "cursor-pointer hover:scale-110" : "cursor-not-allowed opacity-70"}`}
          />
        );
      })}
    </div>
  );
}
