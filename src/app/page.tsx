"use client";

import Link from "next/link";
import { Building2, UserRound, Users } from "lucide-react";
import { PropertyLogo, PropertyPhoto } from "@/components/media/property-photo";
import { Button } from "@/components/ui/button";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { useResidenceStore } from "@/store/use-residence-store";

export default function DemoEntryPage() {
  const locale = useResidenceStore((s) => s.locale);
  const property = useResidenceStore((s) => s.property);
  const setRole = useResidenceStore((s) => s.setRole);
  const t = getDictionary(locale);

  return (
    <div className="relative flex min-h-full flex-1 flex-col bg-[var(--brand-warm)]">
      <main className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-5 py-16">
        <div className="flex items-center gap-3">
          <PropertyLogo className="h-10 w-[6.5rem]" />
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--brand-petrol)]">
            {t.brand}
          </p>
        </div>
        <div className="mt-6 grid items-center gap-4 sm:grid-cols-[140px_minmax(0,1fr)]">
          <div className="relative h-[88px] w-[140px] overflow-hidden rounded-md bg-[var(--surface-muted)]">
            <PropertyPhoto
              id="property-hero"
              locale={locale}
              sizes="140px"
              preload
              className="object-center"
            />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--foreground)] sm:text-[1.75rem]">
            {t.demo.tagline}
          </h1>
        </div>
        <p className="mt-2 text-sm text-[var(--foreground)]">
          {property.name}
          <span className="text-[var(--muted)]"> · {property.operator}</span>
        </p>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--muted)]">
          {t.demo.subtitle}
        </p>

        <div className="mt-8 grid gap-2 sm:grid-cols-3">
          <Button asChild size="lg" className="h-12 justify-start" onClick={() => setRole("manager")}>
            <Link href="/manage">
              <Building2 className="h-4 w-4" />
              {t.demo.enterManage}
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="h-12 justify-start"
            onClick={() => setRole("applicant")}
          >
            <Link href="/applicant">
              <UserRound className="h-4 w-4" />
              {t.demo.enterApplicant}
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="h-12 justify-start"
            onClick={() => setRole("resident")}
          >
            <Link href="/resident">
              <Users className="h-4 w-4" />
              {t.demo.enterResident}
            </Link>
          </Button>
        </div>

        <dl className="mt-10 grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-6 sm:grid-cols-5">
          {[
            [property.apartments, t.common.apartments],
            [property.rooms, t.common.rooms],
            [property.beds, t.common.beds],
            [property.singleRooms, t.common.singles],
            [property.twinRooms, t.common.twins],
          ].map(([value, label]) => (
            <div key={String(label)}>
              <dt className="text-[11px] uppercase tracking-wide text-[var(--muted)]">
                {label}
              </dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums text-[var(--foreground)]">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </main>
    </div>
  );
}
