import { addDays, differenceInCalendarDays, format, isBefore, parseISO } from "date-fns";
import type {
  ResidenceState,
  Task,
  TaskCategory,
  TaskPriority,
  TaskStatus,
  TaskTrigger,
} from "@/lib/types";

/**
 * Urgency ranking for administration work. Every event that needs staff action maps to a
 * trigger; the table below is the one place that says how urgent each trigger is, when it is
 * due and which task category it belongs to. `computeTaskPriority` then moves the base level
 * with the deadline (overdue rises, far away falls), against the demo clock passed in.
 */
export const PRIORITY_ORDER: readonly TaskPriority[] = ["low", "medium", "high", "urgent"];

type Rule = {
  base: TaskPriority;
  category: TaskCategory;
  /** Days from the event until the task is due. Absent: the due date comes from the record. */
  dueInDays?: number;
  assignee: string;
};

export const TASK_RULES: Record<TaskTrigger, Rule> = {
  overdue_payment: { base: "high", category: "payment_follow_up", assignee: "Alberto" },
  payment_proof: { base: "high", category: "payment_follow_up", dueInDays: 1, assignee: "Alberto" },
  offer_accepted: { base: "high", category: "document_review", dueInDays: 1, assignee: "Marianna" },
  check_in_prep: { base: "high", category: "check_in", assignee: "Alberto" },
  documents_uploaded: { base: "medium", category: "document_review", dueInDays: 2, assignee: "Marianna" },
  contract_ready: { base: "medium", category: "contract_renewal", dueInDays: 2, assignee: "Marianna" },
  new_application: { base: "medium", category: "document_review", dueInDays: 2, assignee: "Marianna" },
  applicant_message: { base: "medium", category: "other", dueInDays: 1, assignee: "Marianna" },
  resident_message: { base: "medium", category: "other", dueInDays: 1, assignee: "Marianna" },
  maintenance: { base: "medium", category: "maintenance", assignee: "Alberto" },
  stay_departure: { base: "medium", category: "check_out", dueInDays: 3, assignee: "Marianna" },
  stay_extension: { base: "medium", category: "contract_renewal", dueInDays: 5, assignee: "Marianna" },
  check_out_prep: { base: "medium", category: "check_out", assignee: "Alberto" },
  manual: { base: "medium", category: "other", assignee: "Marianna" },
};

/** SLA by maintenance request priority: due-in-days. Urgent work is due the same day. */
export const MAINTENANCE_DUE_DAYS: Record<TaskPriority, number> = {
  urgent: 0,
  high: 1,
  medium: 3,
  low: 7,
};

const CATEGORY_TRIGGER: Record<TaskCategory, TaskTrigger> = {
  payment_follow_up: "overdue_payment",
  check_in: "check_in_prep",
  check_out: "check_out_prep",
  document_review: "documents_uploaded",
  maintenance: "maintenance",
  contract_renewal: "stay_extension",
  cleaning: "manual",
  other: "manual",
};

/** Tasks saved before triggers existed (or created by hand) are classified from their category. */
export function taskTrigger(task: Task): TaskTrigger {
  return task.trigger ?? CATEGORY_TRIGGER[task.category];
}

export function dueDateFromNow(today: Date, days: number) {
  return format(addDays(today, days), "yyyy-MM-dd");
}

const rank = (p: TaskPriority) => PRIORITY_ORDER.indexOf(p);
const clamp = (n: number) => PRIORITY_ORDER[Math.max(0, Math.min(PRIORITY_ORDER.length - 1, n))];

export type PriorityReason = { it: string; en: string };

/** Automatic urgency: the trigger's base level, moved by how close the deadline is. */
export function computeTaskPriority(
  task: Task,
  today: Date,
): { priority: TaskPriority; reason: PriorityReason } {
  const trigger = taskTrigger(task);
  // A maintenance task carries the priority of its request as its base.
  const base = trigger === "maintenance" ? task.priority : TASK_RULES[trigger].base;
  if (!task.dueDate) {
    return { priority: base, reason: { it: "Priorità dell'evento", en: "Event priority" } };
  }
  const days = differenceInCalendarDays(parseISO(task.dueDate), today);
  if (days < 0) {
    return {
      priority: clamp(rank(base) + 2),
      reason: { it: `Scaduta da ${-days} gg`, en: `Overdue by ${-days} d` },
    };
  }
  if (days === 0) {
    return {
      priority: clamp(rank(base) + 1),
      reason: { it: "In scadenza oggi", en: "Due today" },
    };
  }
  if (days > 14) {
    return {
      priority: clamp(rank(base) - 1),
      reason: { it: "Scadenza lontana", en: "Deadline far away" },
    };
  }
  return {
    priority: base,
    reason: { it: `Scade tra ${days} gg`, en: `Due in ${days} d` },
  };
}

export function effectiveTaskPriority(task: Task, today: Date): TaskPriority {
  return task.priorityLocked ? task.priority : computeTaskPriority(task, today).priority;
}

const STATUS_ORDER: Record<TaskStatus, number> = { todo: 0, doing: 1, done: 2 };

/** Most urgent first, then earliest due date, then newest. */
export function compareTasks(a: Task, b: Task, today: Date) {
  const byPriority = rank(effectiveTaskPriority(b, today)) - rank(effectiveTaskPriority(a, today));
  if (byPriority !== 0) return byPriority;
  const byDue = (a.dueDate ?? "9999-12-31").localeCompare(b.dueDate ?? "9999-12-31");
  if (byDue !== 0) return byDue;
  return b.createdAt.localeCompare(a.createdAt) || STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
}

/**
 * Time-based tasks that no store action creates because nothing "happens" on those dates:
 * overdue rent, upcoming check-in and upcoming check-out. Already-tracked work (any task with
 * the same trigger and related record, open or done) is not repeated.
 */
export type ScheduledTaskSeed = Pick<
  Task,
  "title" | "description" | "category" | "dueDate" | "assignee" | "relatedType" | "relatedId" | "trigger"
>;

export function deriveScheduledTasks(
  state: Pick<
    ResidenceState,
    "payments" | "residents" | "reservations" | "applicants" | "applications" | "tasks" | "beds"
  >,
  today: Date,
  locale: "it" | "en",
): ScheduledTaskSeed[] {
  const seeds: ScheduledTaskSeed[] = [];
  const t = (it: string, en: string) => (locale === "it" ? it : en);
  const has = (trigger: TaskTrigger, relatedId: string) =>
    state.tasks.some((task) => taskTrigger(task) === trigger && task.relatedId === relatedId);
  const personName = (residentId?: string, applicantId?: string) => {
    const r = state.residents.find((x) => x.id === residentId);
    const a = state.applicants.find((x) => x.id === applicantId);
    const who = r ?? a;
    return who ? `${who.firstName} ${who.lastName}` : "";
  };

  for (const p of state.payments) {
    if (p.status !== "overdue" || has("overdue_payment", p.id)) continue;
    seeds.push({
      title: t(`Sollecito pagamento ${personName(p.residentId, p.applicantId)}`, `Payment reminder ${personName(p.residentId, p.applicantId)}`),
      category: TASK_RULES.overdue_payment.category,
      dueDate: p.dueDate,
      assignee: TASK_RULES.overdue_payment.assignee,
      relatedType: "payment",
      relatedId: p.id,
      trigger: "overdue_payment",
    });
  }

  for (const r of state.reservations) {
    if (r.status === "cancelled" || r.status === "expired" || r.residentId) continue;
    const days = differenceInCalendarDays(parseISO(r.startDate), today);
    const application = state.applications.find((a) => a.applicantId === r.applicantId);
    if (!application || days < 0 || days > 7 || has("check_in_prep", application.id)) continue;
    const bed = state.beds.find((b) => b.id === r.bedId);
    seeds.push({
      title: t(
        `Preparazione check-in ${personName(undefined, r.applicantId)}`,
        `Check-in prep ${personName(undefined, r.applicantId)}`,
      ),
      description: bed?.code,
      category: TASK_RULES.check_in_prep.category,
      dueDate: format(addDays(parseISO(r.startDate), -1), "yyyy-MM-dd"),
      assignee: TASK_RULES.check_in_prep.assignee,
      relatedType: "application",
      relatedId: application.id,
      trigger: "check_in_prep",
    });
  }

  for (const res of state.residents) {
    if (res.status === "alumni") continue;
    const end = parseISO(res.moveOut);
    if (isBefore(end, today) || differenceInCalendarDays(end, today) > 14) continue;
    if (has("check_out_prep", res.id)) continue;
    seeds.push({
      title: t(
        `Preparazione check-out ${res.firstName} ${res.lastName}`,
        `Check-out prep ${res.firstName} ${res.lastName}`,
      ),
      category: TASK_RULES.check_out_prep.category,
      dueDate: format(addDays(end, -3), "yyyy-MM-dd"),
      assignee: TASK_RULES.check_out_prep.assignee,
      relatedType: "resident",
      relatedId: res.id,
      trigger: "check_out_prep",
    });
  }
  return seeds;
}
