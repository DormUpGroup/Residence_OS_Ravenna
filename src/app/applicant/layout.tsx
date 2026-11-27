"use client";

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
        { href: "/applicant", label: t.nav.myApplication },
        { href: "/applicant/offer", label: t.nav.offer },
        { href: "/applicant/documents", label: t.nav.documents },
        { href: "/applicant/payments", label: t.nav.payments },
        { href: "/applicant/contract", label: t.nav.contract },
        { href: "/applicant/arrival", label: t.nav.arrival },
        { href: "/applicant/messages", label: t.nav.messages },
        { href: "/applicant/profile", label: t.nav.profile },
      ]}
    >
      {children}
    </PortalShell>
  );
}
