"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  differenceInCalendarDays,
  format,
  parseISO,
} from "date-fns";
import { enUS, it } from "date-fns/locale";
import { Download, ExternalLink, FileText, Search } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/manage/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { Textarea } from "@/components/ui/textarea";
import { buildContractPdf, contractFile } from "@/lib/contract-file";
import { getBedContext, stayExtensionSlot } from "@/lib/selectors";
import type { Contract, DocumentRecord, Locale, ResidenceState } from "@/lib/types";
import { formatEuro } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";
import { DEMO_TODAY } from "@/lib/demo-clock";
import { stayChangeTypeLabel } from "@/lib/i18n/enum-labels";
import { documentTypeLabel } from "@/lib/document-types";

function t(locale: Locale, itText: string, enText: string) {
  return locale === "it" ? itText : enText;
}

function contractStatusLabel(locale: Locale, status: Contract["status"]) {
  const map: Record<Contract["status"], { it: string; en: string }> = {
    draft: { it: "Bozza", en: "Draft" },
    active: { it: "Attivo", en: "Active" },
    ending_soon: { it: "In scadenza", en: "Ending soon" },
    ended: { it: "Terminato", en: "Ended" },
    renewal_requested: { it: "Rinnovo richiesto", en: "Renewal requested" },
  };
  return map[status][locale];
}

function residentName(state: ResidenceState, residentId?: string) {
  if (!residentId) return "—";
  const r = state.residents.find((x) => x.id === residentId);
  return r ? `${r.firstName} ${r.lastName}` : residentId;
}

function bedShort(state: ResidenceState, bedId: string) {
  const ctx = getBedContext(state, bedId);
  if (!ctx?.bed) return "—";
  return `${ctx.apartment?.code ?? "—"} · ${ctx.room?.code ?? "—"}`;
}

function buildContractPreviewHtml(
  locale: Locale,
  state: ResidenceState,
  contract: Contract,
): string {
  const resident = state.residents.find((r) => r.id === contract.residentId);
  const ctx = getBedContext(state, contract.bedId);
  const doc = state.documents.find(
    (d) =>
      d.category === "contract" &&
      d.ownerType === "resident" &&
      d.ownerId === contract.residentId,
  );
  if (doc?.previewBody) {
    return `<p>${doc.previewBody.replace(/\n/g, "<br/>")}</p>`;
  }

  const name = resident ? `${resident.firstName} ${resident.lastName}` : contract.residentId;
  const apt = ctx?.apartment?.code ?? "—";
  const room = ctx?.room?.code ?? "—";
  const bed = ctx?.bed?.code ?? "—";

  if (locale === "it") {
    return `<article>
<h1 style="font-size:1rem;margin:0 0 0.5rem">Contratto di locazione</h1>
<p style="margin:0 0 0.75rem;color:#57534e;font-size:0.875rem">Via Marconi — A Student Place · ${state.property.operator}</p>
<p><strong>Locatario:</strong> ${name}</p>
<p><strong>Alloggio:</strong> ${apt} · camera ${room} · posto letto ${bed}</p>
<p><strong>Periodo:</strong> ${contract.startDate} – ${contract.endDate}</p>
<p><strong>Canone mensile:</strong> ${formatEuro(contract.monthlyRent, "it")}</p>
<p><strong>Deposito cauzionale:</strong> ${formatEuro(contract.deposit, "it")}</p>
<p style="margin-top:1rem;font-size:0.8rem;color:#78716c">ID contratto: ${contract.id}</p>
</article>`;
  }

  return `<article>
<h1 style="font-size:1rem;margin:0 0 0.5rem">Lease agreement</h1>
<p style="margin:0 0 0.75rem;color:#57534e;font-size:0.875rem">Via Marconi — A Student Place · ${state.property.operator}</p>
<p><strong>Tenant:</strong> ${name}</p>
<p><strong>Unit:</strong> ${apt} · room ${room} · bed ${bed}</p>
<p><strong>Term:</strong> ${contract.startDate} – ${contract.endDate}</p>
<p><strong>Monthly rent:</strong> ${formatEuro(contract.monthlyRent, "en")}</p>
<p><strong>Security deposit:</strong> ${formatEuro(contract.deposit, "en")}</p>
<p style="margin-top:1rem;font-size:0.8rem;color:#78716c">Contract ID: ${contract.id}</p>
</article>`;
}

function DocumentReviewRow({
  doc,
  locale,
  applicantName,
  onReview,
}: {
  doc: DocumentRecord;
  locale: Locale;
  applicantName?: string;
  onReview: (id: string, status: "approved" | "rejected", notes?: string) => void;
}) {
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectNotes, setRejectNotes] = useState("");

  const dateLocale = locale === "it" ? it : enUS;

  return (
    <li className="rounded-md border border-[var(--border)] p-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="font-medium">{doc.title}</div>
          <div className="text-xs text-[var(--muted)]">
            {doc.fileName}
            {applicantName ? ` · ${applicantName}` : null}
          </div>
          <div className="mt-1 text-[11px] text-[var(--muted)]">
            {format(parseISO(doc.uploadedAt), "d MMM yyyy", { locale: dateLocale })}
          </div>
        </div>
        <StatusBadge value={doc.reviewStatus} />
      </div>
      {rejectOpen ? (
        <div className="mt-2 space-y-2">
          <Textarea
            rows={2}
            placeholder={t(locale, "Motivo rifiuto (opzionale)", "Rejection reason (optional)")}
            value={rejectNotes}
            onChange={(e) => setRejectNotes(e.target.value)}
          />
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setRejectOpen(false)}
            >
              {t(locale, "Annulla", "Cancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="danger"
              onClick={() => {
                onReview(doc.id, "rejected", rejectNotes.trim() || undefined);
                setRejectOpen(false);
                setRejectNotes("");
              }}
            >
              {t(locale, "Conferma rifiuto", "Confirm reject")}
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={() => onReview(doc.id, "approved")}>
            {t(locale, "Approva", "Approve")}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setRejectOpen(true)}
          >
            {t(locale, "Rifiuta", "Reject")}
          </Button>
        </div>
      )}
    </li>
  );
}

export default function ContractsPage() {
  return (
    <Suspense fallback={null}>
      <ContractsView />
    </Suspense>
  );
}

function ContractsView() {
  const locale = useResidenceStore((s) => s.locale);
  const state = useResidenceStore();
  const reviewDocument = useResidenceStore((s) => s.reviewDocument);
  const reviewStayChangeRequest = useResidenceStore((s) => s.reviewStayChangeRequest);
  const stayChangeRequests = useResidenceStore((s) => s.stayChangeRequests);

  const contractParam = useSearchParams().get("contract");
  const [selectedContractId, setSelectedContractId] = useState<string | null>(
    state.contracts.find((c) => c.id === contractParam)?.id ?? state.contracts[0]?.id ?? null,
  );

  const today = DEMO_TODAY;
  const dateLocale = locale === "it" ? it : enUS;

  const [search, setSearch] = useState("");

  const contractsSorted = useMemo(
    () =>
      [...state.contracts].sort((a, b) =>
        a.endDate.localeCompare(b.endDate),
      ),
    [state.contracts],
  );

  const expiring = useMemo(
    () =>
      contractsSorted.filter((c) => {
        if (c.status === "ended") return false;
        const end = parseISO(c.endDate);
        const days = differenceInCalendarDays(end, today);
        return days >= 0 && days <= 60;
      }),
    [contractsSorted, today],
  );

  const renewals = useMemo(
    () => contractsSorted.filter((c) => c.renewalRequested),
    [contractsSorted],
  );

  const pendingDocs = useMemo(
    () =>
      state.documents.filter((d) =>
        ["pending", "submitted", "under_review"].includes(d.reviewStatus),
      ),
    [state.documents],
  );

  const missingDocApps = useMemo(
    () =>
      state.applications.filter(
        (a) =>
          a.missingDocuments.length > 0 &&
          a.status !== "rejected" &&
          a.status !== "withdrawn",
      ),
    [state.applications],
  );

  // Search by resident (or applicant, for contracts not yet in use) name and by room / bed code.
  const visibleContracts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contractsSorted;
    return contractsSorted.filter((c) => {
      const ctx = getBedContext(state, c.bedId);
      const applicant = state.applicants.find((a) => a.id === c.applicantId);
      const text = [
        residentName(state, c.residentId),
        applicant ? `${applicant.firstName} ${applicant.lastName}` : "",
        ctx?.apartment?.code,
        ctx?.room?.code,
        ctx?.bed.code,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return text.includes(q);
    });
  }, [contractsSorted, search, state]);

  const selectedContract = useMemo(
    () => state.contracts.find((c) => c.id === selectedContractId) ?? null,
    [state.contracts, selectedContractId],
  );

  const previewHtml = useMemo(() => {
    if (!selectedContract) return "";
    return buildContractPreviewHtml(locale, state, selectedContract);
  }, [locale, state, selectedContract]);

  // The contract as an attached PDF: generated from the record, opened or saved on demand.
  const attachment = useMemo(() => {
    if (!selectedContract) return null;
    const file = contractFile(state, selectedContract, locale);
    return { file, bytes: buildContractPdf(file) };
  }, [locale, state, selectedContract]);

  function openAttachment(download: boolean) {
    if (!attachment) return;
    const blob = new Blob([attachment.bytes as BlobPart], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    if (download) {
      const link = document.createElement("a");
      link.href = url;
      link.download = attachment.file.fileName;
      link.click();
    } else {
      window.open(url, "_blank", "noopener");
    }
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  function handleReview(id: string, status: "approved" | "rejected", notes?: string) {
    reviewDocument(id, status, notes);
    toast.success(
      status === "approved"
        ? t(locale, "Documento approvato", "Document approved")
        : t(locale, "Documento rifiutato", "Document rejected"),
    );
  }

  function applicantLabel(applicantId: string) {
    const a = state.applicants.find((x) => x.id === applicantId);
    return a ? `${a.firstName} ${a.lastName}` : applicantId;
  }

  return (
    <>
      <PageHeader
        title={t(locale, "Contratti & documenti", "Contracts & documents")}
        description={t(
          locale,
          "Contratti attivi, scadenze e coda revisione documenti",
          "Active contracts, expirations, and document review queue",
        )}
        crumbs={[
          { label: "Residence OS", href: "/" },
          { label: t(locale, "Gestione", "Manage"), href: "/manage" },
          { label: t(locale, "Contratti", "Contracts") },
        ]}
      />

      <div className="space-y-4 p-4 md:p-6">
        {expiring.length > 0 ? (
          <section className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)]/30">
            <div className="border-b border-[var(--border)] px-3 py-2">
              <h2 className="text-sm font-semibold">
                {t(locale, "Scadenze imminenti", "Upcoming expirations")}
              </h2>
              <p className="text-xs text-[var(--muted)]">
                {t(locale, "Entro 60 giorni", "Within 60 days")}
              </p>
            </div>
            <ul className="divide-y divide-[var(--border)]">
              {expiring.map((c) => {
                const days = differenceInCalendarDays(parseISO(c.endDate), today);
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-muted)]"
                      onClick={() => setSelectedContractId(c.id)}
                    >
                      <span>
                        <span className="font-medium">{residentName(state, c.residentId)}</span>
                        <span className="ml-2 text-xs text-[var(--muted)]">
                          {format(parseISO(c.endDate), "d MMM yyyy", { locale: dateLocale })}
                        </span>
                      </span>
                      <Badge variant="warning">
                        {days} {t(locale, "gg", "d")}
                      </Badge>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="min-w-0 overflow-hidden rounded-lg border border-[var(--border)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-3 py-2">
              <h2 className="text-sm font-semibold">{t(locale, "Contratti", "Contracts")}</h2>
              <div className="relative w-full sm:w-auto">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[var(--muted)]" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t(locale, "Cerca nome o camera…", "Search name or room…")}
                  aria-label={t(locale, "Cerca contratti", "Search contracts")}
                  className="h-9 w-full rounded-md border sm:w-56 border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 text-sm text-[var(--foreground)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                />
              </div>
            </div>
            {/* Only the table scrolls sideways; the title and search stay put. */}
            <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-[11px] uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="sticky left-0 z-[1] bg-[var(--surface-muted)] shadow-[inset_-1px_0_0_var(--border)] px-3 py-2 font-medium">{t(locale, "Residente", "Resident")}</th>
                  <th className="px-3 py-2 font-medium">{t(locale, "Alloggio", "Unit")}</th>
                  <th className="px-3 py-2 font-medium">{t(locale, "Periodo", "Period")}</th>
                  <th className="px-3 py-2 font-medium">{t(locale, "Canone", "Rent")}</th>
                  <th className="px-3 py-2 font-medium">{t(locale, "Stato", "Status")}</th>
                </tr>
              </thead>
              <tbody>
                {visibleContracts.map((c) => (
                  <tr
                    key={c.id}
                    // Opaque row colours: the pinned name cell inherits them.
                    className={`cursor-pointer border-b border-[var(--border)] hover:bg-[var(--surface-muted)] ${
                      selectedContractId === c.id
                        ? "bg-[color-mix(in_srgb,var(--accent-soft)_40%,var(--background))]"
                        : "bg-[var(--background)]"
                    }`}
                    onClick={() => setSelectedContractId(c.id)}
                  >
                    <td className="sticky left-0 z-[1] bg-inherit shadow-[inset_-1px_0_0_var(--border)] px-3 py-2.5 font-medium">
                      {residentName(state, c.residentId)}
                      {c.renewalRequested ? (
                        <Badge variant="warning" className="ml-1.5 text-[10px]">
                          {t(locale, "rinnovo", "renewal")}
                        </Badge>
                      ) : null}
                    </td>
                    <td className="px-3 py-2.5 text-xs">{bedShort(state, c.bedId)}</td>
                    <td className="px-3 py-2.5 text-xs text-[var(--muted)]">
                      {format(parseISO(c.startDate), "d MMM yy", { locale: dateLocale })}
                      {" – "}
                      {format(parseISO(c.endDate), "d MMM yy", { locale: dateLocale })}
                    </td>
                    <td className="px-3 py-2.5 tabular-nums">{formatEuro(c.monthlyRent, locale)}</td>
                    <td className="px-3 py-2.5">
                      <StatusBadge value={contractStatusLabel(locale, c.status)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
            {visibleContracts.length === 0 ? (
              <p className="p-4 text-sm text-[var(--muted)]">
                {t(locale, "Nessun contratto trovato.", "No contracts found.")}
              </p>
            ) : null}
          </div>

          <aside className="rounded-lg border border-[var(--border)]">
            <div className="border-b border-[var(--border)] px-3 py-2">
              <h2 className="text-sm font-semibold">
                {t(locale, "Anteprima contratto", "Contract preview")}
              </h2>
              <p className="text-xs text-[var(--muted)]">
                {t(
                  locale,
                  "Anteprima contratto",
                  "Contract preview",
                )}
              </p>
            </div>
            <div className="max-h-[min(70vh,520px)] overflow-y-auto p-4 text-sm leading-relaxed text-[var(--foreground)] [&_article]:space-y-2">
              {selectedContract ? (
                <div dangerouslySetInnerHTML={{ __html: previewHtml }} />
              ) : (
                <p className="text-[var(--muted)]">
                  {t(locale, "Seleziona un contratto", "Select a contract")}
                </p>
              )}
            </div>
            {attachment ? (
              <div className="border-t border-[var(--border)] p-3">
                <div className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted)]">
                  {t(locale, "File allegato", "Attached file")}
                </div>
                <div className="mt-2 flex items-center gap-3 rounded-md border border-[var(--border)] px-3 py-2.5">
                  <FileText className="h-5 w-5 shrink-0 text-[var(--accent)]" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{attachment.file.fileName}</div>
                    <div className="text-[11px] text-[var(--muted)]">
                      PDF · {(attachment.bytes.length / 1024).toFixed(1)} KB
                    </div>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => openAttachment(false)}>
                    <ExternalLink className="mr-1 h-3.5 w-3.5" />
                    {t(locale, "Apri", "Open")}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => openAttachment(true)}>
                    <Download className="mr-1 h-3.5 w-3.5" />
                    {t(locale, "Scarica", "Download")}
                  </Button>
                </div>
              </div>
            ) : null}
          </aside>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-lg border border-[var(--border)]">
            <div className="border-b border-[var(--border)] px-3 py-2">
              <h2 className="text-sm font-semibold">
                {t(locale, "Coda revisione documenti", "Document review queue")}
              </h2>
              <p className="text-xs text-[var(--muted)]">
                {pendingDocs.length} {t(locale, "in attesa", "pending")}
              </p>
            </div>
            <ul className="max-h-80 space-y-2 overflow-y-auto p-3">
              {pendingDocs.length === 0 ? (
                <li className="text-sm text-[var(--muted)]">
                  {t(locale, "Nessun documento in coda", "Queue empty")}
                </li>
              ) : (
                pendingDocs.map((doc) => {
                  const ownerName =
                    doc.ownerType === "applicant"
                      ? applicantLabel(doc.ownerId)
                      : doc.ownerType === "resident"
                        ? residentName(state, doc.ownerId)
                        : undefined;
                  return (
                    <DocumentReviewRow
                      key={doc.id}
                      doc={doc}
                      locale={locale}
                      applicantName={ownerName}
                      onReview={handleReview}
                    />
                  );
                })
              )}
            </ul>
          </section>

          <div className="space-y-4">
            <section className="rounded-lg border border-[var(--border)]">
              <div className="border-b border-[var(--border)] px-3 py-2">
                <h2 className="text-sm font-semibold">
                  {t(locale, "Documenti mancanti (candidature)", "Missing documents (applications)")}
                </h2>
              </div>
              <ul className="max-h-48 divide-y divide-[var(--border)] overflow-y-auto">
                {missingDocApps.length === 0 ? (
                  <li className="p-3 text-sm text-[var(--muted)]">
                    {t(locale, "Nessuna lacuna registrata", "No gaps recorded")}
                  </li>
                ) : (
                  missingDocApps.map((app) => (
                    <li key={app.id} className="px-3 py-2.5 text-sm">
                      <div className="font-medium">{applicantLabel(app.applicantId)}</div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {app.missingDocuments.map((d) => (
                          <Badge key={d} variant="warning">
                            {documentTypeLabel(locale, d)}
                          </Badge>
                        ))}
                      </div>
                    </li>
                  ))
                )}
              </ul>
            </section>

            <section className="rounded-lg border border-[var(--border)]">
              <div className="border-b border-[var(--border)] px-3 py-2">
                <h2 className="text-sm font-semibold">
                  {t(locale, "Rinnovi e partenze", "Renewals & departures")}
                </h2>
              </div>
              <ul className="divide-y divide-[var(--border)]">
                {stayChangeRequests.length === 0 && renewals.length === 0 ? (
                  <li className="p-3 text-sm text-[var(--muted)]">
                    {t(locale, "Nessuna richiesta attiva", "No active requests")}
                  </li>
                ) : null}
                {stayChangeRequests.map((item) => (
                  <li key={item.id} className="space-y-2 px-3 py-2.5 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-medium">
                          {residentName(state, item.residentId)} · {stayChangeTypeLabel(locale, item.type)}
                        </div>
                        <div className="text-xs text-[var(--muted)]">
                          {format(parseISO(item.proposedDate), "d MMM yyyy", {
                            locale: dateLocale,
                          })}
                        </div>
                      </div>
                      <StatusBadge value={item.status} />
                    </div>
                    {item.status === "pending" ? (
                      <div className="space-y-2">
                        <p className="text-xs text-[var(--muted)]">
                          {item.type === "extension"
                            ? stayExtensionSlot(state, item.residentId, item.proposedDate) ===
                              "conflict"
                              ? t(
                                  locale,
                                  "Il posto letto non è libero fino alla data proposta.",
                                  "The bed is not free through the proposed date.",
                                )
                              : t(
                                  locale,
                                  "Il posto letto attuale risulta libero fino alla data proposta.",
                                  "The current bed is free through the proposed date.",
                                )
                            : t(
                                locale,
                                "La partenza aggiorna la data di fine soggiorno.",
                                "Departure updates the stay end date.",
                              )}
                        </p>
                        <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => {
                            const ok = reviewStayChangeRequest(item.id, "approved");
                            if (ok) {
                              toast.success(
                                t(locale, "Richiesta approvata", "Request approved"),
                              );
                            } else {
                              toast.error(
                                t(
                                  locale,
                                  "Impossibile approvare: il letto non è libero",
                                  "Cannot approve: the bed is not free",
                                ),
                              );
                            }
                          }}
                        >
                          {t(locale, "Approva", "Approve")}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            reviewStayChangeRequest(item.id, "rejected");
                            toast.success(
                              t(locale, "Richiesta rifiutata", "Request declined"),
                            );
                          }}
                        >
                          {t(locale, "Rifiuta", "Reject")}
                        </Button>
                        </div>
                      </div>
                    ) : null}
                  </li>
                ))}
                {renewals
                  .filter(
                    (c) =>
                      !stayChangeRequests.some(
                        (s) => s.contractId === c.id && s.status === "pending",
                      ),
                  )
                  .map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-muted)]"
                        onClick={() => setSelectedContractId(c.id)}
                      >
                        <span className="font-medium">
                          {residentName(state, c.residentId)}
                        </span>
                        <span className="text-xs text-[var(--muted)]">
                          {format(parseISO(c.endDate), "d MMM yyyy", {
                            locale: dateLocale,
                          })}
                        </span>
                      </button>
                    </li>
                  ))}
              </ul>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}