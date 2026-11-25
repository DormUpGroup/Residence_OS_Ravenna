"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getActiveResidentContext } from "@/lib/resident-context";
import type { Locale } from "@/lib/types";
import { useResidenceStore } from "@/store/use-residence-store";

export default function ProfilePage() {
  const locale = useResidenceStore((s) => s.locale);
  const setLocale = useResidenceStore((s) => s.setLocale);
  const updateResident = useResidenceStore((s) => s.updateResident);
  const updateResidentNotificationPrefs = useResidenceStore(
    (s) => s.updateResidentNotificationPrefs,
  );
  const residents = useResidenceStore((s) => s.residents);
  const activeResidentId = useResidenceStore((s) => s.activeResidentId);
  const setActiveResidentId = useResidenceStore((s) => s.setActiveResidentId);
  const ctx = useResidenceStore(getActiveResidentContext);
  const t = getDictionary(locale);

  if (!ctx?.resident) return null;

  const prefs = {
    announcements: true,
    payments: true,
    maintenance: true,
    messages: true,
    ...ctx.resident.notificationPrefs,
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t.resident.profileTitle}</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">{t.resident.noAuthNote}</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle>
              {ctx.resident.firstName} {ctx.resident.lastName}
            </CardTitle>
            <Badge variant="outline">{ctx.resident.status}</Badge>
          </div>
          <CardDescription>
            {ctx.resident.email} · {ctx.resident.phone}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-[var(--muted)]">
              {locale === "it" ? "Nazionalità" : "Nationality"}
            </span>
            <span className="font-medium">{ctx.resident.nationality}</span>
          </div>
          {ctx.resident.university ? (
            <div className="flex justify-between gap-3">
              <span className="text-[var(--muted)]">
                {locale === "it" ? "Università" : "University"}
              </span>
              <span className="max-w-[60%] text-right font-medium">
                {ctx.resident.university}
              </span>
            </div>
          ) : null}
          <div className="flex justify-between gap-3">
            <span className="text-[var(--muted)]">{t.resident.apartment}</span>
            <span className="font-medium">
              {ctx.apartment?.code} · {ctx.room?.code}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.resident.languagePref}</CardTitle>
        </CardHeader>
        <CardContent className="flex gap-2">
          {(["it", "en"] as Locale[]).map((code) => (
            <Button
              key={code}
              variant={locale === code ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setLocale(code);
                updateResident(ctx.resident.id, { preferredLanguage: code });
              }}
            >
              {code.toUpperCase()}
            </Button>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.resident.notifications}</CardTitle>
          <CardDescription>{t.common.demoOnly}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {(
            [
              ["announcements", t.resident.ntfAnnouncements],
              ["payments", t.resident.ntfPayments],
              ["maintenance", t.resident.ntfMaintenance],
              ["messages", t.resident.ntfMessages],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex min-h-11 items-center justify-between rounded-md border border-[var(--border)] px-3 text-sm"
            >
              <span>{label}</span>
              <input
                type="checkbox"
                className="h-4 w-4 accent-[var(--accent)]"
                checked={prefs[key]}
                onChange={(e) =>
                  updateResidentNotificationPrefs(ctx.resident.id, {
                    [key]: e.target.checked,
                  })
                }
              />
            </label>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{locale === "it" ? "Profilo demo" : "Demo profile"}</CardTitle>
          <CardDescription>
            {locale === "it"
              ? "Cambia residente attivo per la demo."
              : "Switch active resident for the demo."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <select
            className="h-11 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
            value={activeResidentId}
            onChange={(e) => setActiveResidentId(e.target.value)}
          >
            {residents
              .filter((r) => r.status !== "alumni")
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {r.firstName} {r.lastName}
                </option>
              ))}
          </select>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Button asChild variant="secondary" size="sm">
          <Link href="/resident/accommodation">{t.resident.myAccommodation}</Link>
        </Button>
        <Button asChild variant="secondary" size="sm">
          <Link href="/resident/guide">{t.nav.guide}</Link>
        </Button>
        <Button asChild variant="secondary" size="sm">
          <Link href="/resident/renewal">{t.nav.renewal}</Link>
        </Button>
      </div>
    </div>
  );
}
