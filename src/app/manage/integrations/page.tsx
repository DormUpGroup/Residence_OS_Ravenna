"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PageHeader } from "@/components/manage/page-header";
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
    return t(locale, "Canale attivo nel workspace.", "Channel active in the workspace.");
  }
  if (status === "not_configured") {
    return t(locale, "Non ancora configurato.", "Not configured yet.");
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
      description: "Badge elettronici e chiavi fisiche in uso; fornitore da collegare.",
      category: "Accessi",
    },
    en: {
      name: "Electronic access control",
      description: "Electronic badges and physical keys in use; vendor connection pending.",
      category: "Access",
    },
  },
  "int-email": {
    it: {
      name: "Email di segreteria",
      description: "Casella usata per candidature e messaggi dei residenti.",
      category: "Comunicazione",
    },
    en: {
      name: "Secretariat email",
      description: "Mailbox used for applications and resident messages.",
      category: "Communication",
    },
  },
  "int-ig": {
    it: {
      name: "Instagram",
      description: "Messaggi pubblici instradati nella posta della residenza.",
      category: "Comunicazione",
    },
    en: {
      name: "Instagram",
      description: "Public messages routed into the residence inbox.",
      category: "Communication",
    },
  },
  "int-bank": {
    it: {
      name: "Bonifici",
      description: "Affitto e deposito si pagano con bonifico. La verifica è manuale.",
      category: "Pagamenti",
    },
    en: {
      name: "Bank transfers",
      description: "Rent and deposits are paid by bank transfer. Verification is manual.",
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
      description: "Pagamenti lavanderia con Satispay.",
      category: "Pagamenti",
    },
    en: {
      name: "Satispay",
      description: "Laundry payments with Satispay.",
      category: "Payments",
    },
  },
  "int-wp": {
    it: {
      name: "Sito WordPress",
      description: "Sito pubblico multilingue e modulo di richiesta.",
      category: "Sito",
    },
    en: {
      name: "WordPress website",
      description: "Multilingual public site and inquiry form.",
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
  const simulateInstagramMessage = useResidenceStore((s) => s.simulateInstagramMessage);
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
          ? t(locale, "Record creato", "Record created")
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
          "Stato dei canali operativi della residenza.",
          "Status of the residence operational channels.",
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
                {t(locale, "Azioni integrazioni", "Integration actions")}
              </CardTitle>
            </div>
            <CardDescription>
              {t(
                locale,
                "Crea candidature, email o messaggi residenti nel workspace.",
                "Create applications, emails or resident messages in the workspace.",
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
                : t(locale, "Nuova richiesta dal sito", "New website application")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy !== null}
              onClick={() => run("email", simulateIncomingEmail)}
            >
              {busy === "email"
                ? t(locale, "Ricezione…", "Receiving…")
                : t(locale, "Nuova email in arrivo", "New incoming email")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy !== null}
              onClick={() => run("instagram", simulateInstagramMessage)}
            >
              {busy === "instagram"
                ? t(locale, "Ricezione…", "Receiving…")
                : t(locale, "Nuovo messaggio Instagram", "New Instagram message")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy !== null}
              onClick={() => run("resident", simulateResidentInquiry)}
            >
              {busy === "resident"
                ? t(locale, "Ricezione…", "Receiving…")
                : t(locale, "Nuovo messaggio residente", "New resident inquiry")}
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

      </div>
    </>
  );
}