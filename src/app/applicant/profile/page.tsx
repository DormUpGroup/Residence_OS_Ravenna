"use client";

import Link from "next/link";
import { PropertyPhoto } from "@/components/media/property-photo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useActiveApplicant } from "@/hooks/use-active-applicant";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { stayReasonLabel } from "@/lib/i18n/enum-labels";
import { applicationStatusLabel } from "@/lib/selectors";
import { useResidenceStore } from "@/store/use-residence-store";

export default function ApplicantProfilePage() {
  const { locale, applicant, application, linkedResident } = useActiveApplicant();
  const setRole = useResidenceStore((s) => s.setRole);
  const setActiveResidentId = useResidenceStore((s) => s.setActiveResidentId);
  const t = getDictionary(locale);

  if (!applicant) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t.applicant.profileTitle}</CardTitle>
          <CardDescription>{t.applicant.noApplication}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <section className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">
          {t.applicant.profileTitle}
        </h1>
        <p className="text-sm text-[var(--muted)]">{t.applicant.demoPersona}</p>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>
            {applicant.firstName} {applicant.lastName}
          </CardTitle>
          <CardDescription>
            {application
              ? applicationStatusLabel(application.status, locale)
              : t.applicant.noApplication}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-[var(--muted)]">{t.applicant.email}</span>
            <span className="text-right font-medium">{applicant.email}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-[var(--muted)]">{t.applicant.phone}</span>
            <span className="font-medium">{applicant.phone}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-[var(--muted)]">{t.applicant.nationality}</span>
            <span className="font-medium">{applicant.nationality}</span>
          </div>
          {applicant.stayReason ? (
            <div className="flex justify-between gap-3">
              <span className="text-[var(--muted)]">
                {locale === "it" ? "Motivo del soggiorno" : "Reason for the stay"}
              </span>
              <span className="text-right font-medium">
                {stayReasonLabel(locale, applicant.stayReason, applicant.stayReasonNote)}
              </span>
            </div>
          ) : null}
          {applicant.university ? (
            <div className="flex justify-between gap-3">
              <span className="text-[var(--muted)]">{t.applicant.university}</span>
              <span className="text-right font-medium">{applicant.university}</span>
            </div>
          ) : null}
          <div className="flex justify-between gap-3">
            <span className="text-[var(--muted)]">{t.applicant.roomType}</span>
            <span className="font-medium capitalize">
              {applicant.preferredRoomType === "single"
                ? t.applicant.single
                : t.applicant.twin}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        {linkedResident || application?.status === "checked_in" ? (
          <div className="relative h-28 bg-[var(--surface-muted)]">
            <PropertyPhoto
              id="social-plaza"
              locale={locale}
              sizes="(max-width: 768px) 100vw, 720px"
              className="object-center"
            />
          </div>
        ) : null}
        <CardHeader>
          <CardTitle>
            {locale === "it" ? "Transizione a residente" : "Resident transition"}
          </CardTitle>
          <CardDescription>{t.applicant.residentReady}</CardDescription>
        </CardHeader>
        <CardContent>
          {linkedResident || application?.status === "checked_in" ? (
            <Button asChild className="min-h-11 w-full">
              <Link
                href="/resident"
                onClick={() => {
                  if (linkedResident) setActiveResidentId(linkedResident.id);
                  setRole("resident");
                }}
              >
                {t.applicant.openResident}
              </Link>
            </Button>
          ) : (
            <p className="text-sm text-[var(--muted)]">
              {locale === "it"
                ? "Dopo il check-in dalla gestione, questo profilo diventa l'account residente collegato."
                : "After check-in by management, this profile becomes the linked resident account."}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
