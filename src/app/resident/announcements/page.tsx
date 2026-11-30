"use client";

import Link from "next/link";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getActiveResidentContext } from "@/lib/resident-context";
import { NEW_ITEM_CLASS, useUnreadTargets } from "@/hooks/use-unread-targets";
import { cn } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";

export default function AnnouncementsPage() {
  const locale = useResidenceStore((s) => s.locale);
  const ctx = useResidenceStore(getActiveResidentContext);
  const t = getDictionary(locale);
  const dateLocale = locale === "it" ? it : enUS;
  const { isNew, seen } = useUnreadTargets("/resident/announcements", "resident");

  return (
    <div className="space-y-4">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/resident">
          <ArrowLeft className="h-4 w-4" />
          {t.common.back}
        </Link>
      </Button>

      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          {t.resident.announcementsTitle}
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {locale === "it"
            ? "Pubblicati dal workspace gestione."
            : "Published from the management workspace."}
        </p>
      </div>

      {!ctx || ctx.announcements.length === 0 ? (
        <Card>
          <CardContent className="py-6 text-sm text-[var(--muted)]">
            {t.resident.emptyAnnouncements}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {ctx.announcements.map((item) => (
            <Card
              key={item.id}
              onClick={() => seen(item.id)}
              className={cn(isNew(item.id) && NEW_ITEM_CLASS)}
            >
              <CardHeader>
                <CardTitle>{item.title}</CardTitle>
                <CardDescription>
                  {item.author} ·{" "}
                  {format(parseISO(item.publishedAt), "d MMM yyyy", { locale: dateLocale })}
                </CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-[var(--muted)]">{item.body}</CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
