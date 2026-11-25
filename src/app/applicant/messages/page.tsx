"use client";

import { useEffect, useState } from "react";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useActiveApplicant } from "@/hooks/use-active-applicant";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";

export default function ApplicantMessagesPage() {
  const { locale, conversation, messages } = useActiveApplicant();
  const sendApplicantMessage = useResidenceStore((s) => s.sendApplicantMessage);
  const markConversationRead = useResidenceStore((s) => s.markConversationRead);
  const [body, setBody] = useState("");
  const t = getDictionary(locale);
  const dateLocale = locale === "it" ? it : enUS;

  useEffect(() => {
    if (conversation?.id) markConversationRead(conversation.id);
  }, [conversation?.id, markConversationRead]);

  function onSend() {
    const text = body.trim();
    if (!text) return;
    sendApplicantMessage({
      conversationId: conversation?.id,
      body: text,
    });
    setBody("");
    toast.success(locale === "it" ? "Messaggio inviato" : "Message sent");
  }

  return (
    <div className="space-y-4">
      <section className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">
          {t.applicant.messagesTitle}
        </h1>
        <p className="text-sm text-[var(--muted)]">
          {conversation?.subject ??
            (locale === "it"
              ? "Conversazione con la segreteria"
              : "Conversation with the secretariat")}
        </p>
      </section>

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-[var(--border)]">
          <CardTitle>{t.applicant.messagesTitle}</CardTitle>
          <CardDescription>
            {locale === "it"
              ? "I messaggi appaiono anche nella inbox di gestione."
              : "Messages also appear in the management inbox."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 p-4">
          {messages.length === 0 ? (
            <p className="py-6 text-center text-sm text-[var(--muted)]">
              {t.applicant.noMessages}
            </p>
          ) : (
            <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
              {messages.map((message) => {
                const mine = message.sender === "applicant";
                return (
                  <div
                    key={message.id}
                    className={cn("flex", mine ? "justify-end" : "justify-start")}
                  >
                    <div
                      className={cn(
                        "max-w-[85%] rounded-lg px-3 py-2 text-sm",
                        mine
                          ? "bg-[var(--accent)] text-white"
                          : "bg-[var(--surface-muted)] text-[var(--foreground)]",
                      )}
                    >
                      <div
                        className={cn(
                          "mb-1 text-[10px] font-medium",
                          mine ? "text-white/80" : "text-[var(--muted)]",
                        )}
                      >
                        {message.senderName} ·{" "}
                        {format(parseISO(message.sentAt), "d MMM HH:mm", {
                          locale: dateLocale,
                        })}
                      </div>
                      <p className="whitespace-pre-wrap leading-relaxed">{message.body}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="space-y-2 border-t border-[var(--border)] pt-3">
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={t.applicant.messagePlaceholder}
              rows={3}
            />
            <Button className="min-h-11 w-full" onClick={onSend} disabled={!body.trim()}>
              {t.applicant.send}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
