"use client";

import Image from "next/image";
import type { Locale } from "@/lib/types";
import { getPropertyMedia, mediaAlt, type PropertyMediaId } from "@/lib/property-media";
import { cn } from "@/lib/utils";

type PropertyPhotoProps = {
  id: PropertyMediaId;
  locale: Locale;
  alt?: string;
  sizes: string;
  className?: string;
  fit?: "cover" | "contain";
  preload?: boolean;
};

export function PropertyPhoto({
  id,
  locale,
  alt,
  sizes,
  className,
  fit = "cover",
  preload = false,
}: PropertyPhotoProps) {
  const media = getPropertyMedia(id);
  if (media.illustrative) return null;

  return (
    <Image
      src={media.src}
      alt={alt ?? mediaAlt(id, locale)}
      fill
      sizes={sizes}
      preload={preload}
      className={cn(fit === "contain" ? "object-contain" : "object-cover", className)}
    />
  );
}

export function PropertyLogo({
  className,
  preload = false,
  sizes = "120px",
}: {
  className?: string;
  preload?: boolean;
  sizes?: string;
}) {
  const logo = getPropertyMedia("logo");
  return (
    <span className={cn("relative block shrink-0", className)}>
      <Image
        src={logo.src}
        alt={logo.alt.it}
        fill
        sizes={sizes}
        preload={preload}
        className="object-contain object-left"
      />
    </span>
  );
}
