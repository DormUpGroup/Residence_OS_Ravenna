"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { Check, Lightbulb, MoreHorizontal, X } from "lucide-react";
import { toast } from "sonner";
import { RoomTypeCompactThumb } from "@/components/media/room-type-media";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { BedDrawer } from "@/components/manage/occupancy/bed-drawer";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { buildContractPdf, documentFile } from "@/lib/contract-file";
import { unreadDocumentIds } from "@/lib/nav-unread";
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
  DocumentRecord,
  PaymentStatus,
  Locale,
  ResidenceState,
} from "@/lib/types";
import { APPLICATION_PIPELINE } from "@/lib/types";
import { cn, formatEuro } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";
import { localizeContent } from "@/lib/i18n/content";
import { paymentTypeLabel, stayReasonLabel } from "@/lib/i18n/enum-labels";
import { DocumentChecklist } from "@/components/manage/applications/document-status";
import { BedDots } from "@/components/manage/bed-dots";
import { getApplicationDocChecklist, summarizeDocChecklist } from "@/lib/applicant";
import { roomTypeLabel } from "@/lib/i18n/enum-labels";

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
  | "reminder"
  | "offer_reminder"
  | "payment_reminder"
  | "mark_received";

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

function initials(firstName: string, lastName: string) {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

/** Staff actions valid for the current stage — mirrors store guards. */
function resolveWorkflowActions(opts: {
  status: ApplicationStatus;
  hasAssignedBed: boolean;
  hasPendingDocs: boolean;
  hasMissingDocs: boolean;
  /** Status of the applicant's deposit payment, when one exists. */
  depositStatus?: PaymentStatus;
}): {
  primary: WorkflowAction | null;
  secondary: WorkflowAction[];
  overflow: WorkflowAction[];
  /** Shown when the next move belongs to the applicant, so staff know to wait. */
  hint: { it: string; en: string } | null;
} {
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
    offer_reminder: {
      id: "offer_reminder",
      labelIt: "Promemoria offerta",
      labelEn: "Offer reminder",
    },
    payment_reminder: {
      id: "payment_reminder",
      labelIt: "Promemoria pagamento",
      labelEn: "Payment reminder",
    },
    mark_received: {
      id: "mark_received",
      labelIt: "Segna deposito ricevuto",
      labelEn: "Mark deposit received",
    },
  };

  const available = new Set<WorkflowActionId>();

  if (
    opts.hasAssignedBed &&
    (opts.status === "new_inquiry" || opts.status === "availability_review")
  ) {
    available.add("send_offer");
  }
  if (
    opts.hasPendingDocs &&
    (opts.status === "offer_accepted" || opts.status === "documents_pending")
  ) {
    available.add("approve_docs");
  }
  // Documents are requested only after the applicant accepted the offer.
  if (
    opts.hasMissingDocs &&
    (opts.status === "offer_accepted" || opts.status === "documents_pending")
  ) {
    available.add("reminder");
  }
  if (opts.status === "offer_sent") {
    available.add("offer_reminder");
  }
  if (opts.status === "deposit_pending") {
    // Verify only against an attached receipt; otherwise remind, or record that the money arrived.
    if (opts.depositStatus === "proof_submitted") {
      available.add("verify_deposit");
    } else {
      available.add("payment_reminder");
      available.add("mark_received");
    }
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
    "offer_reminder",
    "payment_reminder",
    "mark_received",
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

  // When the next step is the applicant's, say so instead of offering unrelated actions.
  const waiting: Partial<Record<ApplicationStatus, { it: string; en: string }>> = {
    offer_sent: {
      it: "Offerta inviata: attendi la risposta del candidato. Puoi solo ricordargli l'offerta.",
      en: "Offer sent: wait for the applicant's reply. You can only remind them about the offer.",
    },
    offer_accepted: {
      it: "Offerta accettata: attendi il caricamento dei documenti.",
      en: "Offer accepted: waiting for the applicant to upload documents.",
    },
    documents_pending: {
      it: "In attesa dei documenti del candidato.",
      en: "Waiting for the applicant's documents.",
    },
    deposit_pending: {
      it: "In attesa del deposito: verifica solo con la ricevuta allegata, altrimenti invia un promemoria.",
      en: "Waiting for the deposit: verify only once a receipt is attached, otherwise send a reminder.",
    },
    contract_ready: {
      it: "In attesa della firma del contratto da parte del candidato.",
      en: "Waiting for the applicant to sign the contract.",
    },
  };
  const waitingOnApplicant =
    opts.status === "offer_sent" ||
    opts.status === "deposit_pending" ||
    opts.status === "contract_ready" ||
    !primary;

  return {
    primary,
    secondary: remaining.slice(0, 1),
    overflow: remaining.slice(1),
    hint: waitingOnApplicant ? (waiting[opts.status] ?? null) : null,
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
  const changeStatusManually = useResidenceStore((s) => s.changeApplicationStatusManually);
  const rollbackStatus = useResidenceStore((s) => s.rollbackApplicationStatus);
  const activeStaff = useResidenceStore((s) => s.activeStaff);
  // A manual stage move waits here for confirmation (or a revert of the last one).
  const [statusDialog, setStatusDialog] = useState<
    { kind: "change"; to: ApplicationStatus } | { kind: "revert" } | null
  >(null);
  const assignBedToApplication = useResidenceStore((s) => s.assignBedToApplication);
  const requestBedChange = useResidenceStore((s) => s.requestBedChange);
  const sendOffer = useResidenceStore((s) => s.sendOffer);
  const verifyDepositForApplication = useResidenceStore((s) => s.verifyDepositForApplication);
  const sendPaymentReminder = useResidenceStore((s) => s.sendPaymentReminder);
  const markDocumentSeen = useResidenceStore((s) => s.markDocumentSeen);
  // Room/bed data of the assigned bed, opened from the Accommodation section.
  const [bedDetailId, setBedDetailId] = useState<string | null>(null);
  const [depositDialog, setDepositDialog] = useState<"verify" | "received" | null>(null);
  const completeCheckIn = useResidenceStore((s) => s.completeCheckIn);
  const confirmDemoContract = useResidenceStore((s) => s.confirmDemoContract);
  const sendDocumentReminder = useResidenceStore((s) => s.sendDocumentReminder);
  const sendOfferReminder = useResidenceStore((s) => s.sendOfferReminder);
  const approveApplicantDocuments = useResidenceStore((s) => s.approveApplicantDocuments);

  const application = state.applications.find((a) => a.id === applicationId);
  const applicant = application ? applicantFor(state, application) : undefined;

  const [pickBedOverride, setPickBedOverride] = useState<string | null>(null);
  const pickBedId = pickBedOverride ?? application?.assignedBedId ?? "";
  const setPickBedId = (id: string) => setPickBedOverride(id);

  // After the offer the bed is fixed unless the applicant agrees to a proposed change.
  const bedLocked = application
    ? Boolean(application.assignedBedId) &&
      ["offer_sent", "offer_accepted", "documents_pending", "deposit_pending", "contract_ready", "confirmed"].includes(
        application.status,
      )
    : false;
  const pendingBedChange = state.bedChangeRequests.find(
    (r) => r.applicationId === applicationId && r.status === "pending",
  );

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

  // One card per apartment (those holding a suggested bed); its dots are the apartment's beds.
  const suggestedApartments = useMemo(() => {
    const roomIds = new Set(suggestedBeds.map((x) => x.roomId));
    const apartmentIds = new Set(
      state.rooms.filter((r) => roomIds.has(r.id)).map((r) => r.apartmentId),
    );
    return state.apartments.filter((a) => apartmentIds.has(a.id));
  }, [suggestedBeds, state.rooms, state.apartments]);
  const availableBedIds = useMemo(() => new Set(availableBeds.map((x) => x.id)), [availableBeds]);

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
    () => (application ? getApplicationDocChecklist(state.documents, application) : []),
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
      return {
        primary: null,
        secondary: [] as WorkflowAction[],
        overflow: [] as WorkflowAction[],
        hint: null,
      };
    }
    return resolveWorkflowActions({
      status: application.status,
      hasAssignedBed: Boolean(application.assignedBedId),
      hasPendingDocs,
      hasMissingDocs: application.missingDocuments.length > 0,
      depositStatus: state.payments.find(
        (p) => p.applicantId === application.applicantId && p.type === "deposit",
      )?.status,
    });
  }, [application, hasPendingDocs, state.payments]);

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

  const newDocIds = unreadDocumentIds(state.notifications);

  // Opening a document clears its "new" marker and shows the file (generated PDF) in a new tab.
  function openDocument(doc: DocumentRecord) {
    markDocumentSeen(doc.id);
    const file = documentFile(doc, title, locale);
    const blob = new Blob([buildContractPdf(file) as BlobPart], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener");
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  const lastEvent = application.timeline[application.timeline.length - 1];
  const canRevert = Boolean(
    lastEvent?.manual && lastEvent.fromStatus && lastEvent.toStatus === application.status,
  );

  function confirmStatusDialog() {
    if (!statusDialog) return;
    if (statusDialog.kind === "change") {
      changeStatusManually(application!.id, statusDialog.to);
      toast.success(t(locale, "Stato aggiornato manualmente", "Status changed manually"));
    } else {
      rollbackStatus(application!.id);
      toast.success(t(locale, "Cambio annullato", "Change reverted"));
    }
    setStatusDialog(null);
  }

  function handleAssignBed() {
    if (!pickBedId) {
      toast.error(t(locale, "Seleziona un posto letto", "Select a bed"));
      return;
    }
    if (bedLocked) {
      const ok = requestBedChange(application!.id, pickBedId);
      if (ok) {
        toast.success(t(locale, "Proposta inviata al candidato", "Request sent to the applicant"));
        setPickBedOverride(null);
      } else toast.error(t(locale, "Proposta non possibile", "Request not possible"));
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

  function handleVerifyDeposit(received: boolean) {
    const ok = verifyDepositForApplication(application!.id, { received });
    if (ok) toast.success(t(locale, "Deposito verificato", "Deposit verified"));
    else toast.error(t(locale, "Serve una ricevuta allegata", "A receipt must be attached first"));
  }

  function handlePaymentReminder() {
    const deposit = state.payments.find(
      (p) => p.applicantId === application!.applicantId && p.type === "deposit",
    );
    if (deposit && sendPaymentReminder(deposit.id)) {
      toast.success(t(locale, "Promemoria inviato", "Reminder sent"));
    } else toast.error(t(locale, "Nessun pagamento in attesa", "No payment is waiting"));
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

  function handleOfferReminder() {
    const ok = sendOfferReminder(application!.id);
    if (ok) toast.success(t(locale, "Promemoria inviato", "Reminder sent"));
    else toast.error(t(locale, "L'offerta non è in attesa", "The offer is not awaiting a reply"));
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
        setDepositDialog("verify");
        break;
      case "mark_received":
        setDepositDialog("received");
        break;
      case "payment_reminder":
        handlePaymentReminder();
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
      case "offer_reminder":
        handleOfferReminder();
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

      <div className="grid min-h-0 flex-1 grid-cols-1 content-start overflow-y-auto md:grid-cols-[minmax(0,3fr)_minmax(300px,2fr)] md:content-stretch md:overflow-hidden">
        {/* Left — information */}
        <div className="border-b border-[var(--border)] px-4 py-4 sm:px-5 md:min-h-0 md:overflow-y-auto md:border-b-0 md:border-r">
          <div className="space-y-0 divide-y divide-[var(--border)]">
            <section className="space-y-2.5 pb-4">
              <SectionTitle>{t(locale, "Contatti", "Contact")}</SectionTitle>
              <dl className="grid grid-cols-[minmax(6rem,max-content)_minmax(0,1fr)] items-baseline gap-x-6 gap-y-2.5 text-sm">
                <FieldRow label="Email">{applicant.email}</FieldRow>
                <FieldRow label={t(locale, "Telefono", "Phone")}>{applicant.phone}</FieldRow>
                {applicant.stayReason ? (
                  <FieldRow label={t(locale, "Motivo del soggiorno", "Reason for the stay")}>
                    {stayReasonLabel(locale, applicant.stayReason, applicant.stayReasonNote)}
                  </FieldRow>
                ) : null}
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
                    {application.assignedBedId ? (
                      <button
                        type="button"
                        onClick={() => setBedDetailId(application.assignedBedId!)}
                        className="font-medium text-[var(--accent)] underline-offset-2 hover:underline"
                        title={t(locale, "Apri i dati della camera", "Open room details")}
                      >
                        {bedLabel(state, application.assignedBedId)}
                      </button>
                    ) : (
                      "—"
                    )}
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
              <DocumentChecklist
                items={docChecklist}
                locale={locale}
                onOpenDocument={openDocument}
                isNewDocument={(id) => newDocIds.has(id)}
              />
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
        <aside className="order-first flex flex-col border-b border-[var(--border)] bg-[var(--surface-muted)]/35 px-4 py-4 sm:px-5 md:order-none md:min-h-0 md:overflow-y-auto md:border-b-0">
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
                onChange={(e) =>
                  e.target.value !== application.status &&
                  setStatusDialog({ kind: "change", to: e.target.value as ApplicationStatus })
                }
              >
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {applicationStatusLabel(s, locale)}
                  </option>
                ))}
              </select>
              <span className="block text-[10px] text-[var(--muted)]">
                {t(
                  locale,
                  "Cambio manuale: viene registrato a tuo nome.",
                  "Manual change: recorded under your name.",
                )}
              </span>
              {canRevert && lastEvent?.fromStatus ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => setStatusDialog({ kind: "revert" })}
                >
                  {t(locale, "Annulla: torna a ", "Revert to ")}
                  {applicationStatusLabel(lastEvent.fromStatus, locale)}
                </Button>
              ) : null}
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
                disabled={
                  bedLocked && (Boolean(pendingBedChange) || pickBedId === application.assignedBedId)
                }
                onClick={handleAssignBed}
              >
                {bedLocked
                  ? t(locale, "Proponi un altro letto", "Propose another bed")
                  : t(locale, "Assegna letto", "Assign bed")}
              </Button>
              {bedLocked ? (
                <p className="text-[11px] text-[var(--muted)]">
                  {pendingBedChange
                    ? t(
                        locale,
                        `In attesa di risposta del candidato: ${bedLabel(state, pendingBedChange.toBedId)}`,
                        `Waiting for the applicant's reply: ${bedLabel(state, pendingBedChange.toBedId)}`,
                      )
                    : t(
                        locale,
                        "Offerta inviata: il letto cambia solo se il candidato accetta.",
                        "Offer sent: the bed changes only if the applicant agrees.",
                      )}
                </p>
              ) : null}
            </div>

            {suggestedBeds.length > 0 ? (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--foreground)]">
                  <Lightbulb className="h-3.5 w-3.5 text-[var(--accent)]" />
                  {t(locale, "Suggerimenti", "Suggestions")}
                </div>
                <ul className="grid grid-cols-2 gap-2">
                  {suggestedApartments.map((apartment) => {
                    const apartmentRooms = state.rooms.filter((r) => r.apartmentId === apartment.id);
                    const roomBeds = state.beds.filter((x) =>
                      apartmentRooms.some((r) => r.id === x.roomId),
                    );
                    const selectedHere = roomBeds.some((x) => x.id === pickBedId);
                    const firstPickable = roomBeds.find((x) => availableBedIds.has(x.id));
                    return (
                      <li key={apartment.id}>
                        <div
                          onClick={() => firstPickable && !selectedHere && setPickBedId(firstPickable.id)}
                          className={cn(
                            "flex h-full w-full items-start justify-between gap-2 rounded-md border p-3 text-left transition-colors",
                            selectedHere
                              ? "border-[var(--accent)] bg-[var(--accent-soft)]/60"
                              : "cursor-pointer border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]/40",
                          )}
                        >
                          <div className="min-w-0">
                            <div className="truncate text-xs font-medium text-[var(--foreground)]">
                              {apartment.code}
                            </div>
                            <div className="mt-1 text-[10px] leading-snug text-[var(--muted)]">
                              {[
                                t(locale, `Piano ${apartment.floor}`, `Floor ${apartment.floor}`),
                                [...new Set(apartmentRooms.map((r) => roomTypeLabel(locale, r.type)))].join(
                                  ", ",
                                ),
                              ].join(" · ")}
                            </div>
                            <div
                              className="mt-2"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <BedDots
                                apartment={apartment}
                                beds={roomBeds}
                                highlightBedId={selectedHere ? pickBedId : undefined}
                                selectableBedIds={availableBedIds}
                                onSelect={setPickBedId}
                              />
                            </div>
                          </div>
                          {selectedHere ? (
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                          ) : null}
                        </div>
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
              ) : workflow.hint ? null : (
                <p className="text-[11px] text-[var(--muted)]">
                  {t(
                    locale,
                    "Nessuna azione primaria per questo stato",
                    "No primary action for this stage",
                  )}
                </p>
              )}
              {workflow.hint ? (
                <p className="rounded-md bg-[var(--surface-muted)] px-2.5 py-2 text-[11px] text-[var(--muted)]">
                  {t(locale, workflow.hint.it, workflow.hint.en)}
                </p>
              ) : null}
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
      <ConfirmDialog
        open={depositDialog !== null}
        title={
          depositDialog === "received"
            ? t(locale, "Segnare il deposito come ricevuto?", "Mark the deposit as received?")
            : t(locale, "Verificare il deposito?", "Verify the deposit?")
        }
        confirmLabel={t(locale, "Conferma", "Confirm")}
        cancelLabel={t(locale, "Annulla", "Cancel")}
        onConfirm={() => {
          handleVerifyDeposit(depositDialog === "received");
          setDepositDialog(null);
        }}
        onCancel={() => setDepositDialog(null)}
      >
        <p>
          {depositDialog === "received"
            ? t(
                locale,
                "Nessuna ricevuta allegata: confermi che i fondi sono arrivati sul conto. La candidatura passa a «Contratto pronto».",
                "No receipt is attached: you confirm the money reached the account. The application moves to \u201cContract ready\u201d.",
              )
            : t(
                locale,
                "Confermi di aver controllato la ricevuta bancaria allegata. La candidatura passa a «Contratto pronto».",
                "You confirm you checked the attached bank receipt. The application moves to \u201cContract ready\u201d.",
              )}
        </p>
        <p>
          {t(
            locale,
            `L'azione sarà registrata a nome di ${activeStaff}.`,
            `The action will be recorded under ${activeStaff}'s name.`,
          )}
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={statusDialog !== null}
        title={
          statusDialog?.kind === "revert"
            ? t(locale, "Annullare l'ultimo cambio manuale?", "Revert the last manual change?")
            : t(locale, "Cambiare lo stato manualmente?", "Change the stage manually?")
        }
        confirmLabel={t(locale, "Conferma", "Confirm")}
        cancelLabel={t(locale, "Annulla", "Cancel")}
        onConfirm={confirmStatusDialog}
        onCancel={() => setStatusDialog(null)}
      >
        <p className="font-medium text-[var(--foreground)]">
          {applicationStatusLabel(application.status, locale)} →{" "}
          {statusDialog?.kind === "change"
            ? applicationStatusLabel(statusDialog.to, locale)
            : lastEvent?.fromStatus
              ? applicationStatusLabel(lastEvent.fromStatus, locale)
              : ""}
        </p>
        <p>
          {t(
            locale,
            "Cambia solo lo stato della candidatura: non vengono inviati messaggi, non cambiano pagamenti, documenti o letti.",
            "This only moves the application stage: no messages are sent and payments, documents and beds do not change.",
          )}
        </p>
        <p>
          {t(
            locale,
            `L'azione sarà registrata nelle attività recenti a nome di ${activeStaff}.`,
            `The action will be recorded in recent activity under ${activeStaff}'s name.`,
          )}
        </p>
        {statusDialog?.kind === "revert" ? (
          <p>
            {t(
              locale,
              "Le attività già avanzate automaticamente restano come sono.",
              "Tasks already advanced automatically stay as they are.",
            )}
          </p>
        ) : null}
      </ConfirmDialog>
      <BedDrawer
        bedId={bedDetailId}
        open={bedDetailId !== null}
        onClose={() => setBedDetailId(null)}
        locale={locale}
      />
    </Drawer>
  );
}
