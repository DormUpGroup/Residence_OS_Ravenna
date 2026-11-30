"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { toast } from "sonner";
import { RoomTypeGallery } from "@/components/media/room-type-media";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { getBedContext, paymentStatusForResident } from "@/lib/selectors";
import type { Locale, Reservation } from "@/lib/types";
import { formatEuro } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";

const selectClass =
  "flex h-9 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]";

function t(locale: Locale, itText: string, enText: string) {
  return locale === "it" ? itText : enText;
}

function reservationLabel(
  locale: Locale,
  r: Reservation,
  state: ReturnType<typeof useResidenceStore.getState>,
) {
  const person =
    (r.residentId && state.residents.find((x) => x.id === r.residentId)) ||
    (r.applicantId && state.applicants.find((x) => x.id === r.applicantId));
  const name = person ? `${person.firstName} ${person.lastName}` : r.id;
  return `${name} · ${format(parseISO(r.startDate), "d MMM yyyy")} → ${format(parseISO(r.endDate), "d MMM yyyy")}`;
}

export function BedDrawer({
  bedId,
  open,
  onClose,
  locale,
}: {
  bedId: string | null;
  open: boolean;
  onClose: () => void;
  locale: Locale;
}) {
  const state = useResidenceStore();
  const createReservation = useResidenceStore((s) => s.createReservation);
  const cancelReservation = useResidenceStore((s) => s.cancelReservation);
  const setBedMaintenance = useResidenceStore((s) => s.setBedMaintenance);
  const assignBedToApplication = useResidenceStore((s) => s.assignBedToApplication);

  const ctx = bedId ? getBedContext(state, bedId) : null;
  const resident =
    ctx?.resident ??
    (bedId
      ? state.residents.find((r) => r.bedId === bedId && r.status !== "alumni")
      : undefined);

  const [form, setForm] = useState({
    startDate: "2027-02-01",
    endDate: "2027-06-30",
    status: "confirmed" as "pending" | "confirmed",
  });
  const [assignAppId, setAssignAppId] = useState("");

  const assignableApps = useMemo(
    () =>
      state.applications.filter((a) =>
        [
          "new_inquiry",
          "availability_review",
        ].includes(a.status),
      ),
    [state.applications],
  );

  const contract = resident
    ? state.contracts.find(
        (c) => c.residentId === resident.id && c.status !== "ended",
      )
    : undefined;
  const maintenance = bedId
    ? state.maintenanceRequests.filter(
        (m) =>
          m.apartmentId === ctx?.apartment?.id &&
          ["submitted", "under_review", "assigned", "in_progress"].includes(m.status),
      )
    : [];
  const pay = resident ? paymentStatusForResident(state, resident.id) : null;

  const title = (() => {
    if (!ctx) return "—";
    const apt = ctx.apartment?.code ?? "—";
    const room = ctx.room?.code;
    const bed = ctx.bed.code;
    // Single rooms reuse the same code for room and bed (e.g. A14-1).
    if (room && room !== bed) return `${apt} · ${room} · ${bed}`;
    if (room) return `${apt} · ${room}`;
    return `${apt} · ${bed}`;
  })();

  const handleCreate = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!bedId) return;
      if (form.endDate < form.startDate) {
        toast.error(t(locale, "Data fine non valida", "Invalid end date"));
        return;
      }
      const ok = createReservation({
        bedId,
        startDate: form.startDate,
        endDate: form.endDate,
        status: form.status,
      });
      if (!ok) {
        toast.error(
          t(
            locale,
            "Sovrapposizione con prenotazione esistente",
            "Overlaps with an existing reservation",
          ),
        );
        return;
      }
      toast.success(t(locale, "Prenotazione creata", "Reservation created"));
    },
    [bedId, createReservation, form, locale],
  );

  if (!open || !ctx || !bedId) return null;

  const dateLocale = locale === "it" ? it : enUS;
  const sortedReservations = [...ctx.reservations].sort((a, b) =>
    a.startDate.localeCompare(b.startDate),
  );
  const activeReservations = sortedReservations.filter(
    (r) => r.status === "confirmed" || r.status === "pending",
  );

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={title}
      description={t(
        locale,
        "Dettaglio posto e azioni operative",
        "Bed detail and operational actions",
      )}
      widthClass="w-[min(92vw,72rem)]"
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:items-start">
      <div className="space-y-4">
        {ctx.room ? (
          <RoomTypeGallery key={ctx.room.type} roomType={ctx.room.type} locale={locale} />
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge value={ctx.bed.status} />
          {ctx.room ? (
            <Badge variant="outline">
              {ctx.room.type === "single"
                ? t(locale, "Singola", "Single")
                : t(locale, "Doppia", "Twin")}
            </Badge>
          ) : null}
          {ctx.room ? (
            <span className="text-xs text-[var(--muted)]">
              {formatEuro(ctx.room.monthlyRent, locale)}
              {t(locale, "/mese", "/mo")}
            </span>
          ) : null}
        </div>

        {ctx.apartment ? (
          <p className="text-sm text-[var(--muted)]">
            {ctx.apartment.label} · {t(locale, "Piano", "Floor")} {ctx.apartment.floor}
          </p>
        ) : null}
      </div>

      <div className="space-y-3">
        <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
          <h3 className="text-sm font-semibold text-[var(--foreground)]">
            {t(locale, "Residente attuale", "Current resident")}
          </h3>
          {resident ? (
            <div className="mt-2 space-y-2 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-3 text-sm">
              <div className="font-medium text-[var(--foreground)]">
                {resident.firstName} {resident.lastName}
              </div>
              <div className="text-xs text-[var(--muted)]">{resident.email}</div>
              <ul className="space-y-0.5 text-xs text-[var(--foreground)]">
                <li>
                  {t(locale, "Check-in", "Move-in")}:{" "}
                  {format(parseISO(resident.moveIn), "d MMM yyyy", { locale: dateLocale })}
                </li>
                <li>
                  {t(locale, "Check-out", "Move-out")}:{" "}
                  {format(parseISO(resident.moveOut), "d MMM yyyy", { locale: dateLocale })}
                </li>
                {pay && pay !== "none" ? (
                  <li className="flex items-center gap-2">
                    {t(locale, "Pagamenti", "Payments")}: <StatusBadge value={pay} />
                  </li>
                ) : null}
              </ul>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button asChild size="sm" variant="outline">
                  <Link href="/manage/residents">{t(locale, "Apri residente", "View resident")}</Link>
                </Button>
                {contract ? (
                  <Button asChild size="sm" variant="outline">
                    <Link href="/manage/contracts">
                      {t(locale, "Contratto", "Contract")}
                    </Link>
                  </Button>
                ) : null}
                <Button asChild size="sm" variant="outline">
                  <Link href="/manage/payments">
                    {t(locale, "Pagamenti", "Payments")}
                  </Link>
                </Button>
                <Button asChild size="sm" variant="outline">
                  <Link href="/manage/operations">
                    {t(locale, "Manutenzione", "Maintenance")}
                  </Link>
                </Button>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-sm text-[var(--muted)]">
              {t(locale, "Nessun residente assegnato", "No resident assigned")}
            </p>
          )}
        </section>

        <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
          <h3 className="text-sm font-semibold text-[var(--foreground)]">
            {t(locale, "Prenotazioni", "Reservations")}
          </h3>
          {sortedReservations.length === 0 ? (
            <p className="mt-2 text-sm text-[var(--muted)]">
              {t(locale, "Nessuna prenotazione", "No reservations")}
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {sortedReservations.map((r) => (
                <li
                  key={r.id}
                  className="rounded-md border border-[var(--border)] px-3 py-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge value={r.status} />
                    <span className="text-[var(--muted)]">
                      {format(parseISO(r.createdAt), "d MMM", { locale: dateLocale })}
                    </span>
                  </div>
                  <p className="mt-1 text-[var(--foreground)]">
                    {reservationLabel(locale, r, state)}
                  </p>
                  {(r.status === "confirmed" || r.status === "pending") && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {r.applicantId ? (
                        <Button asChild size="sm" variant="outline" className="h-7">
                          <Link href="/manage/applications">
                            {t(locale, "Candidato", "Applicant")}
                          </Link>
                        </Button>
                      ) : null}
                      <Button asChild size="sm" variant="outline" className="h-7">
                        <Link href="/manage/operations">
                          {t(locale, "Check-in", "Check-in")}
                        </Link>
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-[var(--danger)]"
                        onClick={() => {
                          const ok = cancelReservation(r.id);
                          if (ok) {
                            toast.success(
                              t(locale, "Prenotazione annullata", "Reservation cancelled"),
                            );
                          }
                        }}
                      >
                        {t(locale, "Annulla", "Cancel")}
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {maintenance.length > 0 ? (
          <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
            <h3 className="text-sm font-semibold text-[var(--foreground)]">
              {t(locale, "Manutenzioni collegate", "Linked maintenance")}
            </h3>
            <ul className="mt-2 space-y-1 text-xs">
              {maintenance.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-2">
                  <span>{m.title}</span>
                  <StatusBadge value={m.status} />
                </li>
              ))}
            </ul>
            <Button asChild size="sm" variant="outline" className="mt-2">
              <Link href="/manage/operations">
                {t(locale, "Apri operazioni", "Open operations")}
              </Link>
            </Button>
          </section>
        ) : null}

        {ctx.bed.status === "available" || activeReservations.length === 0 ? (
          <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
            <h3 className="text-sm font-semibold text-[var(--foreground)]">
              {t(locale, "Assegna candidato", "Assign applicant")}
            </h3>
            <div className="mt-2 flex gap-2">
              <select
                className={selectClass}
                value={assignAppId}
                onChange={(e) => setAssignAppId(e.target.value)}
              >
                <option value="">
                  {t(locale, "Seleziona candidatura…", "Select application…")}
                </option>
                {assignableApps.map((a) => {
                  const person = state.applicants.find((p) => p.id === a.applicantId);
                  return (
                    <option key={a.id} value={a.id}>
                      {person
                        ? `${person.firstName} ${person.lastName}`
                        : a.id}{" "}
                      · {a.preferredRoomType}
                    </option>
                  );
                })}
              </select>
              <Button
                size="sm"
                disabled={!assignAppId}
                onClick={() => {
                  if (!assignAppId) return;
                  const ok = assignBedToApplication(assignAppId, bedId);
                  if (!ok) {
                    toast.error(
                      t(
                        locale,
                        "Assegnazione non possibile",
                        "Assignment not possible",
                      ),
                    );
                    return;
                  }
                  toast.success(t(locale, "Posto assegnato", "Bed assigned"));
                  setAssignAppId("");
                }}
              >
                {t(locale, "Assegna", "Assign")}
              </Button>
            </div>
          </section>
        ) : null}

        <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
          <h3 className="text-sm font-semibold text-[var(--foreground)]">
            {t(locale, "Nuova prenotazione", "New reservation")}
          </h3>
          <form onSubmit={handleCreate} className="mt-2 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 text-xs">
                <span className="text-[var(--muted)]">{t(locale, "Inizio", "Start")}</span>
                <Input
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[var(--muted)]">{t(locale, "Fine", "End")}</span>
                <Input
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                />
              </label>
            </div>
            <label className="block space-y-1 text-xs">
              <span className="text-[var(--muted)]">{t(locale, "Stato", "Status")}</span>
              <select
                className={selectClass}
                value={form.status}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    status: e.target.value as "pending" | "confirmed",
                  }))
                }
              >
                <option value="confirmed">{t(locale, "Confermata", "Confirmed")}</option>
                <option value="pending">{t(locale, "In attesa", "Pending")}</option>
              </select>
            </label>
            <Button type="submit" size="sm" className="w-full">
              {t(locale, "Crea prenotazione", "Create reservation")}
            </Button>
          </form>
        </section>

        <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
          <h3 className="text-sm font-semibold text-[var(--foreground)]">
            {t(locale, "Manutenzione posto", "Bed maintenance")}
          </h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {ctx.bed.status !== "maintenance" ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const ok = setBedMaintenance(bedId, true);
                  if (!ok) {
                    toast.error(
                      t(
                        locale,
                        "Impossibile bloccare un posto occupato",
                        "Cannot block an occupied bed",
                      ),
                    );
                    return;
                  }
                  toast.success(
                    t(locale, "Posto in manutenzione", "Bed marked maintenance"),
                  );
                }}
              >
                {t(locale, "Blocca per manutenzione", "Block for maintenance")}
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => {
                  setBedMaintenance(bedId, false);
                  toast.success(
                    t(locale, "Posto di nuovo disponibile", "Bed marked available"),
                  );
                }}
              >
                {t(locale, "Segna come disponibile", "Mark available")}
              </Button>
            )}
          </div>
        </section>
      </div>
      </div>
    </Drawer>
  );
}
