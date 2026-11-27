"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { Check, MoreHorizontal, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { RoomTypeCompactThumb } from "@/components/media/room-type-media";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  applicationStatusLabel,
  findAvailableBeds,
  getBedContext,
  suggestBedsForApplication,
} from "@/lib/selectors";
import type {
  Application,
  ApplicationStatus,
  Locale,
  ResidenceState,
} from "@/lib/types";
import { APPLICATION_PIPELINE } from "@/lib/types";
import { cn, formatEuro } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";
import { localizeContent } from "@/lib/i18n/content";
import { paymentTypeLabel } from "@/lib/i18n/enum-labels";
import { DocumentChecklist } from "@/components/manage/applications/document-status";
import { getApplicationDocChecklist, summarizeDocChecklist } from "@/lib/applicant";

const selectClass =
  "flex h-8 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--foreground)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]";

const ALL_STATUSES: ApplicationStatus[] = [
  ...APPLICATION_PIPELINE,
  "rejected",
  "withdrawn",
];

type WorkflowActionId =
  | "send_offer"
  | "approve_docs"
  | "verify_deposit"
  | "confirm_contract"
  | "check_in"
  | "reminder";

type WorkflowAction = {
  id: WorkflowActionId;
  labelIt: string;
  labelEn: string;
};

function t(locale: Locale, itText: string, enText: string) {
  return locale === "it" ? itText : enText;
}

function applicantFor(state: ResidenceState, application: Application) {
  return state.applicants.find((a) => a.id === application.applicantId);
}

function bedLabel(state: ResidenceState, bedId?: string) {
  if (!bedId) return "—";
  const ctx = getBedContext(state, bedId);
  if (!ctx?.bed) return bedId;
  const apt = ctx.apartment?.code ?? "";
  return apt ? `${apt} · ${ctx.bed.code}` : ctx.bed.code;
}

function roomTypeLabel(locale: Locale, type: "single" | "twin") {
  return type === "single"
    ? t(locale, "Singola", "Single")
    : t(locale, "Doppia", "Twin");
}

function initials(firstName: string, lastName: string) {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

/** Staff actions valid for the current stage — mirrors store guards. */
function resolveWorkflowActions(opts: {
  status: ApplicationStatus;
  hasAssignedBed: boolean;
  hasPendingDocs: boolean;
  hasMissingDocs: boolean;
}): { primary: WorkflowAction | null; secondary: WorkflowAction[]; overflow: WorkflowAction[] } {
  const catalog: Record<WorkflowActionId, WorkflowAction> = {
    send_offer: {
      id: "send_offer",
      labelIt: "Invia offerta",
      labelEn: "Send offer",
    },
    approve_docs: {
      id: "approve_docs",
      labelIt: "Approva documenti",
      labelEn: "Approve documents",
    },
    verify_deposit: {
      id: "verify_deposit",
      labelIt: "Verifica deposito",
      labelEn: "Verify deposit",
    },
    confirm_contract: {
      id: "confirm_contract",
      labelIt: "Conferma contratto",
      labelEn: "Confirm contract",
    },
    check_in: {
      id: "check_in",
      labelIt: "Completa check-in",
      labelEn: "Complete check-in",
    },
    reminder: {
      id: "reminder",
      labelIt: "Promemoria documenti",
      labelEn: "Document reminder",
    },
  };

  const available = new Set<WorkflowActionId>();

  if (
    opts.hasAssignedBed &&
    (opts.status === "new_inquiry" ||
      opts.status === "availability_review" ||
      opts.status === "offer_sent")
  ) {
    available.add("send_offer");
  }
  if (
    opts.hasPendingDocs &&
    (opts.status === "offer_accepted" || opts.status === "documents_pending")
  ) {
    available.add("approve_docs");
  }
  if (
    opts.hasMissingDocs &&
    (opts.status === "offer_accepted" ||
      opts.status === "documents_pending" ||
      opts.status === "offer_sent")
  ) {
    available.add("reminder");
  }
  if (opts.status === "deposit_pending") {
    available.add("verify_deposit");
  }
  if (opts.status === "contract_ready") {
    available.add("confirm_contract");
  }
  if (opts.status === "confirmed" && opts.hasAssignedBed) {
    available.add("check_in");
  }

  const preferredPrimary: WorkflowActionId[] = [
    "send_offer",
    "approve_docs",
    "verify_deposit",
    "confirm_contract",
    "check_in",
    "reminder",
  ];

  let primary: WorkflowAction | null = null;
  for (const id of preferredPrimary) {
    if (available.has(id)) {
      primary = catalog[id];
      available.delete(id);
      break;
    }
  }

  const remaining = preferredPrimary
    .filter((id) => available.has(id))
    .map((id) => catalog[id]);

  return {
    primary,
    secondary: remaining.slice(0, 1),
    overflow: remaining.slice(1),
  };
}

function FieldRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="contents">
      <dt className="text-[var(--muted)]">{label}</dt>
      <dd className="min-w-0 text-[var(--foreground)]">{children}</dd>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
      {children}
    </h3>
  );
}

function PipelineStepper({
  status,
  locale,
}: {
  status: ApplicationStatus;
  locale: Locale;
}) {
  const terminal = status === "rejected" || status === "withdrawn";
  const activeIndex = APPLICATION_PIPELINE.indexOf(status);

  return (
    <div className="overflow-x-auto">
      <ol className="flex min-w-max items-center gap-0.5 py-0.5" aria-label={t(locale, "Pipeline", "Pipeline")}>
        {APPLICATION_PIPELINE.map((step, index) => {
          const done = !terminal && activeIndex >= 0 && index < activeIndex;
          const current = !terminal && index === activeIndex;
          const label = applicationStatusLabel(step, locale);
          return (
            <li key={step} className="flex items-center gap-0.5">
              {index > 0 ? (
                <span
                  className={cn(
                    "mx-0.5 h-px w-3 sm:w-4",
                    done || current ? "bg-[var(--accent)]" : "bg-[var(--border)]",
                  )}
                  aria-hidden
                />
              ) : null}
              <span
                title={label}
                className={cn(
                  "inline-flex max-w-[7.5rem] items-center gap-1 truncate rounded-md px-1.5 py-0.5 text-[10px] font-medium",
                  current &&
                    "bg-[var(--accent-soft)] text-[var(--accent)] ring-1 ring-[var(--accent)]/25",
                  done && "text-[var(--accent)]",
                  !done && !current && "text-[var(--muted)]",
                  terminal && "text-[var(--muted)] opacity-50",
                )}
              >
                {done ? <Check className="h-3 w-3 shrink-0" aria-hidden /> : null}
                <span className="truncate">{label}</span>
              </span>
            </li>
          );
        })}
        {terminal ? (
          <li className="ml-2">
            <StatusBadge value={applicationStatusLabel(status, locale)} />
          </li>
        ) : null}
      </ol>
    </div>
  );
}

function OverflowMenu({
  locale,
  actions,
  onAction,
}: {
  locale: Locale;
  actions: WorkflowAction[];
  onAction: (id: WorkflowActionId) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  if (actions.length === 0) return null;

  return (
    <div className="relative" ref={ref}>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
      >
        <MoreHorizontal className="h-4 w-4" />
        <span className="sr-only">{t(locale, "Altre azioni", "More actions")}</span>
      </Button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-1 min-w-[12rem] rounded-md border border-[var(--border)] bg-[var(--surface)] py-1 shadow-md"
        >
          {actions.map((action) => (
            <button
              key={action.id}
              type="button"
              role="menuitem"
              className="flex w-full px-3 py-1.5 text-left text-xs text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
              onClick={() => {
                setOpen(false);
                onAction(action.id);
              }}
            >
              {t(locale, action.labelIt, action.labelEn)}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function ApplicationDetailDrawer({
  applicationId,
  open,
  onClose,
  locale,
}: {
  applicationId: string | null;
  open: boolean;
  onClose: () => void;
  locale: Locale;
}) {
  const state = useResidenceStore();
  const updateApplicationStatus = useResidenceStore((s) => s.updateApplicationStatus);
  const assignBedToApplication = useResidenceStore((s) => s.assignBedToApplication);
  const sendOffer = useResidenceStore((s) => s.sendOffer);
  const verifyDepositForApplication = useResidenceStore((s) => s.verifyDepositForApplication);
  const completeCheckIn = useResidenceStore((s) => s.completeCheckIn);
  const confirmDemoContract = useResidenceStore((s) => s.confirmDemoContract);
  const sendDocumentReminder = useResidenceStore((s) => s.sendDocumentReminder);
  const approveApplicantDocuments = useResidenceStore((s) => s.approveApplicantDocuments);

  const application = state.applications.find((a) => a.id === applicationId);
  const applicant = application ? applicantFor(state, application) : undefined;

  const [pickBedOverride, setPickBedOverride] = useState<string | null>(null);
  const pickBedId = pickBedOverride ?? application?.assignedBedId ?? "";
  const setPickBedId = (id: string) => setPickBedOverride(id);

  const availableBeds = useMemo(() => {
    if (!application) return [];
    return findAvailableBeds(state, {
      startDate: application.preferredMoveIn,
      endDate: application.preferredMoveOut,
      roomType: application.preferredRoomType,
    });
  }, [state, application]);

  const suggestedBeds = useMemo(() => {
    if (!applicationId) return [];
    return suggestBedsForApplication(state, applicationId);
  }, [state, applicationId]);

  const relatedPayments = useMemo(() => {
    if (!applicant) return [];
    return state.payments.filter((p) => p.applicantId === applicant.id);
  }, [state.payments, applicant]);

  const applicantDocs = useMemo(() => {
    if (!applicant) return [];
    return state.documents.filter(
      (d) => d.ownerType === "applicant" && d.ownerId === applicant.id,
    );
  }, [state.documents, applicant]);

  const docChecklist = useMemo(
    () => (application ? getApplicationDocChecklist(state, application) : []),
    // `state` is the whole store object; only documents and the application feed the checklist.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.documents, application],
  );
  const docSummary = summarizeDocChecklist(docChecklist);

  const hasPendingDocs = applicantDocs.some(
    (d) =>
      d.reviewStatus === "under_review" ||
      d.reviewStatus === "submitted" ||
      d.reviewStatus === "pending",
  );

  const workflow = useMemo(() => {
    if (!application) {
      return { primary: null, secondary: [] as WorkflowAction[], overflow: [] as WorkflowAction[] };
    }
    return resolveWorkflowActions({
      status: application.status,
      hasAssignedBed: Boolean(application.assignedBedId),
      hasPendingDocs,
      hasMissingDocs: application.missingDocuments.length > 0,
    });
  }, [application, hasPendingDocs]);

  if (!application || !applicant) {
    return (
      <Drawer
        open={open}
        onClose={onClose}
        title={t(locale, "Candidatura", "Application")}
        widthClass="w-[min(96vw,80rem)]"
      >
        <p className="text-sm text-[var(--muted)]">
          {t(locale, "Record non trovato", "Record not found")}
        </p>
      </Drawer>
    );
  }

  const dateLocale = locale === "it" ? it : enUS;
  const title = `${applicant.firstName} ${applicant.lastName}`;
  const roomTypeForMedia =
    (pickBedId ? getBedContext(state, pickBedId)?.room?.type : undefined) ??
    application.preferredRoomType;

  function handleStatusChange(status: ApplicationStatus) {
    updateApplicationStatus(application!.id, status);
    toast.success(t(locale, "Stato aggiornato", "Status updated"));
  }

  function handleAssignBed() {
    if (!pickBedId) {
      toast.error(t(locale, "Seleziona un posto letto", "Select a bed"));
      return;
    }
    const ok = assignBedToApplication(application!.id, pickBedId);
    if (ok) toast.success(t(locale, "Posto letto assegnato", "Bed assigned"));
    else toast.error(t(locale, "Conflitto sulla disponibilità", "Availability conflict"));
  }

  function handleSendOffer() {
    const ok = sendOffer(application!.id);
    if (ok) toast.success(t(locale, "Offerta inviata", "Offer sent"));
    else toast.error(t(locale, "Assegna un letto prima", "Assign a bed first"));
  }

  function handleVerifyDeposit() {
    verifyDepositForApplication(application!.id);
    toast.success(t(locale, "Deposito verificato", "Deposit verified"));
  }

  function handleCheckIn() {
    const ok = completeCheckIn(application!.id);
    if (ok) toast.success(t(locale, "Check-in completato", "Check-in completed"));
    else toast.error(t(locale, "Impossibile completare il check-in", "Cannot complete check-in"));
  }

  function handleConfirmContract() {
    const ok = confirmDemoContract(application!.id);
    if (ok) toast.success(t(locale, "Contratto confermato", "Contract confirmed"));
    else toast.error(t(locale, "Il contratto non è ancora pronto", "Contract is not ready yet"));
  }

  function handleReminder() {
    const ok = sendDocumentReminder(application!.id);
    if (ok) toast.success(t(locale, "Promemoria inviato", "Reminder sent"));
    else toast.error(t(locale, "Nessun documento mancante", "No missing documents"));
  }

  function handleApproveDocs() {
    const count = approveApplicantDocuments(applicant!.id);
    if (count > 0) toast.success(t(locale, "Documenti approvati", "Documents approved"));
    else toast.error(t(locale, "Nessun documento in revisione", "No documents in review"));
  }

  function runWorkflowAction(id: WorkflowActionId) {
    switch (id) {
      case "send_offer":
        handleSendOffer();
        break;
      case "approve_docs":
        handleApproveDocs();
        break;
      case "verify_deposit":
        handleVerifyDeposit();
        break;
      case "confirm_contract":
        handleConfirmContract();
        break;
      case "check_in":
        handleCheckIn();
        break;
      case "reminder":
        handleReminder();
        break;
    }
  }

  const profileLabel =
    applicant.profileType === "student"
      ? t(locale, "Studente", "Student")
      : t(locale, "Professionista", "Professional");
  const languageLabel =
    applicant.preferredLanguage === "it" ? "Italiano" : "English";

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={title}
      hideHeader
      widthClass="h-[min(90vh,820px)] w-[min(98vw,80rem)]"
      bodyClassName="flex min-h-0 flex-1 flex-col overflow-hidden p-0"
    >
      <header className="shrink-0 border-b border-[var(--border)] px-4 py-3 sm:px-5">
        <div className="flex items-start gap-3">
          <Avatar className="mt-0.5 h-10 w-10">
            <AvatarFallback className="text-sm font-semibold text-[var(--foreground)]">
              {initials(applicant.firstName, applicant.lastName)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold text-[var(--foreground)]">
                  {title}
                </h2>
                <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                  {profileLabel}
                  <span className="mx-1.5 text-[var(--border)]">·</span>
                  {applicant.nationality}
                  <span className="mx-1.5 text-[var(--border)]">·</span>
                  {languageLabel}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <StatusBadge value={applicationStatusLabel(application.status, locale)} />
                <Button size="icon" variant="ghost" className="shrink-0" onClick={onClose}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="mt-2.5">
              <PipelineStepper status={application.status} locale={locale} />
            </div>
          </div>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[minmax(0,3fr)_minmax(300px,2fr)] md:overflow-hidden">
        {/* Left — information */}
        <div className="min-h-0 border-b border-[var(--border)] px-4 py-4 sm:px-5 md:overflow-y-auto md:border-b-0 md:border-r">
          <div className="space-y-0 divide-y divide-[var(--border)]">
            <section className="space-y-2.5 pb-4">
              <SectionTitle>{t(locale, "Contatti", "Contact")}</SectionTitle>
              <dl className="grid grid-cols-[minmax(6rem,max-content)_minmax(0,1fr)] items-baseline gap-x-6 gap-y-2.5 text-sm">
                <FieldRow label="Email">{applicant.email}</FieldRow>
                <FieldRow label={t(locale, "Telefono", "Phone")}>{applicant.phone}</FieldRow>
                {applicant.university ? (
                  <FieldRow label={t(locale, "Università", "University")}>
                    {applicant.university}
                  </FieldRow>
                ) : null}
              </dl>
            </section>

            <section className="space-y-2.5 py-4">
              <SectionTitle>{t(locale, "Alloggio", "Accommodation")}</SectionTitle>
              <div className="flex gap-3">
                <RoomTypeCompactThumb roomType={roomTypeForMedia} locale={locale} />
                <dl className="min-w-0 flex-1 grid grid-cols-[minmax(6rem,max-content)_minmax(0,1fr)] items-baseline gap-x-6 gap-y-2.5 text-sm">
                  <FieldRow label={t(locale, "Tipo camera", "Room type")}>
                    {roomTypeLabel(locale, application.preferredRoomType)}
                  </FieldRow>
                  <FieldRow label={t(locale, "Check-in", "Check-in")}>
                    {format(parseISO(application.preferredMoveIn), "d MMM yyyy", {
                      locale: dateLocale,
                    })}
                  </FieldRow>
                  <FieldRow label={t(locale, "Check-out", "Check-out")}>
                    {format(parseISO(application.preferredMoveOut), "d MMM yyyy", {
                      locale: dateLocale,
                    })}
                  </FieldRow>
                  <FieldRow label={t(locale, "Letto assegnato", "Assigned bed")}>
                    {bedLabel(state, application.assignedBedId)}
                  </FieldRow>
                </dl>
              </div>
            </section>

            <section className="space-y-2.5 py-4">
              <div className="flex items-center justify-between gap-3">
                <SectionTitle>{t(locale, "Documenti", "Documents")}</SectionTitle>
                <span className="text-xs text-[var(--muted)]">
                  {docSummary.total === 0
                    ? ""
                    : docSummary.missing === 0
                      ? t(locale, "Completi", "Complete")
                      : t(
                          locale,
                          `${docSummary.missing} su ${docSummary.total} mancanti`,
                          `${docSummary.missing} of ${docSummary.total} missing`,
                        )}
                </span>
              </div>
              <DocumentChecklist items={docChecklist} locale={locale} />
            </section>

            {(application.notes || applicant.notes) && (
              <section className="space-y-2.5 py-4">
                <SectionTitle>Note</SectionTitle>
                <p className="text-sm leading-relaxed text-[var(--foreground)]">
                  {application.notes || applicant.notes}
                </p>
              </section>
            )}

            {relatedPayments.length > 0 ? (
              <section className="space-y-2.5 py-4">
                <SectionTitle>
                  {t(locale, "Pagamenti collegati", "Related payments")}
                </SectionTitle>
                <ul className="space-y-1.5 text-sm">
                  {relatedPayments.map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center justify-between gap-2 py-1"
                    >
                      <span>
                        {paymentTypeLabel(locale, p.type)} · {formatEuro(p.amount, locale)}
                      </span>
                      <StatusBadge value={p.status} />
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <section className="space-y-2.5 pt-4">
              <SectionTitle>{t(locale, "Attività", "Activity")}</SectionTitle>
              <ol className="relative space-y-0 border-l border-[var(--border)] pl-3.5">
                {[...application.timeline].reverse().map((ev) => (
                  <li key={ev.id} className="relative pb-3 last:pb-0">
                    <span
                      className="absolute -left-[0.97rem] top-1.5 h-1.5 w-1.5 rounded-full bg-[var(--border)] ring-2 ring-[var(--surface)]"
                      aria-hidden
                    />
                    <div className="text-sm font-medium text-[var(--foreground)]">
                      {localizeContent(locale, ev.label)}
                    </div>
                    <div className="text-[11px] text-[var(--muted)]">
                      {localizeContent(locale, ev.actor)}
                      <span className="mx-1">·</span>
                      {format(parseISO(ev.at), "d MMM yyyy HH:mm", {
                        locale: dateLocale,
                      })}
                    </div>
                    {ev.detail ? (
                      <div className="mt-0.5 text-[11px] text-[var(--muted)]">
                        {localizeContent(locale, ev.detail)}
                      </div>
                    ) : null}
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>

        {/* Right — management */}
        <aside className="order-first flex min-h-0 flex-col border-b border-[var(--border)] bg-[var(--surface-muted)]/35 px-4 py-4 sm:px-5 md:order-none md:overflow-y-auto md:border-b-0">
          <div className="space-y-4">
            <div>
              <SectionTitle>{t(locale, "Gestione", "Management")}</SectionTitle>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] text-[var(--muted)]">
                {t(locale, "Stato", "Status")}
              </span>
              <select
                className={selectClass}
                value={application.status}
                onChange={(e) => handleStatusChange(e.target.value as ApplicationStatus)}
              >
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {applicationStatusLabel(s, locale)}
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-1.5">
              <span className="text-[11px] text-[var(--muted)]">
                {t(locale, "Posto letto", "Bed")}
              </span>
              <select
                className={selectClass}
                value={pickBedId}
                onChange={(e) => setPickBedId(e.target.value)}
              >
                <option value="">—</option>
                {availableBeds.map((bed) => (
                  <option key={bed.id} value={bed.id}>
                    {bedLabel(state, bed.id)}
                  </option>
                ))}
                {application.assignedBedId &&
                !availableBeds.some((b) => b.id === application.assignedBedId) ? (
                  <option value={application.assignedBedId}>
                    {bedLabel(state, application.assignedBedId)}
                  </option>
                ) : null}
              </select>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={handleAssignBed}
              >
                {t(locale, "Assegna letto", "Assign bed")}
              </Button>
            </div>

            {suggestedBeds.length > 0 ? (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--foreground)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                  {t(locale, "Suggerimenti AI", "AI suggestions")}
                </div>
                <ul className="space-y-1">
                  {suggestedBeds.map((bed) => {
                    const ctx = getBedContext(state, bed.id);
                    const selected = pickBedId === bed.id;
                    const apt = ctx?.apartment?.code ?? "—";
                    const floor =
                      ctx?.apartment != null
                        ? t(locale, `Piano ${ctx.apartment.floor}`, `Floor ${ctx.apartment.floor}`)
                        : null;
                    const type = ctx?.room
                      ? roomTypeLabel(locale, ctx.room.type)
                      : null;
                    const availability = ctx?.bed
                      ? t(
                          locale,
                          ctx.bed.status === "available" ? "Disponibile" : "Riservabile",
                          ctx.bed.status === "available" ? "Available" : "Assignable",
                        )
                      : null;
                    return (
                      <li key={bed.id}>
                        <button
                          type="button"
                          onClick={() => setPickBedId(bed.id)}
                          aria-pressed={selected}
                          className={cn(
                            "flex w-full items-start justify-between gap-2 rounded-md border px-2.5 py-2 text-left transition-colors",
                            selected
                              ? "border-[var(--accent)] bg-[var(--accent-soft)]/60"
                              : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]/40",
                          )}
                        >
                          <div className="min-w-0">
                            <div className="truncate text-xs font-medium text-[var(--foreground)]">
                              {apt} · {bed.code}
                            </div>
                            <div className="mt-0.5 truncate text-[10px] text-[var(--muted)]">
                              {[floor, type, availability].filter(Boolean).join(" · ")}
                            </div>
                          </div>
                          {selected ? (
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            <div className="space-y-2 border-t border-[var(--border)] pt-3">
              {workflow.primary ? (
                <Button
                  type="button"
                  size="sm"
                  className="w-full"
                  onClick={() => runWorkflowAction(workflow.primary!.id)}
                >
                  {t(locale, workflow.primary.labelIt, workflow.primary.labelEn)}
                </Button>
              ) : (
                <p className="text-[11px] text-[var(--muted)]">
                  {t(
                    locale,
                    "Nessuna azione primaria per questo stato",
                    "No primary action for this stage",
                  )}
                </p>
              )}
              <div className="flex items-center gap-1.5">
                {workflow.secondary.map((action) => (
                  <Button
                    key={action.id}
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="flex-1"
                    onClick={() => runWorkflowAction(action.id)}
                  >
                    {t(locale, action.labelIt, action.labelEn)}
                  </Button>
                ))}
                <OverflowMenu
                  locale={locale}
                  actions={workflow.overflow}
                  onAction={runWorkflowAction}
                />
              </div>
            </div>
          </div>
        </aside>
      </div>
    </Drawer>
  );
}
