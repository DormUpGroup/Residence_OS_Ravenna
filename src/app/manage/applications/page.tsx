"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import {
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  FileWarning,
  Kanban,
  LayoutList,
  Plus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ApplicationDetailDrawer } from "@/components/manage/applications/application-detail-drawer";
import {
  DocumentStatusBadge,
  documentSummaryAriaLabel,
} from "@/components/manage/applications/document-status";
import { RoomTypeThumb } from "@/components/media/room-type-media";
import { PageHeader } from "@/components/manage/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { Textarea } from "@/components/ui/textarea";
import {
  getApplicationDocChecklist,
  summarizeDocChecklist,
  type ApplicationDocItem,
} from "@/lib/applicant";
import {
  applicationStatusLabel,
  getBedContext,
} from "@/lib/selectors";
import type { Application, ApplicationStatus, Locale, ResidenceState } from "@/lib/types";
import { APPLICATION_PIPELINE } from "@/lib/types";
import { cn } from "@/lib/utils";
import { NEW_ITEM_CLASS, useUnreadTargets } from "@/hooks/use-unread-targets";
import { useResidenceStore } from "@/store/use-residence-store";
import { roomTypeLabel } from "@/lib/i18n/enum-labels";

type ViewMode = "table" | "kanban";
type DocSort = "none" | "most" | "least";

const selectClass =
  "flex h-9 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]";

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

function ApplicationCard({
  application,
  docItems,
  locale,
  state,
  isNew,
  onSelect,
}: {
  application: Application;
  docItems: ApplicationDocItem[];
  locale: Locale;
  state: ResidenceState;
  isNew?: boolean;
  onSelect: (id: string) => void;
}) {
  const missingDocs = summarizeDocChecklist(docItems).missing;
  const applicant = applicantFor(state, application);
  const name = applicant
    ? `${applicant.firstName} ${applicant.lastName}`
    : application.applicantId;

  return (
    <button
      type="button"
      onClick={() => onSelect(application.id)}
      className={cn(
        "w-full rounded-md border border-[var(--border)] p-2.5 text-left transition-colors hover:border-[var(--accent)]",
        isNew ? NEW_ITEM_CLASS : "bg-[var(--surface)] hover:bg-[var(--surface-muted)]",
      )}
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
        {missingDocs > 0 ? (
          <Badge
            variant="warning"
            className="ml-auto"
            aria-label={documentSummaryAriaLabel(locale, docItems)}
          >
            {t(locale, `${missingDocs} mancanti`, `${missingDocs} missing`)}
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
    preferredMoveIn: DEFAULT_MOVE_IN,
    preferredMoveOut: DEFAULT_MOVE_OUT,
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
      preferredMoveIn: DEFAULT_MOVE_IN,
      preferredMoveOut: DEFAULT_MOVE_OUT,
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
              {t(locale, "Record candidatura", "Application record")}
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

function ApplicationsPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const locale = useResidenceStore((s) => s.locale);
  const state = useResidenceStore();

  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [missingOnly, setMissingOnly] = useState(false);
  const [docSort, setDocSort] = useState<DocSort>("none");

  const dateLocale = locale === "it" ? it : enUS;

  const { isNew, seen } = useUnreadTargets("/manage/applications");

  const openApplication = useCallback(
    (id: string) => {
      seen(id);
      setSelectedId(id);
      router.replace(`/manage/applications?id=${id}`, { scroll: false });
    },
    [router, seen],
  );

  const closeApplication = useCallback(() => {
    setSelectedId(null);
    router.replace("/manage/applications", { scroll: false });
  }, [router]);

  const urlId = searchParams.get("id");
  const selectedFromUrl =
    urlId && state.applications.some((a) => a.id === urlId) ? urlId : null;
  const effectiveSelectedId = selectedId ?? selectedFromUrl;

  // Arriving by link (e.g. from a task) also counts as having seen the item.
  useEffect(() => {
    if (effectiveSelectedId) seen(effectiveSelectedId);
  }, [effectiveSelectedId, seen]);

  const pipelineApps = useMemo(
    () =>
      // Once checked in, the person is a resident and leaves the admission pipeline.
      state.applications.filter(
        (a) =>
          a.status !== "checked_in" &&
          (APPLICATION_PIPELINE as ApplicationStatus[]).includes(a.status),
      ),
    [state.applications],
  );

  const rejectedApps = useMemo(
    () =>
      state.applications.filter((a) => a.status === "rejected" || a.status === "withdrawn"),
    [state.applications],
  );

  const docItemsById = useMemo(() => {
    const map = new Map<string, ApplicationDocItem[]>();
    for (const app of state.applications) {
      map.set(app.id, getApplicationDocChecklist(state.documents, app));
    }
    return map;
  }, [state.applications, state.documents]);

  const missingById = useMemo(() => {
    const map = new Map<string, number>();
    for (const [id, items] of docItemsById) map.set(id, summarizeDocChecklist(items).missing);
    return map;
  }, [docItemsById]);
  const missingCount = useCallback((id: string) => missingById.get(id) ?? 0, [missingById]);
  const appsWithMissing = useMemo(
    () => pipelineApps.filter((a) => missingCount(a.id) > 0).length,
    [pipelineApps, missingCount],
  );

  const filteredApps = useMemo(
    () => (missingOnly ? pipelineApps.filter((a) => missingCount(a.id) > 0) : pipelineApps),
    [pipelineApps, missingOnly, missingCount],
  );

  // Most missing first; ties keep the pipeline order (Array.sort is stable).
  const tableApps = useMemo(() => {
    if (docSort === "none") return filteredApps;
    const dir = docSort === "most" ? -1 : 1;
    return [...filteredApps].sort((a, b) => dir * (missingCount(a.id) - missingCount(b.id)));
  }, [filteredApps, docSort, missingCount]);

  const byStatus = useMemo(() => {
    const map = new Map<ApplicationStatus, Application[]>();
    for (const status of APPLICATION_PIPELINE) {
      map.set(status, []);
    }
    for (const app of filteredApps) {
      map.get(app.status)?.push(app);
    }
    return map;
  }, [filteredApps]);

  const cycleDocSort = () =>
    setDocSort((v) => (v === "none" ? "most" : v === "most" ? "least" : "none"));
  const SortIcon = docSort === "most" ? ArrowDown : docSort === "least" ? ArrowUp : ChevronsUpDown;

  return (
    <>
      <PageHeader
        title={t(locale, "Candidature", "Applications")}
        description={t(
          locale,
          "Pipeline admissionale — tabella e kanban",
          "Admission pipeline — table and kanban",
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
            <Button
              type="button"
              size="sm"
              variant={missingOnly ? "default" : "outline"}
              onClick={() => setMissingOnly((v) => !v)}
              aria-pressed={missingOnly}
            >
              <FileWarning className="h-3.5 w-3.5" />
              {t(locale, "Doc mancanti", "Missing docs")}
              <span className="tabular-nums opacity-80">{appsWithMissing}</span>
            </Button>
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
                  <th
                    className="px-3 py-2 font-medium"
                    aria-sort={
                      docSort === "most" ? "descending" : docSort === "least" ? "ascending" : "none"
                    }
                  >
                    <button
                      type="button"
                      onClick={cycleDocSort}
                      className="inline-flex items-center gap-1 rounded uppercase tracking-wide hover:text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                      title={t(
                        locale,
                        "Ordina per documenti mancanti",
                        "Sort by missing documents",
                      )}
                    >
                      {t(locale, "Doc mancanti", "Missing docs")}
                      <SortIcon className="h-3 w-3" aria-hidden />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {tableApps.map((app) => {
                  const applicant = applicantFor(state, app);
                  const name = applicant
                    ? `${applicant.firstName} ${applicant.lastName}`
                    : app.applicantId;
                  return (
                    <tr
                      key={app.id}
                      className={cn(
                        "h-12 cursor-pointer whitespace-nowrap border-b border-[var(--border)]",
                        isNew(app.id) ? NEW_ITEM_CLASS : "hover:bg-[var(--surface-muted)]",
                      )}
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
                        <DocumentStatusBadge
                          items={docItemsById.get(app.id) ?? []}
                          locale={locale}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {tableApps.length === 0 ? (
              <p className="p-4 text-center text-sm text-[var(--muted)]">
                {missingOnly
                  ? t(
                      locale,
                      "Nessuna candidatura con documenti mancanti",
                      "No applications with missing documents",
                    )
                  : t(locale, "Nessuna candidatura in pipeline", "No applications in pipeline")}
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
                          docItems={docItemsById.get(app.id) ?? []}
                          locale={locale}
                          state={state}
                          isNew={isNew(app.id)}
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

const DEFAULT_MOVE_IN = "2027-09-01";
const DEFAULT_MOVE_OUT = "2028-06-30";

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