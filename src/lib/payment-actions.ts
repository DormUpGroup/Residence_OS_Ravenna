import type { Payment } from "@/lib/types";

/**
 * What staff may do with a payment. "Verify" means a bank receipt was attached; with no
 * receipt the only honest actions are to remind the payer, or to record that the money
 * arrived anyway ("mark as received").
 */
export type PaymentStaffAction = "remind" | "mark_received" | "verify" | "decline";

export function paymentStaffActions(payment: Pick<Payment, "status">): PaymentStaffAction[] {
  switch (payment.status) {
    case "pending":
    case "overdue":
      return ["remind", "mark_received"];
    case "proof_submitted":
      return ["verify", "decline"];
    default:
      return [];
  }
}
