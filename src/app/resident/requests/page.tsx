"use client";

import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getActiveResidentContext } from "@/lib/resident-context";
import { MAINTENANCE_CATEGORIES, type MaintenanceCategory } from "@/lib/types";
import { NEW_ITEM_CLASS, useUnreadTargets } from "@/hooks/use-unread-targets";
import { useResidenceStore } from "@/store/use-residence-store";

export default function RequestsPage() {
  const locale = useResidenceStore((s) => s.locale);
  const createMaintenanceRequest = useResidenceStore((s) => s.createMaintenanceRequest);
  const addMaintenanceComment = useResidenceStore((s) => s.addMaintenanceComment);
  const confirmMaintenanceResolution = useResidenceStore(
    (s) => s.confirmMaintenanceResolution,
  );
  const ctx = useResidenceStore(getActiveResidentContext);
  const t = getDictionary(locale);
  const dateLocale = locale === "it" ? it : enUS;

  const [showForm, setShowForm] = useState(false);
  const [category, setCategory] = useState<MaintenanceCategory>("plumbing");
  const [description, setDescription] = useState("");
  const [availability, setAvailability] = useState("");
  const [photoAttached, setPhotoAttached] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { isNew, seen } = useUnreadTargets("/resident/requests", "resident");
  const [comment, setComment] = useState("");

  const selected = useMemo(
    () => ctx?.maintenance.find((m) => m.id === selectedId) ?? ctx?.maintenance[0],
    [ctx, selectedId],
  );

  if (!ctx?.resident) return null;

  function submitRequest() {
    if (!description.trim()) return;
    const id = createMaintenanceRequest({
      title: t.maintenanceCategory[category],
      description: description.trim(),
      category,
      preferredAvailability: availability.trim() || undefined,
      photoName: photoAttached ? "foto-problema.jpg" : undefined,
    });
    if (id) {
      toast.success(t.resident.requestSubmitted);
      setDescription("");
      setAvailability("");
      setPhotoAttached(false);
      setShowForm(false);
      setSelectedId(id);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{t.nav.requests}</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {locale === "it"
              ? "Segnalazioni collegate al tuo appartamento e visibili in gestione."
              : "Reports linked to your apartment and visible in management."}
          </p>
        </div>
        <Button size="sm" onClick={() => setShowForm((v) => !v)}>
          {t.resident.newRequest}
        </Button>
      </div>

      {showForm ? (
        <Card>
          <CardHeader>
            <CardTitle>{t.resident.reportProblem}</CardTitle>
            <CardDescription>
              {ctx.apartment?.code} · {ctx.room?.code}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">{t.resident.category}</span>
              <select
                className="h-11 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3"
                value={category}
                onChange={(e) => setCategory(e.target.value as MaintenanceCategory)}
              >
                {MAINTENANCE_CATEGORIES.map((key) => (
                  <option key={key} value={key}>
                    {t.maintenanceCategory[key]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">{t.resident.describeIssue}</span>
              <textarea
                className="min-h-24 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
            <label className="block space-y-1.5 text-sm">
              <span className="font-medium">{t.resident.availability}</span>
              <input
                className="h-11 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3"
                value={availability}
                onChange={(e) => setAvailability(e.target.value)}
                placeholder="es. Lun–Mer dopo le 17"
              />
            </label>
            <button
              type="button"
              onClick={() => setPhotoAttached((v) => !v)}
              className="flex min-h-11 w-full items-center justify-between rounded-md border border-dashed border-[var(--border)] px-3 text-sm"
            >
              <span>{t.resident.photoSimulated}</span>
              <Badge variant={photoAttached ? "default" : "secondary"}>
                {photoAttached ? "OK" : "+"}
              </Badge>
            </button>
            <Button className="w-full" onClick={submitRequest}>
              {t.resident.submitRequest}
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <div className="space-y-2">
        {ctx.maintenance.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              seen(item.id);
              setSelectedId(item.id);
            }}
            className={`w-full rounded-lg border px-3 py-3 text-left transition-colors ${
              selected?.id === item.id
                ? "border-[var(--accent)] bg-[var(--accent-soft)]/40"
                : isNew(item.id)
                  ? `border-[var(--border)] ${NEW_ITEM_CLASS}`
                  : "border-[var(--border)] bg-[var(--surface)]"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-semibold">{item.title}</div>
                <div className="mt-0.5 text-xs text-[var(--muted)]">
                  {format(parseISO(item.updatedAt), "d MMM yyyy HH:mm", {
                    locale: dateLocale,
                  })}
                </div>
              </div>
              <Badge>{t.maintenanceStatus[item.status]}</Badge>
            </div>
          </button>
        ))}
        {ctx.maintenance.length === 0 ? (
          <Card>
            <CardContent className="py-6 text-sm text-[var(--muted)]">
              {t.resident.noActiveRequest}
            </CardContent>
          </Card>
        ) : null}
      </div>

      {selected ? (
        <Card>
          <CardHeader>
            <CardTitle>{selected.title}</CardTitle>
            <CardDescription>
              {t.maintenanceStatus[selected.status]}
              {selected.category && selected.category in t.maintenanceCategory
                ? ` · ${t.maintenanceCategory[selected.category as MaintenanceCategory]}`
                : selected.category
                  ? ` · ${selected.category}`
                  : ""}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>{selected.description}</p>
            {selected.preferredAvailability ? (
              <p className="text-[var(--muted)]">
                {t.resident.availability}: {selected.preferredAvailability}
              </p>
            ) : null}
            {selected.photoName ? (
              <Badge variant="secondary">{selected.photoName}</Badge>
            ) : null}

            <div className="space-y-2 border-t border-[var(--border)] pt-3">
              {selected.comments.map((c) => (
                <div key={c.id} className="rounded-md bg-[var(--surface-muted)] px-3 py-2">
                  <div className="text-xs font-medium text-[var(--muted)]">
                    {c.author} ·{" "}
                    {format(parseISO(c.createdAt), "d MMM HH:mm", { locale: dateLocale })}
                  </div>
                  <p className="mt-1">{c.body}</p>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                className="h-11 flex-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={t.resident.addComment}
              />
              <Button
                onClick={() => {
                  if (!comment.trim()) return;
                  addMaintenanceComment(selected.id, comment.trim());
                  setComment("");
                }}
              >
                {t.resident.send}
              </Button>
            </div>

            {selected.status === "resolved" && !selected.resolutionConfirmedByResident ? (
              <Button
                className="w-full"
                variant="secondary"
                onClick={() => {
                  confirmMaintenanceResolution(selected.id);
                  toast.success(t.resident.resolutionConfirmed);
                }}
              >
                {t.resident.confirmResolution}
              </Button>
            ) : null}
            {selected.resolutionConfirmedByResident ? (
              <Badge>{t.resident.resolutionConfirmed}</Badge>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
