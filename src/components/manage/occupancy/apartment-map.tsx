"use client";

import { BED_STATUS_DOT, bedDayStatusLabel } from "@/lib/occupancy-labels";
import {
  apartmentMapSnapshot,
  type BedDayStatus,
} from "@/lib/selectors";
import type { Locale } from "@/lib/types";
import { cn } from "@/lib/utils";

type Snapshot = ReturnType<typeof apartmentMapSnapshot>[number];

function t(locale: Locale, itText: string, enText: string) {
  return locale === "it" ? itText : enText;
}

function BedDot({
  status,
  locale,
  code,
}: {
  status: BedDayStatus;
  locale: Locale;
  code: string;
}) {
  const label = bedDayStatusLabel(locale, status);
  return (
    <span
      className={cn(
        "block h-2 w-2 shrink-0 rounded-full",
        BED_STATUS_DOT[status],
      )}
      title={`${code} · ${label}`}
      aria-label={`${code}: ${label}`}
      role="img"
    />
  );
}

function ApartmentTile({
  item,
  locale,
  selected,
  onSelect,
}: {
  item: Snapshot;
  locale: Locale;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        "rounded-md border bg-[var(--surface)] p-2.5 text-left transition-colors hover:border-[var(--accent)]",
        selected
          ? "border-[var(--accent)] ring-1 ring-[var(--accent)]"
          : "border-[var(--border)]",
      )}
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[var(--foreground)]">{item.apartment.code}</span>
        <span className="tabular-nums text-[var(--muted)]">
          {item.occupied}/{item.total}
        </span>
      </div>
      <div className="mt-2 flex h-2 items-center gap-1.5">
        {item.rooms.map((block, roomIndex) => (
          <span key={block.room.id} className="contents">
            {roomIndex > 0 ? (
              <span
                className="mx-0.5 h-2 w-px shrink-0 bg-[var(--border)]"
                aria-hidden
              />
            ) : null}
            {block.beds.map(({ bed, status }) => (
              <BedDot
                key={bed.id}
                status={status}
                locale={locale}
                code={bed.code}
              />
            ))}
          </span>
        ))}
      </div>
      <span className="sr-only">
        {item.apartment.code}: {item.occupied} {t(locale, "occupati su", "occupied of")}{" "}
        {item.total}
      </span>
    </button>
  );
}

export function ApartmentMap({
  locale,
  items,
  selectedApartmentId,
  onSelectApartment,
}: {
  locale: Locale;
  items: Snapshot[];
  selectedApartmentId: string | null;
  onSelectApartment: (apartmentId: string) => void;
}) {
  const type1 = items.filter((i) => i.kind === "type1");
  const type2 = items.filter((i) => i.kind === "type2");

  return (
    <div className="space-y-6">
      <section>
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <h3 className="text-sm font-semibold text-[var(--foreground)]">
            {t(locale, "Tipo 1 — Camere singole", "Type 1 — Single rooms")}
          </h3>
          <p className="text-xs text-[var(--muted)]">
            {type1.length} {t(locale, "appartamenti", "apartments")}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7">
          {type1.map((item) => (
            <ApartmentTile
              key={item.apartment.id}
              item={item}
              locale={locale}
              selected={selectedApartmentId === item.apartment.id}
              onSelect={() => onSelectApartment(item.apartment.id)}
            />
          ))}
        </div>
      </section>

      <section>
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <h3 className="text-sm font-semibold text-[var(--foreground)]">
            {t(locale, "Tipo 2 — Camere doppie", "Type 2 — Twin rooms")}
          </h3>
          <p className="text-xs text-[var(--muted)]">
            {type2.length} {t(locale, "appartamenti", "apartments")}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {type2.map((item) => (
            <ApartmentTile
              key={item.apartment.id}
              item={item}
              locale={locale}
              selected={selectedApartmentId === item.apartment.id}
              onSelect={() => onSelectApartment(item.apartment.id)}
            />
          ))}
        </div>
      </section>

      <div className="flex flex-wrap gap-x-4 gap-y-2 border-t border-[var(--border)] pt-3">
        {(
          [
            "occupied",
            "available",
            "reserved",
            "departing",
            "maintenance",
          ] as BedDayStatus[]
        ).map((status) => (
          <span
            key={status}
            className="inline-flex h-4 items-center gap-1.5 text-[11px] leading-none text-[var(--muted)]"
          >
            <span
              className={cn(
                "block h-2 w-2 shrink-0 rounded-full",
                BED_STATUS_DOT[status],
              )}
            />
            {bedDayStatusLabel(locale, status)}
          </span>
        ))}
      </div>
    </div>
  );
}
