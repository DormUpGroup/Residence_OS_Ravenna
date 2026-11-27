"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export function personInitials(firstName?: string, lastName?: string, fallback = "?") {
  const a = firstName?.trim()?.[0] ?? "";
  const b = lastName?.trim()?.[0] ?? "";
  const initials = `${a}${b}`.toUpperCase();
  return initials || fallback;
}

export function PersonAvatar({
  firstName,
  lastName,
  name,
  className,
  textClassName,
}: {
  firstName?: string;
  lastName?: string;
  /** Full display name when first/last are not split */
  name?: string;
  className?: string;
  textClassName?: string;
}) {
  let initials = personInitials(firstName, lastName);

  if ((!firstName || !lastName) && name?.trim()) {
    const parts = name.trim().split(/\s+/);
    initials = personInitials(
      parts[0],
      parts.at(-1) !== parts[0] ? parts.at(-1) : undefined,
      "?",
    );
  }

  return (
    <Avatar className={cn("h-10 w-10", className)}>
      <AvatarFallback
        className={cn(
          "bg-[#D7E6F2] text-[11px] font-semibold tracking-wide text-[#3A5F7A]",
          textClassName,
        )}
      >
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}
