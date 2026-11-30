"use client";

import Link from "next/link";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { ArrowRight, MessageSquare } from "lucide-react";
import { ProgressTimeline } from "@/components/applicant/progress-timeline";
import { PropertyLogo, PropertyPhoto } from "@/components/media/property-photo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useActiveApplicant } from "@/hooks/use-active-applicant";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { applicationStatusLabel } from "@/lib/selectors";

export default function ApplicantHomePage() {
  const { locale, applicant, application, next, messages } = useActiveApplicant();
  const t = getDictionary(locale);
  const dateLocale = locale === "it" ? it : enUS;
  const latest = [...messages].reverse()[0];

  if (!applicant || !application) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t.applicant.yourApplication}</CardTitle>
          <CardDescription>{t.applicant.noApplication}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <section className="grid gap-4 md:grid-cols-2 md:items-stretch">
        <div className="relative h-[200px] overflow-hidden rounded-lg bg-[var(--surface-muted)] md:h-auto md:min-h-[220px]">
          <PropertyPhoto
            id="social-plaza"
            locale={locale}
            sizes="(max-width: 768px) 100vw, 480px"
            preload
            className="object-center"
          />
          <div className="absolute left-3 top-3 rounded-md bg-[var(--surface)] px-2 py-1">
            <PropertyLogo className="h-7 w-[4.25rem]" />
          </div>
        </div>
        <div className="flex flex-col justify-center gap-3">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--brand-petrol)]">
              Via Marconi — A Student Place
            </p>
            <h1 className="text-xl font-semibold tracking-tight text-[var(--foreground)]">
              {t.applicant.welcome}, {applicant.firstName}
            </h1>
            <p className="text-sm text-[var(--muted)]">{t.applicant.description}</p>
          </div>
          {next ? (
            <Button
              asChild
              variant="outline"
              size="lg"
              className="w-full border-2 !border-[var(--accent)] bg-transparent !text-[var(--accent)] hover:bg-[var(--accent-soft)]"
            >
              <Link href={next.href}>
                {locale === "it" ? next.label.it : next.label.en}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          ) : null}
        </div>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>{t.applicant.progress}</CardTitle>
        </CardHeader>
        <CardContent>
          <ProgressTimeline status={application.status} locale={locale} />
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>{t.applicant.yourApplication}</CardTitle>
              <Badge>{applicationStatusLabel(application.status, locale)}</Badge>
            </div>
            <CardDescription>
              {applicant.firstName} {applicant.lastName}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-[var(--muted)]">{t.applicant.requestedAccommodation}</span>
              <span className="font-medium capitalize">
                {application.preferredRoomType === "single"
                  ? t.applicant.single
                  : t.applicant.twin}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-[var(--muted)]">{t.applicant.preferredDates}</span>
              <span className="text-right font-medium">
                {format(parseISO(application.preferredMoveIn), "d MMM yyyy", {
                  locale: dateLocale,
                })}{" "}
                →{" "}
                {format(parseISO(application.preferredMoveOut), "d MMM yyyy", {
                  locale: dateLocale,
                })}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-[var(--accent)]" />
              <CardTitle>{t.applicant.latestMessage}</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {latest ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
                  <span className="font-medium text-[var(--foreground)]">
                    {latest.senderName}
                  </span>
                  <span>
                    {format(parseISO(latest.sentAt), "d MMM · HH:mm", {
                      locale: dateLocale,
                    })}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-[var(--foreground)]">
                  {latest.body}
                </p>
                <Button asChild variant="outline" size="sm">
                  <Link href="/applicant/messages">{t.nav.messages}</Link>
                </Button>
              </div>
            ) : (
              <p className="text-sm text-[var(--muted)]">{t.applicant.noMessages}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
