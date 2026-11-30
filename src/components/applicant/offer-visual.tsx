"use client";

import { RoomTypeGallery } from "@/components/media/room-type-media";
import type { Locale, RoomType } from "@/lib/types";

export function OfferVisual({
  apartmentCode,
  roomCode,
  roomType,
  locale,
}: {
  apartmentCode: string;
  roomCode: string;
  roomType: RoomType;
  locale: Locale;
}) {
  return (
    <div className="space-y-2">
      <div>
        <div className="text-[11px] font-medium uppercase tracking-wide text-[var(--brand-petrol)]">
          Via Marconi
        </div>
        <div className="text-sm font-semibold text-[var(--foreground)]">
          {apartmentCode} · {roomCode}
        </div>
      </div>
      <RoomTypeGallery key={roomType} roomType={roomType} locale={locale} preload rail />
    </div>
  );
}
