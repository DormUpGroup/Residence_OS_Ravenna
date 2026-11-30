import { APPLICATION_PIPELINE } from "@/lib/types";
import type {
  Application,
  ApplicationStatus,
  ResidenceState,
  Task,
  TaskStatus,
  TaskTrigger,
} from "@/lib/types";
import { TASK_RULES, dueDateFromNow, taskTrigger } from "@/lib/task-priority";

/**
 * Keeps the administration task list in step with what happens on the platform. The store
 * calls `applyTaskAutomation(previous, next)` after every state change; it compares the two
 * snapshots and returns the updated task list (or null when nothing changed):
 *  - an event that needs staff action creates a task (deduplicated per record);
 *  - a staff action that serves a task moves it forward (todo -> doing -> done, never back).
 * Staff can still drag a card anywhere by hand; automation only ever moves tasks forward.
 */
type Ctx = {
  today: Date;
  now: string;
  newId: () => string;
};

const STATUS_RANK: Record<TaskStatus, number> = { todo: 0, doing: 1, done: 2 };
const appRank = (s: ApplicationStatus) => APPLICATION_PIPELINE.indexOf(s);
const PENDING_REVIEW = new Set(["under_review", "submitted", "pending"]);

type Match = { triggers: TaskTrigger[]; relatedId: string };

export function applyTaskAutomation(
  prev: ResidenceState,
  next: ResidenceState,
  ctx: Ctx,
): Task[] | null {
  let tasks = next.tasks;
  let changed = false;
  const t = (it: string, en: string) => (next.locale === "it" ? it : en);

  const isOpen = (task: Task) => task.status !== "done";
  const create = (
    trigger: TaskTrigger,
    input: { title: string; description?: string; relatedType: Task["relatedType"]; relatedId: string },
  ) => {
    const duplicate = tasks.some(
      (task) =>
        isOpen(task) && taskTrigger(task) === trigger && task.relatedId === input.relatedId,
    );
    if (duplicate) return;
    const rule = TASK_RULES[trigger];
    const task: Task = {
      id: ctx.newId(),
      title: input.title,
      description: input.description,
      status: "todo",
      priority: rule.base,
      category: rule.category,
      dueDate:
        rule.dueInDays === undefined ? undefined : dueDateFromNow(ctx.today, rule.dueInDays),
      assignee: rule.assignee,
      relatedType: input.relatedType,
      relatedId: input.relatedId,
      trigger,
      createdAt: ctx.now,
      checklist: [],
      comments: [],
    };
    tasks = [task, ...tasks];
    changed = true;
  };
  const advance = (match: Match, status: TaskStatus) => {
    const updated = tasks.map((task) =>
      task.relatedId === match.relatedId &&
      match.triggers.includes(taskTrigger(task)) &&
      STATUS_RANK[task.status] < STATUS_RANK[status]
        ? { ...task, status }
        : task,
    );
    if (updated.some((task, i) => task !== tasks[i])) {
      tasks = updated;
      changed = true;
    }
  };

  const applicantName = (applicantId?: string) => {
    const a = next.applicants.find((x) => x.id === applicantId);
    return a ? `${a.firstName} ${a.lastName}` : "";
  };
  const applicationFor = (applicantId: string): Application | undefined =>
    next.applications.find((a) => a.applicantId === applicantId);

  // Applications: new inquiry, accepted offer, contract ready, and stage progress.
  const prevApps = new Map(prev.applications.map((a) => [a.id, a]));
  for (const app of next.applications) {
    const before = prevApps.get(app.id);
    const name = applicantName(app.applicantId);
    if (!before) {
      if (app.status === "new_inquiry") {
        create("new_application", {
          title: t(`Nuova candidatura ${name}`, `New application ${name}`),
          relatedType: "application",
          relatedId: app.id,
        });
      }
      continue;
    }
    if (before.status === app.status) continue;
    const rank = appRank(app.status);
    if (rank >= appRank("availability_review") && rank < appRank("offer_sent")) {
      advance({ triggers: ["new_application"], relatedId: app.id }, "doing");
    }
    if (rank >= appRank("offer_sent")) {
      advance({ triggers: ["new_application"], relatedId: app.id }, "done");
    }
    if (
      before.status === "offer_sent" &&
      (app.status === "offer_accepted" || app.status === "documents_pending")
    ) {
      create("offer_accepted", {
        title: t(`Richiedere documenti a ${name}`, `Request documents from ${name}`),
        relatedType: "application",
        relatedId: app.id,
      });
    }
    if (rank >= appRank("deposit_pending") && app.status !== "rejected" && app.status !== "withdrawn") {
      advance({ triggers: ["offer_accepted", "documents_uploaded"], relatedId: app.id }, "done");
    }
    if (app.status === "contract_ready") {
      create("contract_ready", {
        title: t(`Confermare contratto ${name}`, `Confirm contract for ${name}`),
        relatedType: "application",
        relatedId: app.id,
      });
    }
    if (app.status === "confirmed") {
      advance({ triggers: ["contract_ready"], relatedId: app.id }, "done");
      advance({ triggers: ["check_in_prep"], relatedId: app.id }, "doing");
    }
    if (app.status === "checked_in") {
      advance({ triggers: ["contract_ready", "check_in_prep"], relatedId: app.id }, "done");
    }
  }

  // Applicant documents: a file waiting for review creates work; a reviewed one settles it.
  const prevDocs = new Map(prev.documents.map((d) => [d.id, d]));
  const touchedApplicants = new Set<string>();
  for (const doc of next.documents) {
    if (doc.ownerType !== "applicant") continue;
    const before = prevDocs.get(doc.id);
    if (before && before.reviewStatus === doc.reviewStatus && before.fileName === doc.fileName) continue;
    const application = applicationFor(doc.ownerId);
    if (!application) continue;
    if (PENDING_REVIEW.has(doc.reviewStatus)) {
      create("documents_uploaded", {
        title: t(
          `Revisionare documenti di ${applicantName(doc.ownerId)}`,
          `Review ${applicantName(doc.ownerId)}'s documents`,
        ),
        relatedType: "application",
        relatedId: application.id,
      });
    } else if (doc.reviewStatus === "approved" || doc.reviewStatus === "rejected") {
      touchedApplicants.add(doc.ownerId);
    }
  }
  for (const applicantId of touchedApplicants) {
    const application = applicationFor(applicantId);
    if (!application) continue;
    const stillPending = next.documents.some(
      (d) =>
        d.ownerType === "applicant" &&
        d.ownerId === applicantId &&
        PENDING_REVIEW.has(d.reviewStatus),
    );
    advance(
      { triggers: ["documents_uploaded"], relatedId: application.id },
      stillPending ? "doing" : "done",
    );
  }

  // Payments: a proof needs verifying; verification settles it (and any overdue reminder).
  const prevPayments = new Map(prev.payments.map((p) => [p.id, p]));
  for (const payment of next.payments) {
    const before = prevPayments.get(payment.id);
    if (!before || before.status === payment.status) continue;
    if (
      before.status === "proof_submitted" &&
      (payment.status === "pending" || payment.status === "overdue")
    ) {
      // A declined receipt ends the verification task; the payer must send a new one.
      advance({ triggers: ["payment_proof"], relatedId: payment.id }, "done");
    }
    if (payment.status === "proof_submitted") {
      const who = payment.residentId
        ? next.residents.find((r) => r.id === payment.residentId)
        : next.applicants.find((a) => a.id === payment.applicantId);
      const name = who ? `${who.firstName} ${who.lastName}` : "";
      create("payment_proof", {
        title: t(`Verificare pagamento di ${name}`, `Verify ${name}'s payment`),
        relatedType: "payment",
        relatedId: payment.id,
      });
      advance({ triggers: ["overdue_payment"], relatedId: payment.id }, "doing");
    } else if (payment.status === "paid") {
      advance({ triggers: ["payment_proof", "overdue_payment"], relatedId: payment.id }, "done");
    }
  }

  // Messages: an incoming one needs a reply; a staff reply settles it; reading it starts it.
  const prevMessageIds = new Set(prev.messages.map((m) => m.id));
  const conversations = new Map(next.conversations.map((c) => [c.id, c]));
  for (const message of next.messages) {
    if (prevMessageIds.has(message.id) || message.isInternalNote) continue;
    const conversation = conversations.get(message.conversationId);
    if (!conversation) continue;
    if (message.sender === "staff") {
      advance(
        { triggers: ["applicant_message", "resident_message"], relatedId: conversation.id },
        "done",
      );
    } else if (message.sender === "applicant" || message.sender === "resident") {
      create(message.sender === "applicant" ? "applicant_message" : "resident_message", {
        title: t(`Rispondere a ${message.senderName}`, `Reply to ${message.senderName}`),
        description: conversation.subject,
        relatedType: "conversation",
        relatedId: conversation.id,
      });
    }
  }
  const prevConversations = new Map(prev.conversations.map((c) => [c.id, c]));
  for (const conversation of next.conversations) {
    const before = prevConversations.get(conversation.id);
    if (before && before.unreadCount > 0 && conversation.unreadCount === 0) {
      advance(
        { triggers: ["applicant_message", "resident_message"], relatedId: conversation.id },
        "doing",
      );
    }
  }

  // Stay changes reviewed, residents who left.
  const prevChanges = new Map(prev.stayChangeRequests.map((r) => [r.id, r]));
  for (const request of next.stayChangeRequests) {
    const before = prevChanges.get(request.id);
    if (before && before.status === "pending" && request.status !== "pending" && request.contractId) {
      advance({ triggers: ["stay_extension", "stay_departure"], relatedId: request.contractId }, "done");
    }
  }
  const prevResidents = new Map(prev.residents.map((r) => [r.id, r]));
  for (const resident of next.residents) {
    const before = prevResidents.get(resident.id);
    if (before && before.status !== "alumni" && resident.status === "alumni") {
      advance({ triggers: ["check_out_prep"], relatedId: resident.id }, "done");
    }
  }

  return changed ? tasks : null;
}
