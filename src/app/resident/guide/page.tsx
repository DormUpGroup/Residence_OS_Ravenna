"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { PropertyPhoto } from "@/components/media/property-photo";
import { ArrowLeft, Search, WashingMachine } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { searchGuide } from "@/lib/residence-guide";
import { useResidenceStore } from "@/store/use-residence-store";

export default function GuidePage() {
  const locale = useResidenceStore((s) => s.locale);
  const t = getDictionary(locale);
  const [query, setQuery] = useState("");
  const items = useMemo(() => searchGuide(query, locale), [query, locale]);

  return (
    <div className="space-y-4">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/resident">
          <ArrowLeft className="h-4 w-4" />
          {t.common.back}
        </Link>
      </Button>

      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t.resident.guideTitle}</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {locale === "it"
            ? "Informazioni verificate o etichettate come demo."
            : "Verified information or clearly labeled demo content."}
        </p>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
        <input
          className="h-11 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-sm"
          placeholder={t.resident.guideSearch}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="py-6 text-sm text-[var(--muted)]">
            {t.resident.emptyGuide}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <Card key={item.id} className="overflow-hidden">
              {item.visual?.type === "photos" ? (
                <div
                  className={
                    item.visual.mediaIds.length > 1 ? "grid grid-cols-2" : "block"
                  }
                >
                  {item.visual.mediaIds.map((id) => (
                    <div
                      key={id}
                      className="relative aspect-[4/3] bg-[var(--surface-muted)]"
                    >
                      <PropertyPhoto
                        id={id}
                        locale={locale}
                        sizes="(max-width: 768px) 100vw, 360px"
                        className="object-center"
                      />
                    </div>
                  ))}
                </div>
              ) : null}
              <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
                <CardTitle className="flex items-center gap-2">
                  {item.visual?.type === "icon" && item.visual.icon === "laundry" ? (
                    <WashingMachine className="h-4 w-4 text-[var(--brand-petrol)]" />
                  ) : null}
                  {item.title[locale]}
                </CardTitle>
                <Badge variant={item.verified ? "default" : "warning"}>
                  {item.verified ? t.resident.verified : t.resident.demoContent}
                </Badge>
              </CardHeader>
              <CardContent className="text-sm text-[var(--muted)]">
                {item.body[locale]}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
