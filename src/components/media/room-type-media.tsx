"use client";

import { useState } from "react";
import type { Locale, RoomType } from "@/lib/types";
import {
  getRoomGallery,
  getRoomPreview,
  roomTypePreviewCaption,
} from "@/lib/property-media";
import { cn } from "@/lib/utils";
import { PropertyPhoto } from "@/components/media/property-photo";

export function RoomTypeThumb({
  roomType,
  locale,
  className,
}: {
  roomType: RoomType;
  locale: Locale;
  className?: string;
}) {
  const preview = getRoomPreview(roomType);
  return (
    <figure className={cn("flex items-center gap-3", className)} data-room-type={roomType}>
      <div className="relative h-[88px] w-[140px] shrink-0 overflow-hidden rounded-md bg-[var(--surface-muted)]">
        <PropertyPhoto
          id={preview.id}
          locale={locale}
          sizes="140px"
          className="object-center"
        />
      </div>
      <figcaption className="text-[11px] leading-snug text-[var(--muted)]">
        {roomTypePreviewCaption(locale)}
      </figcaption>
    </figure>
  );
}

export function RoomTypeGallery({
  roomType,
  locale,
  preload = false,
  maxHeight = 240,
}: {
  roomType: RoomType;
  locale: Locale;
  preload?: boolean;
  maxHeight?: number;
}) {
  const gallery = getRoomGallery(roomType);
  const [activeId, setActiveId] = useState(gallery[0]?.id ?? "single-room");
  const active = gallery.find((item) => item.id === activeId) ?? gallery[0];
  if (!active) return null;
  const frameWidth = Math.round((maxHeight * active.width) / active.height);

  return (
    <figure className="space-y-2" data-room-type={roomType} data-media-id={active.id}>
      <div
        className="relative max-w-full overflow-hidden rounded-md bg-[var(--surface-muted)]"
        style={{
          aspectRatio: `${active.width} / ${active.height}`,
          width: `min(100%, ${frameWidth}px)`,
        }}
      >
        <PropertyPhoto
          id={active.id}
          locale={locale}
          sizes="(max-width: 768px) 100vw, 720px"
          preload={preload}
          className="object-center"
        />
      </div>
      <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1">
        {gallery.map((item) => {
          const selected = item.id === active.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveId(item.id)}
              aria-pressed={selected}
              aria-label={item.alt[locale]}
              className={cn(
                "relative h-14 w-[4.5rem] shrink-0 snap-start overflow-hidden rounded-md border bg-[var(--surface-muted)]",
                selected
                  ? "border-[var(--brand-petrol)]"
                  : "border-[var(--border)]",
              )}
            >
              <PropertyPhoto id={item.id} locale={locale} sizes="72px" />
            </button>
          );
        })}
      </div>
      <figcaption className="text-[11px] leading-snug text-[var(--muted)]">
        {roomTypePreviewCaption(locale)}
        <span className="mt-0.5 block">{active.attribution}</span>
      </figcaption>
    </figure>
  );
}
