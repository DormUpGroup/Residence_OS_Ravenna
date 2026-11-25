"use client";

import Link from "next/link";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { ArrowRight, MessageSquare } from "lucide-react";
import { ProgressTimeline } from "@/components/applicant/progress-timeline";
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
      <section className="space-y-1">
        <p className="text-xs font-medium uppercase tracking-wide text-[var(--accent)]">
          Via Marconi
        </p>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--foreground)]">
          {t.applicant.welcome}, {applicant.firstName}
        </h1>
        <p className="text-sm text-[var(--muted)]">{t.applicant.description}</p>
      </section>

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

      {next ? (
        <Card className="border-[var(--accent)]/30 bg-[var(--accent-soft)]/40">
          <CardHeader>
            <CardTitle>{t.applicant.nextAction}</CardTitle>
            <CardDescription>
              {locale === "it" ? next.label.it : next.label.en}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full" size="lg">
              <Link href={next.href}>
                {locale === "it" ? next.label.it : next.label.en}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>{t.applicant.progress}</CardTitle>
        </CardHeader>
        <CardContent>
          <ProgressTimeline status={application.status} locale={locale} />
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
  );
}
