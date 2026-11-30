"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { Locale, ProfileType, StayReason } from "@/lib/types";
import { useResidenceStore } from "@/store/use-residence-store";

function t(locale: Locale, itText: string, enText: string) {
  return locale === "it" ? itText : enText;
}

/** Citizenship is stored as an ISO country code (the document checklist uses it for the visa rule). */
const COUNTRIES = [
  "IT", "DE", "FR", "ES", "PT", "NL", "BE", "AT", "PL", "SE", "DK", "FI", "IE", "GR", "RO",
  "CZ", "HU", "HR", "GB", "CH", "NO", "UA", "TR", "US", "CA", "BR", "AR", "MX", "CN", "IN",
  "JP", "KR", "MA", "EG", "NG",
];

const REASONS: Array<{ value: StayReason; it: string; en: string }> = [
  { value: "study", it: "Studio", en: "Study" },
  { value: "erasmus", it: "Erasmus / scambio", en: "Erasmus / exchange" },
  { value: "work", it: "Lavoro / tirocinio", en: "Work / internship" },
  { value: "other", it: "Altro", en: "Other" },
];

const fieldClass =
  "flex h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-[var(--muted)]">{label}</span>
      {children}
    </label>
  );
}

function WelcomeForm() {
  const params = useSearchParams();
  const router = useRouter();
  const inviteId = params.get("invite");
  const locale = useResidenceStore((s) => s.locale);
  const conversation = useResidenceStore((s) =>
    s.conversations.find((c) => c.id === inviteId),
  );
  const submit = useResidenceStore((s) => s.submitApplicantOnboarding);

  const countryName = useMemo(() => {
    const names = new Intl.DisplayNames([locale], { type: "region" });
    return (code: string) => names.of(code) ?? code;
  }, [locale]);

  const lead = conversation?.lead;
  const leadIsEmail = lead?.contact.includes("@") && !lead.contact.startsWith("@");
  const [form, setForm] = useState({
    firstName: lead?.firstName ?? "",
    lastName: lead?.lastName ?? "",
    email: leadIsEmail ? (lead?.contact ?? "") : "",
    phone: "",
    nationality: "",
    moveIn: "",
    moveOut: "",
    profileType: "student" as ProfileType,
    stayReason: "study" as StayReason,
    stayReasonNote: "",
  });
  const [tried, setTried] = useState(false);
  const set = (key: keyof typeof form, value: string) => setForm((f) => ({ ...f, [key]: value }));

  // Invite missing, deleted, or already used (the conversation then has an applicant).
  if (!conversation || conversation.participantId || !conversation.portalInviteSentAt) {
    return (
      <Card>
        <CardContent className="space-y-3 p-6 text-center">
          <p className="text-sm font-medium">
            {t(locale, "Link non valido o già utilizzato", "This link is not valid or was already used")}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={() => router.push("/applicant")}>
            {t(locale, "Vai al portale candidati", "Go to the applicant portal")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const missing = {
    firstName: !form.firstName.trim(),
    lastName: !form.lastName.trim(),
    email: !/^\S+@\S+\.\S+$/.test(form.email.trim()),
    phone: form.phone.replace(/\D/g, "").length < 6,
    nationality: !form.nationality,
    moveIn: !form.moveIn,
    moveOut: !form.moveOut || (Boolean(form.moveIn) && form.moveOut <= form.moveIn),
    stayReasonNote: form.stayReason === "other" && !form.stayReasonNote.trim(),
  };
  const invalid = Object.values(missing).some(Boolean);
  const err = (key: keyof typeof missing) =>
    tried && missing[key] ? "border-[var(--danger)]" : "";

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (invalid || !conversation) return;
    const result = submit(conversation.id, {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      nationality: form.nationality,
      moveIn: form.moveIn,
      moveOut: form.moveOut,
      profileType: form.profileType,
      stayReason: form.stayReason,
      stayReasonNote: form.stayReason === "other" ? form.stayReasonNote.trim() : undefined,
    });
    if (!result) return;
    toast.success(t(locale, "Modulo inviato", "Form sent"));
    router.push("/applicant");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold">
          {t(locale, "Benvenuto a Via Marconi", "Welcome to Via Marconi")}
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {t(
            locale,
            "Compila i tuoi dati per avviare la candidatura. I documenti ti verranno chiesti più avanti.",
            "Fill in your details to start the application. Documents are requested later.",
          )}
        </p>
      </div>

      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2">
          <Field label={t(locale, "Nome", "First name")}>
            <Input value={form.firstName} onChange={(e) => set("firstName", e.target.value)} className={err("firstName")} autoComplete="given-name" />
          </Field>
          <Field label={t(locale, "Cognome", "Last name")}>
            <Input value={form.lastName} onChange={(e) => set("lastName", e.target.value)} className={err("lastName")} autoComplete="family-name" />
          </Field>
          <Field label="Email">
            <Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} className={err("email")} autoComplete="email" />
          </Field>
          <Field label={t(locale, "Telefono", "Phone")}>
            <Input type="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} className={err("phone")} placeholder="+39 …" autoComplete="tel" />
          </Field>
          <Field label={t(locale, "Cittadinanza", "Citizenship")}>
            <select value={form.nationality} onChange={(e) => set("nationality", e.target.value)} className={`${fieldClass} ${err("nationality")}`}>
              <option value="">{t(locale, "Seleziona…", "Select…")}</option>
              {[...COUNTRIES]
                .sort((a, b) => countryName(a).localeCompare(countryName(b), locale))
                .map((code) => (
                  <option key={code} value={code}>
                    {countryName(code)}
                  </option>
                ))}
            </select>
          </Field>
          <Field label={t(locale, "Stato", "Status")}>
            <select value={form.profileType} onChange={(e) => set("profileType", e.target.value)} className={fieldClass}>
              <option value="student">{t(locale, "Studente", "Student")}</option>
              <option value="professional">{t(locale, "Professionista", "Professional")}</option>
            </select>
          </Field>
          <Field label={t(locale, "Arrivo", "Move-in")}>
            <Input type="date" value={form.moveIn} onChange={(e) => set("moveIn", e.target.value)} className={err("moveIn")} />
          </Field>
          <Field label={t(locale, "Partenza", "Move-out")}>
            <Input type="date" value={form.moveOut} onChange={(e) => set("moveOut", e.target.value)} className={err("moveOut")} />
          </Field>
          <Field label={t(locale, "Motivo del soggiorno", "Reason for the stay")}>
            <select value={form.stayReason} onChange={(e) => set("stayReason", e.target.value)} className={fieldClass}>
              {REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {locale === "it" ? r.it : r.en}
                </option>
              ))}
            </select>
          </Field>
          {form.stayReason === "other" ? (
            <Field label={t(locale, "Specifica il motivo", "Describe the reason")}>
              <Input value={form.stayReasonNote} onChange={(e) => set("stayReasonNote", e.target.value)} className={err("stayReasonNote")} />
            </Field>
          ) : null}
        </CardContent>
      </Card>

      {tried && invalid ? (
        <p className="text-xs text-[var(--danger)]">
          {t(locale, "Completa i campi evidenziati.", "Complete the highlighted fields.")}
        </p>
      ) : null}
      <Button type="submit" className="w-full sm:w-auto">
        {t(locale, "Invia e continua", "Send and continue")}
      </Button>
    </form>
  );
}

export default function ApplicantWelcomePage() {
  return (
    <Suspense fallback={null}>
      <WelcomeForm />
    </Suspense>
  );
}
