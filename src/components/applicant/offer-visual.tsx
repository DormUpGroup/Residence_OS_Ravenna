"use client";

import { Building2 } from "lucide-react";

export function OfferVisual({
  apartmentCode,
  roomCode,
  roomType,
}: {
  apartmentCode: string;
  roomCode: string;
  roomType: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-lg border border-[var(--border)] bg-[linear-gradient(145deg,#f5f5f4_0%,#e7e5e4_45%,#d6d3d1_100%)]">
      <div className="absolute inset-0 opacity-40 [background-image:radial-gradient(circle_at_20%_20%,#ffffff_0,transparent_45%),radial-gradient(circle_at_80%_0%,#dcfce7_0,transparent_35%)]" />
      <div className="relative flex min-h-[160px] flex-col justify-end p-4">
        <div className="mb-auto flex h-10 w-10 items-center justify-center rounded-md bg-white/80 text-[var(--accent)]">
          <Building2 className="h-5 w-5" />
        </div>
        <div className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted)]">
          Via Marconi
        </div>
        <div className="text-lg font-semibold text-[var(--foreground)]">
          {apartmentCode} · {roomCode}
        </div>
        <div className="text-sm capitalize text-[var(--muted)]">{roomType}</div>
      </div>
    </div>
  );
}
