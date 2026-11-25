"use client";

import { Suspense, useCallback, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { Kanban, LayoutList, Plus, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { RoomTypeThumb } from "@/components/media/room-type-media";
import { PageHeader } from "@/components/manage/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { Textarea } from "@/components/ui/textarea";
import {
  applicationStatusLabel,
  findAvailableBeds,
  getBedContext,
  suggestBedsForApplication,
} from "@/lib/selectors";
import type { Application, ApplicationStatus, Locale, ResidenceState } from "@/lib/types";
import { APPLICATION_PIPELINE } from "@/lib/types";
import { formatEuro } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";

type ViewMode = "table" | "kanban";

const selectClass =
  "flex h-9 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]";

const ALL_STATUSES: ApplicationStatus[] = [
  ...APPLICATION_PIPELINE,
  "rejected",
  "withdrawn",
];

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
  const room = ctx.room?.code ?? "";
  return `${apt} · ${room} · ${ctx.bed.code}`;
}

function roomTypeLabel(locale: Locale, type: "single" | "twin") {
  if (type === "single") return t(locale, "Singola", "Single");
  return t(locale, "Doppia", "Twin");
}

function ApplicationCard({
  application,
  locale,
  state,
  onSelect,
}: {
  application: Application;
  locale: Locale;
  state: ResidenceState;
  onSelect: (id: string) => void;
}) {
  const applicant = applicantFor(state, application);
  const name = applicant
    ? `${applicant.firstName} ${applicant.lastName}`
    : application.applicantId;

  return (
    <button
      type="button"
      onClick={() => onSelect(application.id)}
      className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] p-2.5 text-left transition-colors hover:border-[var(--accent)] hover:bg-[var(--surface-muted)]"
    >
      <div className="text-sm font-medium text-[var(--foreground)]">{name}</div>
      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--muted)]">
        <span>{roomTypeLabel(locale, application.preferredRoomType)}</span>
        <span>·</span>
        <span>
          {format(parseISO(application.preferredMoveIn), "d MMM", {
            locale: locale === "it" ? it : enUS,
          })}
        </span>
        {application.missingDocuments.length > 0 ? (
          <Badge variant="warning" className="ml-auto">
            {application.missingDocuments.length} docs
          </Badge>
        ) : null}
      </div>
    </button>
  );
}

function CreateApplicationModal({
  open,
  onClose,
  locale,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  locale: Locale;
  onCreated: (id: string) => void;
}) {
  const createApplication = useResidenceStore((s) => s.createApplication);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    nationality: "",
    preferredRoomType: "single" as "single" | "twin",
    preferredMoveIn: "2026-09-01",
    preferredMoveOut: "2027-06-30",
    profileType: "student" as "student" | "professional",
    notes: "",
  });

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim()) {
      toast.error(t(locale, "Compila i campi obbligatori", "Fill required fields"));
      return;
    }
    const id = createApplication({
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || "—",
      nationality: form.nationality.trim() || "—",
      preferredRoomType: form.preferredRoomType,
      preferredMoveIn: form.preferredMoveIn,
      preferredMoveOut: form.preferredMoveOut,
      profileType: form.profileType,
      notes: form.notes.trim() || undefined,
    });
    toast.success(t(locale, "Candidatura creata", "Application created"));
    onCreated(id);
    onClose();
    setForm({
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      nationality: "",
      preferredRoomType: "single",
      preferredMoveIn: "2026-09-01",
      preferredMoveOut: "2027-06-30",
      profileType: "student",
      notes: "",
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-stone-900/25"
        onClick={onClose}
      />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">
              {t(locale, "Nuova candidatura", "New application")}
            </h2>
            <p className="text-xs text-[var(--muted)]">
              {t(locale, "Record demo nel store condiviso", "Demo record in shared store")}
            </p>
          </div>
          <Button type="button" size="icon" variant="ghost" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        <RoomTypeThumb
          roomType={form.preferredRoomType}
          locale={locale}
          className="mb-4"
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs">
            <span className="text-[var(--muted)]">{t(locale, "Nome", "First name")} *</span>
            <Input
              value={form.firstName}
              onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
              required
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-[var(--muted)]">{t(locale, "Cognome", "Last name")} *</span>
            <Input
              value={form.lastName}
              onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
              required
            />
          </label>
          <label className="space-y-1 text-xs sm:col-span-2">
            <span className="text-[var(--muted)]">Email *</span>
            <Input
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              required
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-[var(--muted)]">{t(locale, "Telefono", "Phone")}</span>
            <Input
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-[var(--muted)]">{t(locale, "Nazionalità", "Nationality")}</span>
            <Input
              value={form.nationality}
              onChange={(e) => setForm((f) => ({ ...f, nationality: e.target.value }))}
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-[var(--muted)]">{t(locale, "Tipo camera", "Room type")}</span>
            <select
              className={selectClass}
              value={form.preferredRoomType}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  preferredRoomType: e.target.value as "single" | "twin",
                }))
              }
            >
              <option value="single">{roomTypeLabel(locale, "single")}</option>
              <option value="twin">{roomTypeLabel(locale, "twin")}</option>
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-[var(--muted)]">{t(locale, "Profilo", "Profile")}</span>
            <select
              className={selectClass}
              value={form.profileType}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  profileType: e.target.value as "student" | "professional",
                }))
              }
            >
              <option value="student">{t(locale, "Studente", "Student")}</option>
              <option value="professional">{t(locale, "Professionista", "Professional")}</option>
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-[var(--muted)]">{t(locale, "Ingresso", "Move-in")}</span>
            <Input
              type="date"
              value={form.preferredMoveIn}
              onChange={(e) => setForm((f) => ({ ...f, preferredMoveIn: e.target.value }))}
            />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-[var(--muted)]">{t(locale, "Uscita", "Move-out")}</span>
            <Input
              type="date"
              value={form.preferredMoveOut}
              onChange={(e) => setForm((f) => ({ ...f, preferredMoveOut: e.target.value }))}
            />
          </label>
          <label className="space-y-1 text-xs sm:col-span-2">
            <span className="text-[var(--muted)]">Note</span>
            <Textarea
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              rows={3}
            />
          </label>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {t(locale, "Annulla", "Cancel")}
          </Button>
          <Button type="submit">{t(locale, "Crea", "Create")}</Button>
        </div>
      </form>
    </div>
  );
}

function ApplicationDetailDrawer({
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

  if (!application || !applicant) {
    return (
      <Drawer
        open={open}
        onClose={onClose}
        title={t(locale, "Candidatura", "Application")}
        widthClass="w-full max-w-lg"
      >
        <p className="text-sm text-[var(--muted)]">
          {t(locale, "Record non trovato", "Record not found")}
        </p>
      </Drawer>
    );
  }

  const dateLocale = locale === "it" ? it : enUS;
  const title = `${applicant.firstName} ${applicant.lastName}`;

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
    if (ok) toast.success(t(locale, "Contratto demo confermato", "Demo contract confirmed"));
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

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={title}
      description={applicationStatusLabel(application.status, locale)}
      widthClass="w-full max-w-lg"
    >
      <div className="space-y-5">
        <section className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            {t(locale, "Contatti", "Contact")}
          </h3>
          <dl className="grid gap-1 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--muted)]">Email</dt>
              <dd>{applicant.email}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--muted)]">{t(locale, "Telefono", "Phone")}</dt>
              <dd>{applicant.phone}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--muted)]">{t(locale, "Nazionalità", "Nationality")}</dt>
              <dd>{applicant.nationality}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--muted)]">{t(locale, "Lingua", "Language")}</dt>
              <dd>{applicant.preferredLanguage === "it" ? "Italiano" : "English"}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--muted)]">{t(locale, "Profilo", "Profile")}</dt>
              <dd>
                {applicant.profileType === "student"
                  ? t(locale, "Studente", "Student")
                  : t(locale, "Professionista", "Professional")}
              </dd>
            </div>
          </dl>
        </section>

        <section className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            {t(locale, "Alloggio", "Accommodation")}
          </h3>
          <RoomTypeThumb
            roomType={
              (pickBedId ? getBedContext(state, pickBedId)?.room?.type : undefined) ??
              application.preferredRoomType
            }
            locale={locale}
          />
          <dl className="grid gap-1 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--muted)]">{t(locale, "Tipo camera", "Room type")}</dt>
              <dd>{roomTypeLabel(locale, application.preferredRoomType)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--muted)]">{t(locale, "Date", "Dates")}</dt>
              <dd>
                {format(parseISO(application.preferredMoveIn), "d MMM yyyy", { locale: dateLocale })}
                {" → "}
                {format(parseISO(application.preferredMoveOut), "d MMM yyyy", { locale: dateLocale })}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--muted)]">{t(locale, "Letto assegnato", "Assigned bed")}</dt>
              <dd className="text-right">{bedLabel(state, application.assignedBedId)}</dd>
            </div>
          </dl>
        </section>

        {application.missingDocuments.length > 0 ? (
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
              {t(locale, "Documenti mancanti", "Missing documents")}
            </h3>
            <ul className="flex flex-wrap gap-1.5">
              {application.missingDocuments.map((doc) => (
                <Badge key={doc} variant="warning">
                  {doc}
                </Badge>
              ))}
            </ul>
          </section>
        ) : null}

        {(application.notes || applicant.notes) && (
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
              Note
            </h3>
            <p className="text-sm text-[var(--foreground)]">
              {application.notes || applicant.notes}
            </p>
          </section>
        )}

        <section className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            {t(locale, "Cronologia", "Timeline")}
          </h3>
          <ul className="max-h-40 space-y-2 overflow-y-auto text-xs">
            {[...application.timeline].reverse().map((ev) => (
              <li key={ev.id} className="rounded-md border border-[var(--border)] px-2 py-1.5">
                <div className="font-medium">{ev.label}</div>
                <div className="text-[var(--muted)]">
                  {ev.actor} · {format(parseISO(ev.at), "d MMM yyyy HH:mm", { locale: dateLocale })}
                </div>
                {ev.detail ? <div className="text-[var(--muted)]">{ev.detail}</div> : null}
              </li>
            ))}
          </ul>
        </section>

        {relatedPayments.length > 0 ? (
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
              {t(locale, "Pagamenti collegati", "Related payments")}
            </h3>
            <ul className="space-y-1.5 text-sm">
              {relatedPayments.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-[var(--border)] px-2 py-1.5"
                >
                  <span>
                    {p.type} · {formatEuro(p.amount, locale)}
                  </span>
                  <StatusBadge value={p.status} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="space-y-3 rounded-md border border-[var(--border)] bg-[var(--surface-muted)]/50 p-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            {t(locale, "Azioni", "Actions")}
          </h3>

          <label className="block space-y-1 text-xs">
            <span className="text-[var(--muted)]">{t(locale, "Cambia stato", "Change status")}</span>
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

          <div className="space-y-2">
            <span className="text-xs text-[var(--muted)]">
              {t(locale, "Posto letto disponibile", "Available bed")}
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
            </select>
            <Button type="button" variant="secondary" size="sm" onClick={handleAssignBed}>
              {t(locale, "Assegna letto", "Assign bed")}
            </Button>
          </div>

          {suggestedBeds.length > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--foreground)]">
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                {t(locale, "Suggerimenti AI letti", "AI bed suggestions")}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {suggestedBeds.map((bed) => (
                  <Button
                    key={bed.id}
                    type="button"
                    size="sm"
                    variant={pickBedId === bed.id ? "default" : "outline"}
                    onClick={() => setPickBedId(bed.id)}
                  >
                    {bedLabel(state, bed.id)}
                  </Button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2 pt-1">
            <Button type="button" size="sm" onClick={handleSendOffer}>
              {t(locale, "Invia offerta", "Send offer")}
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={handleApproveDocs}>
              {t(locale, "Approva documenti", "Approve documents")}
            </Button>
            <Button type="button" size="sm" variant="secondary" onClick={handleVerifyDeposit}>
              {t(locale, "Verifica deposito", "Verify deposit")}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={handleConfirmContract}>
              {t(locale, "Conferma contratto", "Confirm contract")}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={handleCheckIn}>
              {t(locale, "Completa check-in", "Complete check-in")}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={handleReminder}>
              <Sparkles className="h-3.5 w-3.5" />
              {t(locale, "Promemoria documenti", "Document reminder")}
            </Button>
          </div>
        </section>
      </div>
    </Drawer>
  );
}

function ApplicationsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const locale = useResidenceStore((s) => s.locale);
  const state = useResidenceStore();

  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const dateLocale = locale === "it" ? it : enUS;

  const openApplication = useCallback(
    (id: string) => {
      setSelectedId(id);
      router.replace(`/manage/applications?id=${id}`, { scroll: false });
    },
    [router],
  );

  const closeApplication = useCallback(() => {
    setSelectedId(null);
    router.replace("/manage/applications", { scroll: false });
  }, [router]);

  const urlId = searchParams.get("id");
  const selectedFromUrl =
    urlId && state.applications.some((a) => a.id === urlId) ? urlId : null;
  const effectiveSelectedId = selectedId ?? selectedFromUrl;

  const pipelineApps = useMemo(
    () =>
      state.applications.filter((a) =>
        (APPLICATION_PIPELINE as ApplicationStatus[]).includes(a.status),
      ),
    [state.applications],
  );

  const rejectedApps = useMemo(
    () =>
      state.applications.filter((a) => a.status === "rejected" || a.status === "withdrawn"),
    [state.applications],
  );

  const byStatus = useMemo(() => {
    const map = new Map<ApplicationStatus, Application[]>();
    for (const status of APPLICATION_PIPELINE) {
      map.set(status, []);
    }
    for (const app of pipelineApps) {
      map.get(app.status)?.push(app);
    }
    return map;
  }, [pipelineApps]);

  return (
    <>
      <PageHeader
        title={t(locale, "Candidature", "Applications")}
        description={t(
          locale,
          "Pipeline admissionale — tabella e kanban sui dati demo",
          "Admission pipeline — table and kanban on demo data",
        )}
        crumbs={[
          { label: "Residence OS", href: "/" },
          { label: t(locale, "Gestione", "Manage"), href: "/manage" },
          { label: t(locale, "Candidature", "Applications") },
        ]}
        actions={
          <>
            <div className="flex rounded-md border border-[var(--border)] p-0.5">
              <Button
                type="button"
                size="sm"
                variant={viewMode === "table" ? "default" : "ghost"}
                onClick={() => setViewMode("table")}
                aria-pressed={viewMode === "table"}
              >
                <LayoutList className="h-3.5 w-3.5" />
                {t(locale, "Tabella", "Table")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant={viewMode === "kanban" ? "default" : "ghost"}
                onClick={() => setViewMode("kanban")}
                aria-pressed={viewMode === "kanban"}
              >
                <Kanban className="h-3.5 w-3.5" />
                Kanban
              </Button>
            </div>
            <Button type="button" size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              {t(locale, "Nuova", "New")}
            </Button>
          </>
        }
      />

      <div className="space-y-4 p-4 md:p-6">
        {viewMode === "table" ? (
          <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-[11px] uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-3 py-2 font-medium">{t(locale, "Richiedente", "Applicant")}</th>
                  <th className="px-3 py-2 font-medium">{t(locale, "Stato", "Status")}</th>
                  <th className="px-3 py-2 font-medium">{t(locale, "Camera", "Room type")}</th>
                  <th className="px-3 py-2 font-medium">{t(locale, "Date", "Dates")}</th>
                  <th className="px-3 py-2 font-medium">
                    {t(locale, "Nazionalità", "Nationality")}
                  </th>
                  <th className="px-3 py-2 font-medium">{t(locale, "Letto", "Assigned bed")}</th>
                  <th className="px-3 py-2 font-medium">{t(locale, "Doc", "Missing docs")}</th>
                </tr>
              </thead>
              <tbody>
                {pipelineApps.map((app) => {
                  const applicant = applicantFor(state, app);
                  const name = applicant
                    ? `${applicant.firstName} ${applicant.lastName}`
                    : app.applicantId;
                  return (
                    <tr
                      key={app.id}
                      className="cursor-pointer border-b border-[var(--border)] hover:bg-[var(--surface-muted)]"
                      onClick={() => openApplication(app.id)}
                    >
                      <td className="px-3 py-2.5 font-medium">{name}</td>
                      <td className="px-3 py-2.5">
                        <StatusBadge value={applicationStatusLabel(app.status, locale)} />
                      </td>
                      <td className="px-3 py-2.5">{roomTypeLabel(locale, app.preferredRoomType)}</td>
                      <td className="px-3 py-2.5 text-xs text-[var(--muted)]">
                        {format(parseISO(app.preferredMoveIn), "d MMM yy", { locale: dateLocale })}
                        {" – "}
                        {format(parseISO(app.preferredMoveOut), "d MMM yy", { locale: dateLocale })}
                      </td>
                      <td className="px-3 py-2.5">{applicant?.nationality ?? "—"}</td>
                      <td className="px-3 py-2.5 text-xs">{bedLabel(state, app.assignedBedId)}</td>
                      <td className="px-3 py-2.5">
                        {app.missingDocuments.length ? (
                          <Badge variant="warning">{app.missingDocuments.join(", ")}</Badge>
                        ) : (
                          <span className="text-[var(--muted)]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {pipelineApps.length === 0 ? (
              <p className="p-4 text-center text-sm text-[var(--muted)]">
                {t(locale, "Nessuna candidatura in pipeline", "No applications in pipeline")}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto pb-2">
            <div className="flex min-w-max gap-3">
              {APPLICATION_PIPELINE.map((status) => {
                const items = byStatus.get(status) ?? [];
                return (
                  <div
                    key={status}
                    className="w-56 shrink-0 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)]/30"
                  >
                    <div className="border-b border-[var(--border)] px-2.5 py-2">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                        {applicationStatusLabel(status, locale)}
                      </div>
                      <div className="text-lg font-semibold tabular-nums">{items.length}</div>
                    </div>
                    <div className="max-h-[min(70vh,520px)] space-y-2 overflow-y-auto p-2">
                      {items.map((app) => (
                        <ApplicationCard
                          key={app.id}
                          application={app}
                          locale={locale}
                          state={state}
                          onSelect={openApplication}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {rejectedApps.length > 0 ? (
          <section className="rounded-lg border border-[var(--border)] border-l-4 border-l-[var(--danger)] bg-[var(--surface)]">
            <div className="border-b border-[var(--border)] px-3 py-2">
              <h2 className="text-sm font-semibold">
                {t(locale, "Rifiutate / ritirate", "Rejected / withdrawn")}
              </h2>
            </div>
            <ul className="divide-y divide-[var(--border)]">
              {rejectedApps.map((app) => {
                const applicant = applicantFor(state, app);
                const name = applicant
                  ? `${applicant.firstName} ${applicant.lastName}`
                  : app.applicantId;
                return (
                  <li key={app.id}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm hover:bg-[var(--surface-muted)]"
                      onClick={() => openApplication(app.id)}
                    >
                      <span className="font-medium">{name}</span>
                      <StatusBadge value={applicationStatusLabel(app.status, locale)} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}
      </div>

      <ApplicationDetailDrawer
        key={effectiveSelectedId ?? "closed"}
        applicationId={effectiveSelectedId}
        open={effectiveSelectedId !== null}
        onClose={closeApplication}
        locale={locale}
      />

      <CreateApplicationModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        locale={locale}
        onCreated={openApplication}
      />
    </>
  );
}

export default function ApplicationsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-sm text-[var(--muted)]">Loading…</div>
      }
    >
      <ApplicationsPageContent />
    </Suspense>
  );
}