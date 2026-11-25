"use client";

import { PageHeader } from "@/components/manage/page-header";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { Locale } from "@/lib/types";
import { useResidenceStore } from "@/store/use-residence-store";

function t(locale: Locale, itText: string, enText: string) {
  return locale === "it" ? itText : enText;
}

const STAFF = [
  {
    name: "Alberto",
    roleIt: "Coordinamento operativo",
    roleEn: "Operations coordination",
    initials: "AL",
  },
  {
    name: "Marianna",
    roleIt: "Segreteria e amministrazione",
    roleEn: "Secretariat and administration",
    initials: "MA",
  },
] as const;

export default function ManageSettingsPage() {
  const locale = useResidenceStore((s) => s.locale);
  const property = useResidenceStore((s) => s.property);
  const apartments = useResidenceStore((s) => s.apartments);
  const rooms = useResidenceStore((s) => s.rooms);
  const beds = useResidenceStore((s) => s.beds);
  const setLocale = useResidenceStore((s) => s.setLocale);

  const singleCount = rooms.filter((r) => r.type === "single").length;
  const twinCount = rooms.filter((r) => r.type === "twin").length;

  return (
    <>
      <PageHeader
        title={t(locale, "Impostazioni", "Settings")}
        description={t(
          locale,
          "Profilo struttura, lingua interfaccia e team demo.",
          "Property profile, UI language, and demo team.",
        )}
        crumbs={[
          { label: "Residence OS", href: "/" },
          { label: t(locale, "Gestione", "Manage"), href: "/manage" },
          { label: t(locale, "Impostazioni", "Settings") },
        ]}
      />

      <div className="grid gap-4 p-4 md:grid-cols-2 md:p-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>{t(locale, "Struttura", "Property")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
            <InfoRow label={t(locale, "Nome", "Name")} value={property.name} />
            <InfoRow label={t(locale, "Gestore", "Operator")} value={property.operator} />
            <InfoRow
              label={t(locale, "Indirizzo", "Address")}
              value={`${property.address}, ${property.city}`}
            />
            <InfoRow label={t(locale, "Paese", "Country")} value={property.country} />
            <InfoRow
              label={t(locale, "Canali comunicazione", "Communication channels")}
              value={property.communicationChannels.join(" · ")}
            />
            <InfoRow
              label={t(locale, "Metodi di pagamento", "Payment methods")}
              value={property.paymentMethods.join(" · ")}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t(locale, "Lingua interfaccia", "Interface language")}</CardTitle>
          </CardHeader>
          <CardContent className="flex gap-2">
            <Button
              variant={locale === "it" ? "default" : "outline"}
              size="sm"
              onClick={() => setLocale("it")}
            >
              Italiano
            </Button>
            <Button
              variant={locale === "en" ? "default" : "outline"}
              size="sm"
              onClick={() => setLocale("en")}
            >
              English
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t(locale, "Segreteria", "Secretariat")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <InfoRow label={t(locale, "Giorni", "Days")} value={property.secretariat.days} />
            <InfoRow label={t(locale, "Orari", "Hours")} value={property.secretariat.hours} />
            <p className="text-xs text-[var(--muted)]">
              {t(locale, "Sola lettura — dal record demo condiviso.", "Read-only — from shared demo record.")}
            </p>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>{t(locale, "Inventario", "Inventory")}</CardTitle>
          </CardHeader>
          <CardContent>
            <InventoryGrid
              locale={locale}
              apartments={apartments.length}
              rooms={rooms.length}
              beds={beds.length}
              singleCount={singleCount}
              twinCount={twinCount}
              expected={{
                apartments: property.apartments,
                rooms: property.rooms,
                beds: property.beds,
                single: property.singleRooms,
                twin: property.twinRooms,
              }}
            />
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>{t(locale, "Team", "Team")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {STAFF.map((person) => (
              <div key={person.name} className="flex items-center gap-3">
                <Avatar className="h-9 w-9">
                  <AvatarFallback>{person.initials}</AvatarFallback>
                </Avatar>
                <div>
                  <div className="text-sm font-medium">{person.name}</div>
                  <div className="text-xs text-[var(--muted)]">
                    {locale === "it" ? person.roleIt : person.roleEn}
                  </div>
                </div>
                <Badge variant="secondary" className="ml-auto">
                  Demo
                </Badge>
              </div>
            ))}
            <Separator />
            <p className="text-xs text-[var(--muted)]">
              {t(
                locale,
                "Per ripristinare tutti i dati demo, usa il selettore ruoli flottante (in basso a destra) → «Ripristina dati demo».",
                "To reset all demo data, use the floating role switcher (bottom-right) → «Reset demo data».",
              )}
            </p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wide text-[var(--muted)]">{label}</div>
      <div className="mt-0.5 text-[var(--foreground)]">{value}</div>
    </div>
  );
}

function InventoryGrid({
  locale,
  apartments,
  rooms,
  beds,
  singleCount,
  twinCount,
  expected,
}: {
  locale: Locale;
  apartments: number;
  rooms: number;
  beds: number;
  singleCount: number;
  twinCount: number;
  expected: {
    apartments: number;
    rooms: number;
    beds: number;
    single: number;
    twin: number;
  };
}) {
  const t = (it: string, en: string) => (locale === "it" ? it : en);
  const items = [
    { label: t("Appartamenti", "Apartments"), n: apartments, exp: expected.apartments },
    { label: t("Stanze", "Rooms"), n: rooms, exp: expected.rooms },
    { label: t("Posti letto", "Beds"), n: beds, exp: expected.beds },
    { label: t("Singole", "Single rooms"), n: singleCount, exp: expected.single },
    { label: t("Doppie", "Twin rooms"), n: twinCount, exp: expected.twin },
  ];
  return (
    <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-md border border-[var(--border)] bg-[var(--surface-muted)]/30 p-3"
        >
          <div className="text-[11px] text-[var(--muted)]">{item.label}</div>
          <div className="text-lg font-semibold tabular-nums">
            {item.n}
            <span className="ml-1 text-xs font-normal text-[var(--muted)]">/ {item.exp}</span>
          </div>
        </div>
      ))}
    </div>
  );
}