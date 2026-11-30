import { addBusinessDays, differenceInCalendarDays, format, isAfter, parseISO } from "date-fns";
import type { Payment } from "@/lib/types";

/** Days of working time allowed after the due date before a still-unpaid transfer is overdue. */
export const OVERDUE_AFTER_BUSINESS_DAYS = 5;
/** First reminder goes out this many days before the due date. */
export const REMINDER_LEAD_DAYS = 7;

export type PaymentReminder = {
  paymentId: string;
  /** `before`: a week ahead; `due`: on the due date; `after`: every day past it. */
  kind: "before" | "due" | "after";
  /** Days until the due date (negative once past). */
  days: number;
  /** True when this run also turns a pending payment into overdue. */
  becomesOverdue: boolean;
};

/**
 * Reminders owed to payers on `today`: a week before the due date, on the due date, and every
 * day after it. A payment still unpaid (and without a receipt) five working days after the
 * due date becomes overdue. A payment is reminded at most once per day (`lastAutoReminderOn`).
 */
export function derivePaymentReminders(payments: Payment[], today: Date): PaymentReminder[] {
  const todayKey = format(today, "yyyy-MM-dd");
  const out: PaymentReminder[] = [];
  for (const p of payments) {
    if (p.status !== "pending" && p.status !== "overdue") continue;
    if (p.lastAutoReminderOn === todayKey) continue;
    const due = parseISO(p.dueDate);
    const days = differenceInCalendarDays(due, today);
    const becomesOverdue =
      p.status === "pending" && isAfter(today, addBusinessDays(due, OVERDUE_AFTER_BUSINESS_DAYS));
    if (days === REMINDER_LEAD_DAYS) out.push({ paymentId: p.id, kind: "before", days, becomesOverdue });
    else if (days === 0) out.push({ paymentId: p.id, kind: "due", days, becomesOverdue });
    else if (days < 0) out.push({ paymentId: p.id, kind: "after", days, becomesOverdue });
    else if (becomesOverdue) out.push({ paymentId: p.id, kind: "after", days, becomesOverdue });
  }
  return out;
}
