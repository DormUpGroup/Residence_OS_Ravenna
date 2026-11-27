"use client";

import { Badge } from "@/components/ui/badge";
import { useResidenceStore } from "@/store/use-residence-store";

type Tone = "default" | "secondary" | "outline" | "warning" | "danger" | "info";

const toneMap: Record<string, Tone> = {
  occupied: "default",
  available: "secondary",
  reserved: "warning",
  pending: "warning",
  paid: "default",
  overdue: "danger",
  open: "warning",
  doing: "warning",
  todo: "secondary",
  done: "default",
  active: "default",
  leaving: "warning",
  alumni: "secondary",
  approved: "default",
  rejected: "danger",
  required: "secondary",
  submitted: "warning",
  under_review: "warning",
  assigned: "warning",
  in_progress: "warning",
  resolved: "default",
  closed: "secondary",
  proof_submitted: "warning",
  renewal_requested: "warning",
  maintenance: "danger",
  departing: "info",
  offer_sent: "warning",
  documents_pending: "warning",
  deposit_pending: "warning",
  contract_ready: "default",
  checked_in: "default",
  confirmed: "default",
  demo: "secondary",
  not_configured: "outline",
  vendor_unknown: "warning",
  expired: "danger",
  inactive: "secondary",
  ending_soon: "warning",
  // Task / maintenance priority — soft tint only
  high: "danger",
  medium: "warning",
  low: "secondary",
  urgent: "danger",
};

const labels: Record<string, { it: string; en: string }> = {
  occupied: { it: "Occupato", en: "Occupied" },
  available: { it: "Libero", en: "Available" },
  reserved: { it: "Riservato", en: "Reserved" },
  pending: { it: "In attesa", en: "Pending" },
  paid: { it: "Pagato", en: "Paid" },
  overdue: { it: "Scaduto", en: "Overdue" },
  open: { it: "Aperto", en: "Open" },
  doing: { it: "In corso", en: "Doing" },
  todo: { it: "Da fare", en: "To do" },
  done: { it: "Fatto", en: "Done" },
  active: { it: "Attivo", en: "Active" },
  leaving: { it: "In partenza", en: "Leaving" },
  alumni: { it: "Ex residente", en: "Alumni" },
  approved: { it: "Approvato", en: "Approved" },
  rejected: { it: "Rifiutato", en: "Rejected" },
  submitted: { it: "Inviata", en: "Submitted" },
  under_review: { it: "In revisione", en: "Under review" },
  assigned: { it: "Assegnata", en: "Assigned" },
  in_progress: { it: "In corso", en: "In progress" },
  resolved: { it: "Risolta", en: "Resolved" },
  closed: { it: "Chiusa", en: "Closed" },
  maintenance: { it: "Fuori servizio", en: "Out of service" },
  departing: { it: "In partenza", en: "Departing" },
  demo: { it: "Attivo", en: "Active" },
  not_configured: { it: "Non configurato", en: "Not configured" },
  vendor_unknown: { it: "Fornitore sconosciuto", en: "Vendor unknown" },
  proof_submitted: { it: "Prova inviata", en: "Proof submitted" },
  expired: { it: "Scaduto", en: "Expired" },
  inactive: { it: "Inattivo", en: "Inactive" },
  ending_soon: { it: "In scadenza", en: "Ending soon" },
  high: { it: "Alta", en: "High" },
  medium: { it: "Media", en: "Medium" },
  low: { it: "Bassa", en: "Low" },
  urgent: { it: "Urgente", en: "Urgent" },
};

export function StatusBadge({ value }: { value: string }) {
  const locale = useResidenceStore((s) => s.locale);
  const key = value.toLowerCase().replace(/\s+/g, "_");
  const variant = toneMap[key] ?? "outline";
  const label = labels[key]?.[locale] ?? value.replaceAll("_", " ");
  return <Badge variant={variant}>{label}</Badge>;
}
