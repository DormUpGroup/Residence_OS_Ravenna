"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { Kanban, LayoutList, Plus } from "lucide-react";
import { toast } from "sonner";
import { PropertyPhoto } from "@/components/media/property-photo";
import { PageHeader } from "@/components/manage/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { Tabs } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useUnreadTargets } from "@/hooks/use-unread-targets";
import { DEMO_TODAY } from "@/lib/demo-clock";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { taskDestination } from "@/lib/task-links";
import {
  PRIORITY_ORDER,
  compareTasks,
  computeTaskPriority,
  effectiveTaskPriority,
} from "@/lib/task-priority";
import type {
  Locale,
  MaintenanceRequest,
  MaintenanceStatus,
  Task,
  TaskCategory,
  TaskPriority,
  TaskStatus,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";
import { localizeContent } from "@/lib/i18n/content";

const selectClass =
  "flex h-9 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]";

const TASK_CATEGORIES: TaskCategory[] = [
  "check_in",
  "check_out",
  "maintenance",
  "cleaning",
  "document_review",
  "payment_follow_up",
  "contract_renewal",
];

const TASK_COLUMNS: TaskStatus[] = ["todo", "doing", "done"];

function taskStatusLabel(locale: Locale, status: TaskStatus) {
  const map: Record<TaskStatus, { it: string; en: string }> = {
    todo: { it: "Da fare", en: "To do" },
    doing: { it: "In corso", en: "In progress" },
    done: { it: "Fatto", en: "Done" },
  };
  return map[status][locale];
}

function priorityLabel(locale: Locale, priority: TaskPriority | "auto") {
  const map: Record<TaskPriority | "auto", { it: string; en: string }> = {
    auto: { it: "Automatica", en: "Automatic" },
    urgent: { it: "Urgente", en: "Urgent" },
    high: { it: "Alta", en: "High" },
    medium: { it: "Media", en: "Medium" },
    low: { it: "Bassa", en: "Low" },
  };
  return map[priority][locale];
}
const ASSIGNEES = ["Alberto", "Marianna", "Cleaning team"] as const;

function t(locale: Locale, itText: string, enText: string) {
  return locale === "it" ? itText : enText;
}

function categoryLabel(locale: Locale, cat: TaskCategory) {
  const map: Record<TaskCategory, { it: string; en: string }> = {
    check_in: { it: "Check-in", en: "Check-in" },
    check_out: { it: "Check-out", en: "Check-out" },
    maintenance: { it: "Manutenzione", en: "Maintenance" },
    cleaning: { it: "Pulizia", en: "Cleaning" },
    document_review: { it: "Documenti", en: "Documents" },
    payment_follow_up: { it: "Pagamenti", en: "Payments" },
    contract_renewal: { it: "Rinnovo contratto", en: "Contract renewal" },
    other: { it: "Altro", en: "Other" },
  };
  return map[cat][locale];
}

function TaskCard({
  task,
  priority,
  locale,
  dragging,
  onOpen,
  onDetails,
  onDragStart,
  onDragEnd,
}: {
  task: Task;
  priority: TaskPriority;
  locale: Locale;
  dragging: boolean;
  onOpen: (task: Task) => void;
  onDetails: (id: string) => void;
  onDragStart: (id: string) => void;
  onDragEnd: () => void;
}) {
  const dateLocale = locale === "it" ? it : enUS;
  const overdue = task.dueDate ? task.status !== "done" && task.dueDate < format(DEMO_TODAY, "yyyy-MM-dd") : false;
  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", task.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart(task.id);
      }}
      onDragEnd={onDragEnd}
      className={cn("cursor-grab active:cursor-grabbing", dragging && "opacity-40")}
    >
      <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-2.5 transition-colors hover:border-[var(--accent)]">
        <button type="button" onClick={() => onOpen(task)} className="w-full text-left">
        <div className="text-sm font-medium">{task.title}</div>
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--muted)]">
          <span>{categoryLabel(locale, task.category)}</span>
          {task.dueDate ? (
            <>
              <span>·</span>
              <span className={cn(overdue && "font-medium text-[var(--danger)]")}>
                {format(parseISO(task.dueDate), "d MMM", { locale: dateLocale })}
              </span>
            </>
          ) : null}
          <StatusBadge value={priority} />
        </div>
        <div className="mt-1 text-[11px] text-[var(--muted)]">{task.assignee}</div>
        </button>
        <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
          <span className="text-[var(--accent)]">
            {taskDestination(task)?.label[locale] ?? ""}
          </span>
          <button
            type="button"
            onClick={() => onDetails(task.id)}
            className="rounded px-1 text-[var(--muted)] underline-offset-2 hover:text-[var(--foreground)] hover:underline"
          >
            {t(locale, "Dettagli", "Details")}
          </button>
        </div>
      </div>
    </div>
  );
}

function CreateTaskForm({
  locale,
  onClose,
}: {
  locale: Locale;
  onClose: () => void;
}) {
  const createTask = useResidenceStore((s) => s.createTask);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<TaskCategory>("document_review");
  const [assignee, setAssignee] = useState<string>("Marianna");
  const [priority, setPriority] = useState<TaskPriority | "auto">("auto");
  const [dueDate, setDueDate] = useState("");
  const [withChecklist, setWithChecklist] = useState(false);

  const submit = () => {
    if (!title.trim()) {
      toast.error(t(locale, "Titolo obbligatorio.", "Title is required."));
      return;
    }
    createTask({
      title: title.trim(),
      description: description.trim() || undefined,
      category,
      assignee,
      priority,
      dueDate: dueDate || undefined,
      withCheckInChecklist: category === "check_in" ? withChecklist || true : withChecklist,
    });
    toast.success(t(locale, "Attività creata.", "Task created."));
    onClose();
  };

  return (
    <div className="space-y-3">
      <Field label={t(locale, "Titolo", "Title")}>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <Field label={t(locale, "Descrizione", "Description")}>
        <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
      </Field>
      <Field label={t(locale, "Categoria", "Category")}>
        <select
          className={selectClass}
          value={category}
          onChange={(e) => {
            const c = e.target.value as TaskCategory;
            setCategory(c);
            if (c === "check_in") setWithChecklist(true);
          }}
        >
          {TASK_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {categoryLabel(locale, c)}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label={t(locale, "Assegnatario", "Assignee")}>
          <select
            className={selectClass}
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
          >
            {ASSIGNEES.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t(locale, "Priorità", "Priority")}>
          <select
            className={selectClass}
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority | "auto")}
          >
            {(["auto", "urgent", "high", "medium", "low"] as const).map((p) => (
              <option key={p} value={p}>
                {priorityLabel(locale, p)}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label={t(locale, "Scadenza", "Due date")}>
        <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
      </Field>
      {category === "check_in" ? (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={withChecklist}
            onChange={(e) => setWithChecklist(e.target.checked)}
            className="rounded border-[var(--border)]"
          />
          {t(locale, "Checklist check-in standard", "Standard check-in checklist")}
        </label>
      ) : (
        <label className="flex items-center gap-2 text-sm text-[var(--muted)]">
          <input
            type="checkbox"
            checked={withChecklist}
            onChange={(e) => setWithChecklist(e.target.checked)}
            className="rounded border-[var(--border)]"
          />
          {t(locale, "Aggiungi checklist check-in (opzionale)", "Add check-in checklist (optional)")}
        </label>
      )}
      <Button className="w-full" onClick={submit}>
        {t(locale, "Crea attività", "Create task")}
      </Button>
    </div>
  );
}

function TaskDetailDrawer({
  taskId,
  locale,
  onClose,
}: {
  taskId: string;
  locale: Locale;
  onClose: () => void;
}) {
  const task = useResidenceStore((s) => s.tasks.find((x) => x.id === taskId));
  const updateTask = useResidenceStore((s) => s.updateTask);
  const toggleChecklistItem = useResidenceStore((s) => s.toggleChecklistItem);
  const addTaskComment = useResidenceStore((s) => s.addTaskComment);
  const [comment, setComment] = useState("");
  const dateLocale = locale === "it" ? it : enUS;

  if (!task) return null;

  const postComment = () => {
    if (!comment.trim()) return;
    addTaskComment(task.id, "Alberto", comment.trim());
    setComment("");
    toast.success(t(locale, "Commento aggiunto.", "Comment added."));
  };

  return (
    <Drawer
      open
      onClose={onClose}
      title={task.title}
      description={categoryLabel(locale, task.category)}
      widthClass="w-[min(92vw,56rem)]"
    >
      <div className="space-y-4">
        {taskDestination(task) ? (
          <Link
            href={taskDestination(task)!.href}
            className="inline-flex h-9 items-center rounded-md bg-[var(--accent)] px-3 text-sm font-medium !text-white hover:opacity-90"
          >
            {taskDestination(task)!.label[locale]}
          </Link>
        ) : null}
        <div className="grid grid-cols-2 gap-2">
          <Field label={t(locale, "Stato", "Status")}>
            <select
              className={selectClass}
              value={task.status}
              onChange={(e) =>
                updateTask(task.id, { status: e.target.value as TaskStatus })
              }
            >
              {TASK_COLUMNS.map((s) => (
                <option key={s} value={s}>
                  {taskStatusLabel(locale, s)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t(locale, "Priorità", "Priority")}>
            <select
              className={selectClass}
              value={task.priorityLocked ? task.priority : "auto"}
              onChange={(e) =>
                updateTask(task.id, { priority: e.target.value as TaskPriority | "auto" })
              }
            >
              {(["auto", "urgent", "high", "medium", "low"] as const).map((p) => (
                <option key={p} value={p}>
                  {priorityLabel(locale, p)}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-[var(--muted)]">
              {task.priorityLocked
                ? t(locale, "Impostata manualmente", "Set manually")
                : `${priorityLabel(locale, effectiveTaskPriority(task, DEMO_TODAY))} · ${
                    computeTaskPriority(task, DEMO_TODAY).reason[locale]
                  }`}
            </p>
          </Field>
          <Field label={t(locale, "Assegnatario", "Assignee")} className="col-span-2">
            <select
              className={selectClass}
              value={task.assignee}
              onChange={(e) => updateTask(task.id, { assignee: e.target.value })}
            >
              {ASSIGNEES.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </Field>
        </div>

        {task.description ? (
          <p className="text-sm text-[var(--muted)]">{task.description}</p>
        ) : null}

        {task.checklist.length > 0 ? (
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
              {task.category === "check_in"
                ? t(locale, "Checklist check-in", "Check-in checklist")
                : t(locale, "Checklist", "Checklist")}
            </h3>
            <ul className="space-y-1.5">
              {task.checklist.map((item) => (
                <li key={item.id}>
                  <label className="flex cursor-pointer items-start gap-2 rounded-md border border-[var(--border)] px-2 py-1.5 text-sm">
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={() => toggleChecklistItem(task.id, item.id)}
                      className="mt-0.5"
                    />
                    <span className={cn(item.done && "text-[var(--muted)] line-through")}>
                      {localizeContent(locale, item.label)}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            {t(locale, "Commenti", "Comments")}
          </h3>
          <div className="max-h-40 space-y-2 overflow-y-auto">
            {task.comments.length === 0 ? (
              <p className="text-xs text-[var(--muted)]">
                {t(locale, "Nessun commento.", "No comments yet.")}
              </p>
            ) : (
              task.comments.map((c) => (
                <div
                  key={c.id}
                  className="rounded-md bg-[var(--surface-muted)]/50 px-2 py-1.5 text-xs"
                >
                  <div className="font-medium text-[var(--foreground)]">{c.author}</div>
                  <CommentMeta date={c.createdAt} locale={locale} dateLocale={dateLocale} />
                  <p className="mt-0.5">{c.body}</p>
                </div>
              ))
            )}
          </div>
          <CommentInput
            locale={locale}
            value={comment}
            onChange={setComment}
            onPost={postComment}
          />
        </div>
      </div>
    </Drawer>
  );
}

function MaintenancePanel({ locale, highlightId }: { locale: Locale; highlightId?: string | null }) {
  const maintenanceRequests = useResidenceStore((s) => s.maintenanceRequests);
  const residents = useResidenceStore((s) => s.residents);
  const updateMaintenance = useResidenceStore((s) => s.updateMaintenance);
  const dateLocale = locale === "it" ? it : enUS;

  const { isNew, seen } = useUnreadTargets("/manage/operations");
  const open = useMemo(
    () =>
      [...maintenanceRequests]
        .filter((m) => m.status !== "closed" && m.status !== "resolved")
        .sort((a, b) => parseISO(b.updatedAt).getTime() - parseISO(a.updatedAt).getTime()),
    [maintenanceRequests],
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t(locale, "Richieste residenti", "Resident requests")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {open.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">
            {t(locale, "Nessuna richiesta aperta.", "No open requests.")}
          </p>
        ) : (
          open.map((req) => (
            <MaintenanceRow
              key={req.id}
              req={req}
              locale={locale}
              dateLocale={dateLocale}
              highlighted={req.id === highlightId}
              isNew={isNew(req.id)}
              onSeen={() => seen(req.id)}
              residentName={
                req.residentId
                  ? residents.find((r) => r.id === req.residentId)?.firstName
                  : undefined
              }
              onUpdate={(patch) => {
                updateMaintenance(req.id, patch);
                toast.success(t(locale, "Richiesta aggiornata.", "Request updated."));
              }}
            />
          ))
        )}
      </CardContent>
    </Card>
  );
}

function MaintenanceRow({
  req,
  locale,
  dateLocale,
  highlighted,
  isNew,
  onSeen,
  residentName,
  onUpdate,
}: {
  isNew?: boolean;
  onSeen?: () => void;
  req: MaintenanceRequest;
  locale: Locale;
  dateLocale: typeof it;
  highlighted?: boolean;
  residentName?: string;
  onUpdate: (
    patch: Partial<
      Pick<MaintenanceRequest, "status" | "priority" | "assignedTo" | "resolutionConfirmedByResident">
    >,
  ) => void;
}) {
  const labels = getDictionary(locale);
  const priorityLabel: Record<MaintenanceRequest["priority"], string> = {
    low: locale === "it" ? "Bassa" : "Low",
    medium: locale === "it" ? "Media" : "Medium",
    high: locale === "it" ? "Alta" : "High",
    urgent: locale === "it" ? "Urgente" : "Urgent",
  };
  const statuses: MaintenanceStatus[] = [
    "submitted",
    "under_review",
    "assigned",
    "in_progress",
    "resolved",
    "closed",
  ];

  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (highlighted) ref.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [highlighted]);

  return (
    <div
      ref={ref}
      onClick={onSeen}
      className={cn(
        "rounded-lg border p-3",
        highlighted ? "border-[var(--accent)]" : "border-[var(--border)]",
        isNew ? "bg-amber-100" : highlighted && "bg-[var(--accent-soft)]/40",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="text-sm font-medium">{req.title}</div>
          <div className="mt-0.5 text-xs text-[var(--muted)]">
            {residentName ? `${residentName} · ` : ""}
            {format(parseISO(req.updatedAt), "d MMM yyyy", { locale: dateLocale })}
          </div>
        </div>
        <StatusBadge value={req.status} />
      </div>
      <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">{req.description}</p>
      <div className="mt-2 grid gap-2 sm:grid-cols-3">
        <select
          className={selectClass}
          value={req.status}
          onChange={(e) => onUpdate({ status: e.target.value as MaintenanceStatus })}
        >
          {statuses.map((s) => (
            <option key={s} value={s}>
              {labels.maintenanceStatus[s]}
            </option>
          ))}
        </select>
        <select
          className={selectClass}
          value={req.priority}
          onChange={(e) =>
            onUpdate({ priority: e.target.value as MaintenanceRequest["priority"] })
          }
        >
          {(Object.keys(priorityLabel) as Array<MaintenanceRequest["priority"]>).map((key) => (
            <option key={key} value={key}>
              {priorityLabel[key]}
            </option>
          ))}
        </select>
        <select
          className={selectClass}
          value={req.assignedTo ?? ""}
          onChange={(e) => onUpdate({ assignedTo: e.target.value || undefined })}
        >
          <option value="">—</option>
          {ASSIGNEES.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

export default function ManageOperationsPage() {
  return (
    <Suspense fallback={null}>
      <OperationsView />
    </Suspense>
  );
}

function OperationsView() {
  const locale = useResidenceStore((s) => s.locale);
  const tasks = useResidenceStore((s) => s.tasks);
  const router = useRouter();
  const params = useSearchParams();

  const [section, setSection] = useState<"tasks" | "maintenance">(
    params.get("section") === "maintenance" ? "maintenance" : "tasks",
  );
  const [view, setView] = useState<"board" | "list">("board");
  const [categoryFilter, setCategoryFilter] = useState<TaskCategory | "all">("all");
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "all">("all");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<TaskStatus | null>(null);
  const updateTask = useResidenceStore((s) => s.updateTask);
  const [createOpen, setCreateOpen] = useState(false);

  // Most urgent first; each entry carries the priority actually in force (automatic or pinned).
  const filteredTasks = useMemo(() => {
    return tasks
      .filter((tsk) => (categoryFilter === "all" ? true : tsk.category === categoryFilter))
      .map((tsk) => ({ task: tsk, priority: effectiveTaskPriority(tsk, DEMO_TODAY) }))
      .filter((entry) => (priorityFilter === "all" ? true : entry.priority === priorityFilter))
      .sort((a, b) => compareTasks(a.task, b.task, DEMO_TODAY));
  }, [tasks, categoryFilter, priorityFilter]);

  // A task opens the place where its work is done; tasks with no record open the status drawer.
  function openTask(task: Task) {
    const destination = taskDestination(task);
    if (destination) router.push(destination.href);
    else setSelectedTaskId(task.id);
  }

  function dropOn(status: TaskStatus, taskId: string | null) {
    setDragOver(null);
    setDraggingId(null);
    if (!taskId) return;
    const moved = tasks.find((x) => x.id === taskId);
    if (!moved || moved.status === status) return;
    updateTask(taskId, { status });
    toast.success(
      t(
        locale,
        `Attività spostata in «${taskStatusLabel(locale, status)}»`,
        `Task moved to “${taskStatusLabel(locale, status)}”`,
      ),
    );
  }

  return (
    <>
      <PageHeader
        title={t(locale, "Operazioni", "Operations")}
        description={t(
          locale,
          "Attività interne e richieste manutenzione.",
          "Internal tasks and maintenance requests.",
        )}
        crumbs={[
          { label: "Residence OS", href: "/" },
          { label: t(locale, "Gestione", "Manage"), href: "/manage" },
          { label: t(locale, "Operazioni", "Operations") },
        ]}
        actions={
          section === "tasks" ? (
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => setView(view === "board" ? "list" : "board")}>
                {view === "board" ? (
                  <LayoutList className="mr-1 h-3.5 w-3.5" />
                ) : (
                  <Kanban className="mr-1 h-3.5 w-3.5" />
                )}
                {view === "board"
                  ? t(locale, "Lista", "List")
                  : t(locale, "Board", "Board")}
              </Button>
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="mr-1 h-3.5 w-3.5" />
                {t(locale, "Nuova attività", "New task")}
              </Button>
            </div>
          ) : null
        }
      />

      <div className="space-y-4 p-4 md:p-6">
        <Tabs
          tabs={[
            { id: "tasks", label: t(locale, "Attività", "Tasks") },
            { id: "maintenance", label: t(locale, "Manutenzione", "Maintenance") },
          ]}
          value={section}
          onChange={(id) => setSection(id as "tasks" | "maintenance")}
        />

        {section === "tasks" ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <select
                className={cn(selectClass, "w-auto min-w-[160px]")}
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as TaskCategory | "all")}
              >
                <option value="all">{t(locale, "Tutte le categorie", "All categories")}</option>
                {TASK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {categoryLabel(locale, c)}
                  </option>
                ))}
              </select>
              <div className="flex rounded-md border border-[var(--border)] p-0.5" role="group" aria-label={t(locale, "Filtra per priorità", "Filter by priority")}>
                {(["all", ...[...PRIORITY_ORDER].reverse()] as const).map((p) => (
                  <Button
                    key={p}
                    type="button"
                    size="sm"
                    variant={priorityFilter === p ? "default" : "ghost"}
                    aria-pressed={priorityFilter === p}
                    onClick={() => setPriorityFilter(p)}
                  >
                    {p === "all" ? t(locale, "Tutte", "All") : priorityLabel(locale, p)}
                  </Button>
                ))}
              </div>
              <Badge variant="outline">
                {filteredTasks.length} {t(locale, "attività", "tasks")}
              </Badge>
              {view === "board" ? (
                <span className="text-xs text-[var(--muted)]">
                  {t(
                    locale,
                    "Trascina una scheda per cambiarne lo stato.",
                    "Drag a card to change its status.",
                  )}
                </span>
              ) : null}
            </div>

            {view === "board" ? (
              <div className="grid gap-3 md:grid-cols-3">
                {TASK_COLUMNS.map((col) => {
                  const columnTasks = filteredTasks.filter((entry) => entry.task.status === col);
                  return (
                    <TaskColumn
                      key={col}
                      title={taskStatusLabel(locale, col)}
                      count={columnTasks.length}
                      over={dragOver === col && draggingId !== null}
                      onDragOver={() => setDragOver(col)}
                      onDragLeave={() => setDragOver((v) => (v === col ? null : v))}
                      onDrop={(id) => dropOn(col, id ?? draggingId)}
                    >
                      <div className="space-y-2">
                        {columnTasks.map(({ task: tsk, priority: effective }) => (
                          <TaskCard
                            key={tsk.id}
                            task={tsk}
                            priority={effective}
                            locale={locale}
                            dragging={draggingId === tsk.id}
                            onOpen={openTask}
                            onDetails={setSelectedTaskId}
                            onDragStart={setDraggingId}
                            onDragEnd={() => {
                              setDraggingId(null);
                              setDragOver(null);
                            }}
                          />
                        ))}
                      </div>
                    </TaskColumn>
                  );
                })}
              </div>
            ) : (
              <Card>
                <CardContent className="divide-y divide-[var(--border)] p-0">
                  {filteredTasks.map(({ task: tsk, priority: effective }) => (
                    <div
                      key={tsk.id}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--surface-muted)]/40"
                    >
                      <button type="button" className="min-w-0 flex-1 text-left" onClick={() => openTask(tsk)}>
                      <div>
                        <div className="text-sm font-medium">{tsk.title}</div>
                        <div className="text-xs text-[var(--muted)]">
                          {categoryLabel(locale, tsk.category)} · {tsk.assignee}
                          {tsk.dueDate ? ` · ${tsk.dueDate}` : ""}
                        </div>
                      </div>
                      </button>
                      <div className="flex shrink-0 items-center gap-2">
                        <StatusBadge value={effective} />
                        <Badge variant="outline">{taskStatusLabel(locale, tsk.status)}</Badge>
                        <Button size="sm" variant="ghost" onClick={() => setSelectedTaskId(tsk.id)}>
                          {t(locale, "Dettagli", "Details")}
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </>
        ) : (
          <MaintenancePanel locale={locale} highlightId={params.get("request")} />
        )}

        <aside className="flex items-center gap-3 rounded-md border border-[var(--border)] bg-[var(--surface)] p-3">
          <div className="relative h-[88px] w-[140px] shrink-0 overflow-hidden rounded-md bg-[var(--surface-muted)]">
            <PropertyPhoto id="property-hero" locale={locale} sizes="140px" />
          </div>
          <div className="min-w-0 text-xs leading-relaxed text-[var(--muted)]">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--foreground)]">
              {t(locale, "Contesto immobile", "Property context")}
            </div>
            {t(
              locale,
              "Fotografia degli spazi comuni di Via Marconi. Non è evidenza di una segnalazione di manutenzione.",
              "Photograph of Via Marconi common spaces. It is not evidence of a maintenance report.",
            )}
          </div>
        </aside>
      </div>

      <Drawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={t(locale, "Nuova attività", "New task")}
        widthClass="w-[min(92vw,40rem)]"
      >
        <CreateTaskForm locale={locale} onClose={() => setCreateOpen(false)} />
      </Drawer>

      {selectedTaskId ? (
        <TaskDetailDrawer
          taskId={selectedTaskId}
          locale={locale}
          onClose={() => setSelectedTaskId(null)}
        />
      ) : null}
    </>
  );
}

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="mb-1 block text-xs text-[var(--muted)]">{label}</label>
      {children}
    </div>
  );
}

function TaskColumn({
  title,
  count,
  over,
  onDragOver,
  onDragLeave,
  onDrop,
  children,
}: {
  title: string;
  count: number;
  over: boolean;
  onDragOver: () => void;
  onDragLeave: () => void;
  onDrop: (taskId: string | null) => void;
  children: React.ReactNode;
}) {
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        onDragOver();
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onDragLeave();
      }}
      onDrop={(e) => {
        e.preventDefault();
        onDrop(e.dataTransfer.getData("text/plain") || null);
      }}
      className={cn(
        "min-h-[160px] rounded-lg border bg-[var(--surface-muted)]/20 p-2 transition-colors",
        over ? "border-[var(--accent)] bg-[var(--accent-soft)]/40" : "border-[var(--border)]",
      )}
    >
      <div className="mb-2 flex items-center justify-between px-1">
        <span className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
          {title}
        </span>
        <Badge variant="secondary">{count}</Badge>
      </div>
      {children}
    </div>
  );
}

function CommentMeta({
  date,
  dateLocale,
}: {
  date: string;
  locale?: Locale;
  dateLocale: typeof it;
}) {
  return (
    <span className="text-[10px] text-[var(--muted)]">
      {format(parseISO(date), "d MMM HH:mm", { locale: dateLocale })}
    </span>
  );
}

function CommentInput({
  locale,
  value,
  onChange,
  onPost,
}: {
  locale: Locale;
  value: string;
  onChange: (v: string) => void;
  onPost: () => void;
}) {
  return (
    <div className="mt-2 flex gap-2">
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={2}
        placeholder={t(locale, "Aggiungi nota…", "Add a note…")}
        className="min-h-0 flex-1"
      />
      <Button size="sm" className="shrink-0" onClick={onPost}>
        {t(locale, "Invia", "Send")}
      </Button>
    </div>
  );
}