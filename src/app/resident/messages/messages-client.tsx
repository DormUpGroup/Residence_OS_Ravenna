"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { toast } from "sonner";
import { PropertyPhoto } from "@/components/media/property-photo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getDictionary } from "@/lib/i18n/dictionaries";
import {
  detectIntent,
  replyForIntent,
  type AssistantReply,
  type ChatMessage,
} from "@/lib/resident-assistant";
import { getActiveResidentContext } from "@/lib/resident-context";
import { useResidenceStore } from "@/store/use-residence-store";
import { demoNowIso } from "@/lib/demo-clock";

function uid() {
  return `chat-${Math.random().toString(36).slice(2, 9)}`;
}

export function MessagesClient() {
  const searchParams = useSearchParams();
  const locale = useResidenceStore((s) => s.locale);
  const messages = useResidenceStore((s) => s.messages);
  const markConversationRead = useResidenceStore((s) => s.markConversationRead);
  const sendResidentMessage = useResidenceStore((s) => s.sendResidentMessage);
  const createMaintenanceRequest = useResidenceStore((s) => s.createMaintenanceRequest);
  const ctx = useResidenceStore(getActiveResidentContext);
  const t = getDictionary(locale);
  const dateLocale = locale === "it" ? it : enUS;

  const paramTab = searchParams.get("tab") === "assistant" ? "assistant" : "inbox";
  const [tabOverride, setTabOverride] = useState<"inbox" | "assistant" | null>(null);
  const tab = tabOverride ?? paramTab;
  const setTab = (next: "inbox" | "assistant") => setTabOverride(next);

  const [activeCnv, setActiveCnv] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [subject, setSubject] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);
  const [chat, setChat] = useState<ChatMessage[]>(() => [
    {
      id: uid(),
      role: "assistant",
      body:
        locale === "it"
          ? "Ciao! Sono l'assistente di Via Marconi. Posso aiutarti su Wi-Fi, lavanderia, pagamenti e manutenzione."
          : "Hi! I'm the Via Marconi assistant. I can help with Wi-Fi, laundry, payments and maintenance.",
      createdAt: demoNowIso(),
    },
  ]);
  const [pendingReply, setPendingReply] = useState<AssistantReply | null>(null);
  const [thinking, setThinking] = useState(false);

  const conversations = ctx?.conversations ?? [];
  const selectedId = activeCnv ?? conversations[0]?.id ?? null;
  const thread = useMemo(
    () =>
      messages
        .filter((m) => m.conversationId === selectedId && !m.isInternalNote)
        .sort((a, b) => a.sentAt.localeCompare(b.sentAt)),
    [messages, selectedId],
  );

  useEffect(() => {
    if (selectedId) markConversationRead(selectedId);
  }, [selectedId, markConversationRead]);

  if (!ctx?.resident) return null;

  function sendAssistant() {
    const text = draft.trim();
    if (!text || thinking) return;
    setChat((prev) => [
      ...prev,
      { id: uid(), role: "user", body: text, createdAt: demoNowIso() },
    ]);
    setDraft("");
    setThinking(true);
    window.setTimeout(() => {
      const reply = replyForIntent(detectIntent(text), locale, text);
      setChat((prev) => [
        ...prev,
        {
          id: uid(),
          role: "assistant",
          body: reply.text,
          createdAt: demoNowIso(),
          suggestMaintenance: reply.suggestMaintenance,
          offerStaffContact: reply.offerStaffContact,
          mediaIds: reply.mediaIds,
        },
      ]);
      setPendingReply(reply.suggestMaintenance ? reply : null);
      setThinking(false);
    }, 700);
  }

  function confirmMaintenanceFromAssistant() {
    if (!pendingReply?.maintenanceCategory) return;
    const id = createMaintenanceRequest({
      title: pendingReply.maintenanceTitle?.[locale] ?? t.resident.reportProblem,
      description:
        pendingReply.maintenanceDescription?.[locale] ??
        pendingReply.maintenanceDescription?.en ??
        "",
      category: pendingReply.maintenanceCategory,
      preferredAvailability: locale === "it" ? "Da concordare" : "To be arranged",
    });
    if (id) {
      toast.success(t.resident.requestCreated);
      setChat((prev) => [
        ...prev,
        {
          id: uid(),
          role: "system",
          body: t.resident.requestCreated,
          createdAt: demoNowIso(),
        },
      ]);
      setPendingReply(null);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t.nav.messages}</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">{t.resident.assistantHint}</p>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-1">
        <button
          type="button"
          className={`min-h-10 rounded-md text-sm font-medium ${tab === "inbox" ? "bg-[var(--surface)] text-[var(--foreground)]" : "text-[var(--muted)]"}`}
          onClick={() => setTab("inbox")}
        >
          {t.nav.messages}
        </button>
        <button
          type="button"
          className={`min-h-10 rounded-md text-sm font-medium ${tab === "assistant" ? "bg-[var(--surface)] text-[var(--foreground)]" : "text-[var(--muted)]"}`}
          onClick={() => setTab("assistant")}
        >
          {t.nav.assistant}
        </button>
      </div>

      {tab === "inbox" ? (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Button size="sm" variant="outline" onClick={() => setComposerOpen((v) => !v)}>
              {t.resident.newConversation}
            </Button>
          </div>

          {composerOpen ? (
            <Card>
              <CardContent className="space-y-2 pt-4">
                <input
                  className="h-11 w-full rounded-md border border-[var(--border)] px-3 text-sm"
                  placeholder={t.resident.subject}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
                <textarea
                  className="min-h-24 w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm"
                  placeholder={t.resident.writeMessage}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
                <Button
                  className="w-full"
                  onClick={() => {
                    if (!draft.trim()) return;
                    const id = sendResidentMessage({
                      subject: subject.trim() || undefined,
                      body: draft.trim(),
                    });
                    setActiveCnv(id);
                    setDraft("");
                    setSubject("");
                    setComposerOpen(false);
                    toast.success(t.resident.send);
                  }}
                >
                  {t.resident.send}
                </Button>
              </CardContent>
            </Card>
          ) : null}

          {conversations.length === 0 ? (
            <Card>
              <CardContent className="py-6 text-sm text-[var(--muted)]">
                {t.resident.messagesEmpty}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {conversations.map((cnv) => (
                <button
                  key={cnv.id}
                  type="button"
                  onClick={() => setActiveCnv(cnv.id)}
                  className={`w-full rounded-lg border px-3 py-3 text-left ${selectedId === cnv.id ? "border-[var(--accent)] bg-[var(--accent-soft)]/30" : "border-[var(--border)] bg-[var(--surface)]"}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-semibold">{cnv.subject}</div>
                    {cnv.unreadCount > 0 ? <Badge>{cnv.unreadCount}</Badge> : null}
                  </div>
                  <div className="mt-1 text-xs text-[var(--muted)]">
                    {format(parseISO(cnv.updatedAt), "d MMM HH:mm", { locale: dateLocale })}
                  </div>
                </button>
              ))}
            </div>
          )}

          {selectedId ? (
            <Card>
              <CardHeader>
                <CardTitle>
                  {conversations.find((c) => c.id === selectedId)?.subject}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="max-h-72 space-y-2 overflow-auto">
                  {thread.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-lg px-3 py-2 text-sm ${msg.sender === "resident" ? "ml-6 bg-[var(--accent-soft)]" : "mr-6 bg-[var(--surface-muted)]"}`}
                    >
                      <div className="text-[11px] font-medium text-[var(--muted)]">
                        {msg.senderName}
                      </div>
                      <p className="mt-1 whitespace-pre-wrap">{msg.body}</p>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    className="h-11 flex-1 rounded-md border border-[var(--border)] px-3 text-sm"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={t.resident.writeMessage}
                  />
                  <Button
                    onClick={() => {
                      if (!draft.trim() || !selectedId) return;
                      sendResidentMessage({ conversationId: selectedId, body: draft.trim() });
                      setDraft("");
                    }}
                  >
                    {t.resident.send}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{t.resident.assistantTitle}</CardTitle>
            <CardDescription>{t.resident.assistantHint}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="max-h-80 space-y-2 overflow-auto rounded-md border border-[var(--border)] bg-[var(--surface-muted)]/50 p-3">
              {chat.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-lg px-3 py-2 text-sm ${
                    msg.role === "user"
                      ? "ml-8 bg-[var(--accent-soft)]"
                      : msg.role === "system"
                        ? "border border-dashed border-[var(--border)] bg-[var(--surface)] text-center text-xs text-[var(--muted)]"
                        : "mr-8 bg-[var(--surface)]"
                  }`}
                >
                  {msg.body}
                  {msg.role === "assistant" && msg.mediaIds && msg.mediaIds.length > 0 ? (
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {msg.mediaIds.map((id) => (
                        <div
                          key={id}
                          className="relative aspect-[4/3] overflow-hidden rounded-md bg-[var(--surface-muted)]"
                        >
                          <PropertyPhoto id={id} locale={locale} sizes="180px" />
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
              {thinking ? (
                <div className="mr-8 rounded-lg bg-[var(--surface)] px-3 py-2 text-sm text-[var(--muted)]">
                  {locale === "it" ? "Sto leggendo il messaggio…" : "Reading the message…"}
                </div>
              ) : null}
            </div>

            {pendingReply?.suggestMaintenance ? (
              <Button className="w-full" onClick={confirmMaintenanceFromAssistant}>
                {t.resident.createRequestConfirm}
              </Button>
            ) : null}

            {chat.some((m) => m.offerStaffContact) ? (
              <Button
                className="w-full"
                variant="outline"
                onClick={() => {
                  setTab("inbox");
                  setComposerOpen(true);
                  setSubject(locale === "it" ? "Richiesta supporto" : "Support request");
                }}
              >
                {t.resident.contactStaff}
              </Button>
            ) : null}

            <div className="flex gap-2">
              <input
                className="h-11 flex-1 rounded-md border border-[var(--border)] px-3 text-sm"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={t.resident.assistantPlaceholder}
                onKeyDown={(e) => {
                  if (e.key === "Enter") sendAssistant();
                }}
              />
              <Button onClick={sendAssistant} disabled={thinking}>
                {t.resident.send}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
