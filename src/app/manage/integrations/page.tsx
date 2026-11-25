"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PageHeader } from "@/components/manage/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import type { IntegrationItem, Locale } from "@/lib/types";
import { useResidenceStore } from "@/store/use-residence-store";

function t(locale: Locale, itText: string, enText: string) {
  return locale === "it" ? itText : enText;
}

function statusHelp(locale: Locale, status: IntegrationItem["status"]) {
  if (status === "demo") {
    return t(
      locale,
      "Simulato nel prototipo — nessuna connessione live.",
      "Simulated in the prototype — no live connection.",
    );
  }
  if (status === "not_configured") {
    return t(
      locale,
      "Non configurato in questo ambiente demo.",
      "Not configured in this demo environment.",
    );
  }
  return t(
    locale,
    "Fornitore operativo sconosciuto — nessuna integrazione dichiarata.",
    "Operational vendor unknown — no integration declared.",
  );
}

const integrationCopy: Record<
  string,
  { it: { name: string; description: string; category: string }; en: { name: string; description: string; category: string } }
> = {
  "int-access": {
    it: {
      name: "Controllo accessi",
      description: "Badge elettronici e chiavi fisiche sono in uso; il fornitore non è configurato in questa demo.",
      category: "Accessi",
    },
    en: {
      name: "Electronic access control",
      description: "Electronic badges and physical keys are in use; the vendor is not configured in this demo.",
      category: "Access",
    },
  },
  "int-email": {
    it: {
      name: "Email di segreteria",
      description: "Casella usata per candidature e messaggi dei residenti. Solo simulazione.",
      category: "Comunicazione",
    },
    en: {
      name: "Secretariat email",
      description: "Mailbox used for applications and resident messages. Simulation only.",
      category: "Communication",
    },
  },
  "int-ig": {
    it: {
      name: "Instagram",
      description: "Messaggi pubblici instradati nella posta demo. Nessun collegamento reale.",
      category: "Comunicazione",
    },
    en: {
      name: "Instagram",
      description: "Public messages routed into the demo inbox. No live connection.",
      category: "Communication",
    },
  },
  "int-bank": {
    it: {
      name: "Bonifici",
      description: "Affitto e deposito si pagano con bonifico. La verifica in demo è manuale.",
      category: "Pagamenti",
    },
    en: {
      name: "Bank transfers",
      description: "Rent and deposits are paid by bank transfer. Verification in the demo is manual.",
      category: "Payments",
    },
  },
  "int-acc": {
    it: {
      name: "Software contabile",
      description: "Il sistema contabile interno non è noto e non è collegato.",
      category: "Amministrazione",
    },
    en: {
      name: "Accounting software",
      description: "The internal accounting system is unknown and is not connected.",
      category: "Finance",
    },
  },
  "int-satispay": {
    it: {
      name: "Satispay",
      description: "Pagamenti lavanderia con Satispay. Solo etichetta dimostrativa.",
      category: "Pagamenti",
    },
    en: {
      name: "Satispay",
      description: "Laundry payments with Satispay. Demonstration label only.",
      category: "Payments",
    },
  },
  "int-wp": {
    it: {
      name: "Sito WordPress",
      description: "Sito pubblico multilingue e modulo di richiesta. Nessuna API collegata.",
      category: "Sito",
    },
    en: {
      name: "WordPress website",
      description: "Multilingual public site and inquiry form. No API is connected.",
      category: "Website",
    },
  },
};

function localizeIntegration(item: IntegrationItem, locale: Locale): IntegrationItem {
  const copy = integrationCopy[item.id]?.[locale];
  if (!copy) return item;
  return { ...item, name: copy.name, description: copy.description, category: copy.category };
}

function groupByCategory(items: IntegrationItem[]) {
  const map = new Map<string, IntegrationItem[]>();
  for (const item of items) {
    const list = map.get(item.category) ?? [];
    list.push(item);
    map.set(item.category, list);
  }
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
}

export default function ManageIntegrationsPage() {
  const locale = useResidenceStore((s) => s.locale);
  const integrations = useResidenceStore((s) => s.integrations);
  const simulateWebsiteApplication = useResidenceStore((s) => s.simulateWebsiteApplication);
  const simulateIncomingEmail = useResidenceStore((s) => s.simulateIncomingEmail);
  const simulateResidentInquiry = useResidenceStore((s) => s.simulateResidentInquiry);
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  function run(
    key: string,
    action: () => { conversationId: string; created: boolean },
  ) {
    if (busy) return;
    setBusy(key);
    window.setTimeout(() => {
      const result = action();
      setBusy(null);
      if (!result.conversationId) {
        toast.error(
          t(locale, "Nessun record creato", "No record was created"),
        );
        return;
      }
      toast.success(
        result.created
          ? t(locale, "Record demo creato", "Demo record created")
          : t(locale, "Record già presente", "Record already exists"),
      );
      router.push(`/manage/inbox?conversation=${result.conversationId}`);
    }, 700);
  }

  const grouped = groupByCategory(integrations.map((item) => localizeIntegration(item, locale)));
  const demoCount = integrations.filter((i) => i.status === "demo").length;
  const notConfigured = integrations.filter((i) => i.status === "not_configured").length;
  const unknown = integrations.filter((i) => i.status === "vendor_unknown").length;

  return (
    <>
      <PageHeader
        title={t(locale, "Integrazioni", "Integrations")}
        description={t(
          locale,
          "Stato dichiarato dei canali operativi — nessuna connessione esterna reale.",
          "Declared status of operational channels — no real external connections.",
        )}
        crumbs={[
          { label: "Residence OS", href: "/" },
          { label: t(locale, "Gestione", "Manage"), href: "/manage" },
          { label: t(locale, "Integrazioni", "Integrations") },
        ]}
      />

      <div className="space-y-4 p-4 md:p-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>
                {t(locale, "Simulatore integrazioni", "Integration simulator")}
              </CardTitle>
              <Badge variant="outline">{t(locale, "Solo demo", "Demo only")}</Badge>
            </div>
            <CardDescription>
              {t(
                locale,
                "Queste azioni creano record nel store condiviso. Non c'è alcuna connessione a WordPress, email o portale reale.",
                "These actions create records in the shared store. There is no connection to a real WordPress site, mailbox, or portal.",
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button
              size="sm"
              disabled={busy !== null}
              onClick={() => run("web", simulateWebsiteApplication)}
            >
              {busy === "web"
                ? t(locale, "Ricezione…", "Receiving…")
                : t(locale, "Simula richiesta dal sito", "Simulate website application")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy !== null}
              onClick={() => run("email", simulateIncomingEmail)}
            >
              {busy === "email"
                ? t(locale, "Ricezione…", "Receiving…")
                : t(locale, "Simula email in arrivo", "Simulate incoming email")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy !== null}
              onClick={() => run("resident", simulateResidentInquiry)}
            >
              {busy === "resident"
                ? t(locale, "Ricezione…", "Receiving…")
                : t(locale, "Simula messaggio residente", "Simulate resident inquiry")}
            </Button>
          </CardContent>
        </Card>

        <div className="flex flex-wrap gap-2 text-xs text-[var(--muted)]">
          <span className="inline-flex items-center gap-1.5">
            <StatusBadge value="demo" /> {demoCount}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <StatusBadge value="not_configured" /> {notConfigured}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <StatusBadge value="vendor_unknown" /> {unknown}
          </span>
        </div>

        {grouped.map(([category, items]) => (
          <section key={category}>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
              {category}
            </h2>
            <div className="grid gap-2 md:grid-cols-2">
              {items.map((item) => (
                <Card key={item.id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle>{item.name}</CardTitle>
                      <StatusBadge value={item.status} />
                    </div>
                    <CardDescription>{item.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-[var(--muted)]">{statusHelp(locale, item.status)}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        ))}

        <Card className="border-dashed">
          <CardContent className="flex flex-wrap items-center gap-2 p-4 text-sm text-[var(--muted)]">
            <Badge variant="outline">Prototype</Badge>
            {t(
              locale,
              "Residence OS non espone API, webhook o credenziali in questa demo. I badge riflettono solo lo stato informativo del seed.",
              "Residence OS does not expose APIs, webhooks, or credentials in this demo. Badges reflect informational seed status only.",
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}