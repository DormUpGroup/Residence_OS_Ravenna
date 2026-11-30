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
import { usePathname } from "next/navigation";
import { PortalShell } from "@/components/layout/portal-shell";
import { PropertyLogo } from "@/components/media/property-photo";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { useResidenceStore } from "@/store/use-residence-store";

export default function ApplicantLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = useResidenceStore((s) => s.locale);
  const t = getDictionary(locale);
  const pathname = usePathname();

  // The invite form comes before any application exists, so it has no portal menu.
  if (pathname.startsWith("/applicant/welcome")) {
    return (
      <div className="flex min-h-full flex-1 flex-col bg-[var(--brand-warm)]">
        <header className="border-b border-[var(--border)] border-t-[3px] border-t-[var(--brand-lime)] bg-[var(--surface)]">
          <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-3">
            <PropertyLogo className="h-8 w-[4.75rem] shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] font-medium uppercase tracking-wide text-[var(--brand-petrol)]">
                {t.brand}
              </div>
              <div className="truncate text-sm font-semibold">{t.applicant.title}</div>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-5 pb-24">{children}</main>
      </div>
    );
  }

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
