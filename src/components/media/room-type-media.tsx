"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { Locale, RoomType } from "@/lib/types";
import {
  getRoomGallery,
  getRoomPreview,
  roomTypePreviewCaption,
  type PropertyMediaId,
} from "@/lib/property-media";
import { cn } from "@/lib/utils";
import { PropertyPhoto } from "@/components/media/property-photo";
import { Button } from "@/components/ui/button";

/** Compact single preview that opens the full room-type gallery lightbox. */
export function RoomTypeCompactThumb({
  roomType,
  locale,
  className,
}: {
  roomType: RoomType;
  locale: Locale;
  className?: string;
}) {
  const gallery = getRoomGallery(roomType);
  const preview = getRoomPreview(roomType);
  const [expanded, setExpanded] = useState(false);
  const [activeId, setActiveId] = useState<PropertyMediaId>(preview.id);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setActiveId(preview.id);
          setExpanded(true);
        }}
        aria-label={locale === "it" ? "Apri galleria" : "Open gallery"}
        className={cn(
          "relative h-[4.5rem] w-[6.75rem] shrink-0 overflow-hidden rounded-md bg-[var(--surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]",
          className,
        )}
        data-room-type={roomType}
      >
        <PropertyPhoto
          id={preview.id}
          locale={locale}
          sizes="120px"
          className="object-center"
        />
      </button>
      {expanded ? (
        <GalleryLightbox
          locale={locale}
          galleryIds={gallery.map((g) => g.id)}
          activeId={activeId}
          onSelect={setActiveId}
          onClose={() => setExpanded(false)}
        />
      ) : null}
    </>
  );
}

export function RoomTypeThumb({
  roomType,
  locale,
  className,
}: {
  roomType: RoomType;
  locale: Locale;
  className?: string;
}) {
  const gallery = getRoomGallery(roomType);
  const preview = getRoomPreview(roomType);
  const extras = gallery.filter((item) => item.id !== preview.id).slice(0, 2);
  return (
    <figure
      className={cn("grid grid-cols-3 gap-1.5", className)}
      data-room-type={roomType}
    >
      <div className="relative aspect-[16/10] min-h-0 overflow-hidden rounded-md bg-[var(--surface-muted)]">
        <PropertyPhoto
          id={preview.id}
          locale={locale}
          sizes="200px"
          className="object-center"
        />
      </div>
      {extras.length > 0
        ? extras.map((item) => (
            <div
              key={item.id}
              className="relative aspect-[16/10] min-h-0 overflow-hidden rounded-md bg-[var(--surface-muted)]"
            >
              <PropertyPhoto
                id={item.id}
                locale={locale}
                sizes="200px"
                className="object-center"
              />
            </div>
          ))
        : (
            <figcaption className="col-span-2 self-center text-[11px] leading-snug text-[var(--muted)]">
              {roomTypePreviewCaption(locale)}
            </figcaption>
          )}
    </figure>
  );
}

export function RoomTypeGallery({
  roomType,
  locale,
  preload = false,
  maxHeight = 240,
  compact = false,
  rail = false,
}: {
  roomType: RoomType;
  locale: Locale;
  preload?: boolean;
  maxHeight?: number;
  /** Fixed 16:10 frame with object-cover; for dense management dialogs. */
  compact?: boolean;
  /** One large photo with a vertical strip of thumbnails on its left; the strip never reorders. */
  rail?: boolean;
}) {
  const gallery = getRoomGallery(roomType);
  const [activeId, setActiveId] = useState<PropertyMediaId>(
    gallery[0]?.id ?? "single-room",
  );
  const [expanded, setExpanded] = useState(false);
  const active = gallery.find((item) => item.id === activeId) ?? gallery[0];
  if (!active) return null;

  const sideImages = gallery.filter((item) => item.id !== active.id);
  const sideTiles =
    sideImages.length > 0 ? sideImages.slice(0, 4) : gallery.slice(0, 4);

  return (
    <>
      <figure
        className="space-y-2"
        data-room-type={roomType}
        data-media-id={active.id}
      >
        {rail ? (
          <div className="grid grid-cols-[4.75rem_minmax(0,1fr)] gap-2">
            <div className="relative">
              <div className="absolute inset-0 flex flex-col gap-1.5 overflow-y-auto pr-0.5">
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
                        "relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-md border bg-[var(--surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]",
                        selected
                          ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/40"
                          : "border-[var(--border)] opacity-80 hover:opacity-100",
                      )}
                    >
                      <PropertyPhoto id={item.id} locale={locale} sizes="80px" className="object-center" />
                    </button>
                  );
                })}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label={locale === "it" ? "Apri galleria" : "Open gallery"}
              className="relative block aspect-[4/3] w-full overflow-hidden rounded-md bg-[var(--surface-muted)] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <PropertyPhoto
                id={active.id}
                locale={locale}
                sizes="(max-width: 768px) 80vw, 640px"
                preload={preload}
                className="object-center"
              />
            </button>
          </div>
        ) : compact ? (
          <>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label={
                locale === "it" ? "Apri galleria" : "Open gallery"
              }
              className="relative block aspect-[16/10] max-h-[200px] w-full overflow-hidden rounded-md bg-[var(--surface-muted)] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <PropertyPhoto
                id={active.id}
                locale={locale}
                sizes="(max-width: 768px) 100vw, 480px"
                preload={preload}
                className="object-center"
              />
            </button>
            <div className="flex snap-x snap-mandatory gap-1.5 overflow-x-auto pb-0.5">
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
                      "relative h-11 w-[3.75rem] shrink-0 snap-start overflow-hidden rounded-md border bg-[var(--surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]",
                      selected
                        ? "border-[var(--accent)] ring-1 ring-[var(--accent)]/30"
                        : "border-[var(--border)]",
                    )}
                  >
                    <PropertyPhoto id={item.id} locale={locale} sizes="60px" />
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div
            className="grid h-[240px] grid-cols-[1.2fr_0.8fr] gap-1.5"
            style={{ maxHeight }}
          >
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label={
                locale === "it" ? "Apri galleria" : "Open gallery"
              }
              className="relative h-full min-h-0 overflow-hidden rounded-md bg-[var(--surface-muted)] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <PropertyPhoto
                id={active.id}
                locale={locale}
                sizes="(max-width: 768px) 55vw, 280px"
                preload={preload}
                className="object-center"
              />
            </button>
            <div className="grid h-full min-h-0 grid-cols-2 grid-rows-2 gap-1.5">
              {sideTiles.map((item) => {
                const selected = item.id === active.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveId(item.id)}
                    onDoubleClick={() => setExpanded(true)}
                    aria-pressed={selected}
                    aria-label={item.alt[locale]}
                    className={cn(
                      "relative min-h-0 overflow-hidden rounded-md border bg-[var(--surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]",
                      selected
                        ? "border-[var(--accent)] ring-1 ring-[var(--accent)]/30"
                        : "border-[var(--border)]",
                    )}
                  >
                    <PropertyPhoto
                      id={item.id}
                      locale={locale}
                      sizes="140px"
                      className="object-center"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <figcaption className="text-[11px] leading-snug text-[var(--muted)]">
          {roomTypePreviewCaption(locale)}
        </figcaption>
      </figure>

      {expanded ? (
        <GalleryLightbox
          locale={locale}
          galleryIds={gallery.map((g) => g.id)}
          activeId={active.id}
          onSelect={setActiveId}
          onClose={() => setExpanded(false)}
        />
      ) : null}
    </>
  );
}

function GalleryLightbox({
  locale,
  galleryIds,
  activeId,
  onSelect,
  onClose,
}: {
  locale: Locale;
  galleryIds: PropertyMediaId[];
  activeId: PropertyMediaId;
  onSelect: (id: PropertyMediaId) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        onClose();
        return;
      }
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const idx = galleryIds.indexOf(activeId);
        if (idx < 0) return;
        const next =
          e.key === "ArrowRight"
            ? galleryIds[(idx + 1) % galleryIds.length]
            : galleryIds[(idx - 1 + galleryIds.length) % galleryIds.length];
        if (next) onSelect(next);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [activeId, galleryIds, onClose, onSelect]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label={locale === "it" ? "Chiudi" : "Close"}
        className="absolute inset-0 bg-stone-900/70"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-3xl rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 shadow-lg"
      >
        <div className="mb-2 flex items-center justify-end">
          <Button size="icon" variant="ghost" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-md bg-[var(--surface-muted)]">
          <PropertyPhoto
            id={activeId}
            locale={locale}
            sizes="(max-width: 768px) 100vw, 960px"
            className="object-center"
          />
        </div>
        <div className="mt-2 flex justify-center gap-1.5">
          {galleryIds.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              aria-pressed={id === activeId}
              className={cn(
                "relative h-12 w-[4.25rem] overflow-hidden rounded-md border",
                id === activeId
                  ? "border-[var(--brand-petrol)]"
                  : "border-[var(--border)]",
              )}
            >
              <PropertyPhoto id={id} locale={locale} sizes="68px" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
