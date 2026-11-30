"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { Search } from "lucide-react";
import { PageHeader } from "@/components/manage/page-header";
import {
  ResidentDetailDrawer,
  bedLocation,
  contractForResident,
  openMaintenanceCount,
  paymentStatusLabel,
  residentStatusLabel,
  t,
} from "@/components/manage/residents/resident-detail-drawer";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { paymentStatusForResident } from "@/lib/selectors";
import { NEW_ITEM_CLASS, useUnreadTargets } from "@/hooks/use-unread-targets";
import { cn } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";
import { DEMO_TODAY } from "@/lib/demo-clock";

function ResidentsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const locale = useResidenceStore((s) => s.locale);
  const state = useResidenceStore();

  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const dateLocale = locale === "it" ? it : enUS;
  const today = DEMO_TODAY;

  const { isNew, seen } = useUnreadTargets("/manage/residents");

  const openResident = useCallback(
    (id: string) => {
      seen(id);
      setSelectedId(id);
      router.replace(`/manage/residents?id=${id}`, { scroll: false });
    },
    [router, seen],
  );

  const closeResident = useCallback(() => {
    setSelectedId(null);
    router.replace("/manage/residents", { scroll: false });
  }, [router]);

  const urlId = searchParams.get("id");
  const selectedFromUrl =
    urlId && state.residents.some((r) => r.id === urlId) ? urlId : null;
  const effectiveSelectedId = selectedId ?? selectedFromUrl;

  // Arriving by link (e.g. from a task) also counts as having seen the item.
  useEffect(() => {
    if (effectiveSelectedId) seen(effectiveSelectedId);
  }, [effectiveSelectedId, seen]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.residents]
      .filter((r) => {
        if (!q) return true;
        const loc = bedLocation(state, r.bedId);
        const hay = [
          r.firstName,
          r.lastName,
          r.email,
          loc.apartment,
          loc.room,
        ]
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => a.lastName.localeCompare(b.lastName));
  }, [state, search]);

  return (
    <>
      <PageHeader
        title={t(locale, "Residenti", "Residents")}
        description={t(
          locale,
          "Rubrica residenti con dettaglio operativo",
          "Resident directory with operational detail",
        )}
        crumbs={[
          { label: "Residence OS", href: "/" },
          { label: t(locale, "Gestione", "Manage"), href: "/manage" },
          { label: t(locale, "Residenti", "Residents") },
        ]}
      />

      <div className="space-y-4 p-4 md:p-6">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[var(--muted)]" />
          <Input
            className="pl-8"
            placeholder={t(locale, "Cerca nome, appartamento, email…", "Search name, apartment, email…")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-[11px] uppercase tracking-wide text-[var(--muted)]">
              <tr>
                <th className="sticky left-0 z-[1] bg-[var(--surface-muted)] shadow-[inset_-1px_0_0_var(--border)] px-3 py-2 font-medium">{t(locale, "Nome", "Name")}</th>
                <th className="px-3 py-2 font-medium">{t(locale, "Appartamento", "Apartment")}</th>
                <th className="px-3 py-2 font-medium">{t(locale, "Camera", "Room")}</th>
                <th className="px-3 py-2 font-medium">{t(locale, "Contratto", "Contract dates")}</th>
                <th className="px-3 py-2 font-medium">{t(locale, "Pagamenti", "Payment status")}</th>
                <th className="px-3 py-2 font-medium">{t(locale, "Manutenzione", "Open requests")}</th>
                <th className="px-3 py-2 font-medium">{t(locale, "Residenza", "Residency status")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((resident) => {
                const loc = bedLocation(state, resident.bedId);
                const contract = contractForResident(state, resident.id);
                const payStatus = paymentStatusForResident(state, resident.id);
                const openMaint = openMaintenanceCount(state, resident.id);
                const start = contract?.startDate ?? resident.moveIn;
                const end = contract?.endDate ?? resident.moveOut;

                return (
                  <tr
                    key={resident.id}
                    className={cn(
                      "cursor-pointer border-b border-[var(--border)]",
                      // Opaque row colours: the pinned name cell inherits them.
                      isNew(resident.id)
                        ? NEW_ITEM_CLASS
                        : "bg-[var(--background)] hover:bg-[var(--surface-muted)]",
                    )}
                    onClick={() => openResident(resident.id)}
                  >
                    <td className="sticky left-0 z-[1] bg-inherit shadow-[inset_-1px_0_0_var(--border)] px-3 py-2.5 font-medium">
                      {resident.firstName} {resident.lastName}
                    </td>
                    <td className="px-3 py-2.5">{loc.apartment}</td>
                    <td className="px-3 py-2.5">{loc.room}</td>
                    <td className="px-3 py-2.5 text-xs text-[var(--muted)]">
                      {format(parseISO(start), "d MMM yy", { locale: dateLocale })}
                      {" – "}
                      {format(parseISO(end), "d MMM yy", { locale: dateLocale })}
                      {contract && differenceInCalendarDays(parseISO(contract.endDate), today) <= 60 ? (
                        <Badge variant="warning" className="ml-1.5">
                          {t(locale, "in scadenza", "expiring")}
                        </Badge>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge value={paymentStatusLabel(locale, payStatus)} />
                    </td>
                    <td className="px-3 py-2.5 tabular-nums">
                      {openMaint > 0 ? (
                        <Badge variant="warning">{openMaint}</Badge>
                      ) : (
                        <span className="text-[var(--muted)]">0</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge value={residentStatusLabel(locale, resident.status)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 ? (
            <p className="p-4 text-center text-sm text-[var(--muted)]">
              {t(locale, "Nessun residente trovato", "No residents found")}
            </p>
          ) : null}
        </div>
      </div>

      <ResidentDetailDrawer
        key={effectiveSelectedId ?? "closed"}
        residentId={effectiveSelectedId}
        open={effectiveSelectedId !== null}
        onClose={closeResident}
        locale={locale}
      />
    </>
  );
}

export default function ResidentsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[var(--muted)]">Loading…</div>}>
      <ResidentsPageContent />
    </Suspense>
  );
}