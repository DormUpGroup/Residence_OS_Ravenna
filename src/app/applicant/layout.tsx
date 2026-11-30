"use client";

import {
  CalendarCheck,
  ClipboardList,
  FileSignature,
  FileText,
  MessageCircle,
  Receipt,
  Tag,
  UserRound,
} from "lucide-react";
import { PortalShell } from "@/components/layout/portal-shell";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { useResidenceStore } from "@/store/use-residence-store";

export default function ApplicantLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = useResidenceStore((s) => s.locale);
  const t = getDictionary(locale);

  return (
    <PortalShell
      variant="applicant"
      wideRoutes={["/applicant", "/applicant/offer", "/applicant/documents", "/applicant/arrival"]}
      nav={[
        { href: "/applicant", label: t.nav.myApplication, icon: ClipboardList },
        { href: "/applicant/offer", label: t.nav.offer, icon: Tag },
        { href: "/applicant/documents", label: t.nav.documents, icon: FileText },
        { href: "/applicant/payments", label: t.nav.payments, icon: Receipt },
        { href: "/applicant/contract", label: t.nav.contract, icon: FileSignature },
        { href: "/applicant/arrival", label: t.nav.arrival, icon: CalendarCheck },
        { href: "/applicant/messages", label: t.nav.messages, icon: MessageCircle },
        { href: "/applicant/profile", label: t.nav.profile, icon: UserRound },
      ]}
    >
      {children}
    </PortalShell>
  );
}
