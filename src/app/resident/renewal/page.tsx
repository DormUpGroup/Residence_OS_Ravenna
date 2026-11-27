"use client";

import { useState } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getActiveResidentContext } from "@/lib/resident-context";
import { useResidenceStore } from "@/store/use-residence-store";
import { stayChangeTypeLabel, statusLabel } from "@/lib/i18n/enum-labels";

export default function RenewalPage() {
  const locale = useResidenceStore((s) => s.locale);
  const createStayChangeRequest = useResidenceStore((s) => s.createStayChangeRequest);
  const ctx = useResidenceStore(getActiveResidentContext);
  const t = getDictionary(locale);
  const dateLocale = locale === "it" ? it : enUS;
  const [extensionDate, setExtensionDate] = useState("2028-01-31");
  const [departureDate, setDepartureDate] = useState(ctx?.contract?.endDate ?? "2027-06-30");
  const [note, setNote] = useState("");

  if (!ctx?.resident) return null;

  return (
    <div className="space-y-4">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/resident">
          <ArrowLeft className="h-4 w-4" />
          {t.common.back}
        </Link>
      </Button>

      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t.resident.renewalTitle}</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">{t.resident.noLegalFinalize}</p>
      </div>

      {ctx.contract ? (
        <Card>
          <CardHeader>
            <CardTitle>{t.resident.contract}</CardTitle>
            <CardDescription>
              {format(parseISO(ctx.contract.startDate), "d MMM yyyy", { locale: dateLocale })}
              {" → "}
              {format(parseISO(ctx.contract.endDate), "d MMM yyyy", { locale: dateLocale })}
            </CardDescription>
          </CardHeader>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>{t.resident.requestExtension}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">{t.resident.proposedDate}</span>
            <input
              type="date"
              className="h-11 w-full rounded-md border border-[var(--border)] px-3"
              value={extensionDate}
              onChange={(e) => setExtensionDate(e.target.value)}
            />
          </label>
          <textarea
            className="min-h-20 w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm"
            placeholder={t.resident.proofNote}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <Button
            className="w-full"
            onClick={() => {
              createStayChangeRequest({
                type: "extension",
                proposedDate: extensionDate,
                note: note.trim() || undefined,
              });
              setNote("");
              toast.success(t.resident.requestSubmitted);
            }}
          >
            {t.resident.requestExtension}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.resident.proposeDeparture}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">{t.resident.proposedDate}</span>
            <input
              type="date"
              className="h-11 w-full rounded-md border border-[var(--border)] px-3"
              value={departureDate}
              onChange={(e) => setDepartureDate(e.target.value)}
            />
          </label>
          <Button
            className="w-full"
            variant="secondary"
            onClick={() => {
              createStayChangeRequest({
                type: "departure",
                proposedDate: departureDate,
                note: note.trim() || undefined,
              });
              toast.success(t.resident.requestSubmitted);
            }}
          >
            {t.resident.proposeDeparture}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.resident.requestStatus}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {ctx.stayChanges.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">{t.resident.none}</p>
          ) : (
            ctx.stayChanges.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-md border border-[var(--border)] px-3 py-2.5 text-sm"
              >
                <div>
                  <div className="font-medium">{stayChangeTypeLabel(locale, item.type)}</div>
                  <div className="text-xs text-[var(--muted)]">
                    {format(parseISO(item.proposedDate), "d MMM yyyy", { locale: dateLocale })}
                  </div>
                </div>
                <Badge
                  variant={
                    item.status === "approved"
                      ? "default"
                      : item.status === "rejected"
                        ? "danger"
                        : "secondary"
                  }
                >
                  {statusLabel(locale, item.status)}
                </Badge>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.resident.checkoutInstructions}</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-[var(--muted)]">
          {t.resident.checkoutBody}
        </CardContent>
      </Card>
    </div>
  );
}
