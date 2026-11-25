"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import {
  AtSign,
  Globe,
  Mail,
  MessageSquare,
  Search,
  Sparkles,
  StickyNote,
} from "lucide-react";
import { PageHeader } from "@/components/manage/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { StatusBadge } from "@/components/ui/status-badge";
import { Textarea } from "@/components/ui/textarea";
import {
  applicationStatusLabel,
  getBedContext,
  suggestBedsForApplication,
} from "@/lib/selectors";
import {
  draftAccommodationReply,
  extractInquiry,
  type InquiryExtraction,
} from "@/lib/simulated-ai";
import type { Conversation, MessageChannel, ResidenceState } from "@/lib/types";
import { formatEuro } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";

type ChannelFilter = MessageChannel | "all";

const CHANNELS: ChannelFilter[] = [
  "all",
  "wordpress",
  "email",
  "instagram",
  "portal",
];

function channelLabel(channel: MessageChannel, locale: "it" | "en") {
  const map: Record<MessageChannel, { it: string; en: string }> = {
    wordpress: { it: "WordPress", en: "WordPress" },
    email: { it: "Email", en: "Email" },
    instagram: { it: "Instagram", en: "Instagram" },
    portal: { it: "Portale", en: "Portal" },
    internal: { it: "Interno", en: "Internal" },
  };
  return map[channel][locale];
}

function ChannelIcon({ channel }: { channel: MessageChannel }) {
  const className = "h-3.5 w-3.5 shrink-0";
  switch (channel) {
    case "wordpress":
      return <Globe className={className} />;
    case "email":
      return <Mail className={className} />;
    case "instagram":
      return <AtSign className={className} />;
    case "portal":
      return <MessageSquare className={className} />;
    default:
      return <StickyNote className={className} />;
  }
}

function participantName(
  conversation: Conversation,
  applicants: ReturnType<typeof useResidenceStore.getState>["applicants"],
  residents: ReturnType<typeof useResidenceStore.getState>["residents"],
) {
  if (conversation.participantType === "applicant" && conversation.participantId) {
    const a = applicants.find((x) => x.id === conversation.participantId);
    if (a) return `${a.firstName} ${a.lastName}`;
  }
  if (conversation.participantType === "resident" && conversation.participantId) {
    const r = residents.find((x) => x.id === conversation.participantId);
    if (r) return `${r.firstName} ${r.lastName}`;
  }
  return conversation.participantType === "internal" ? "Staff" : "—";
}

export default function ManageInboxPage() {
  const locale = useResidenceStore((s) => s.locale);
  const conversations = useResidenceStore((s) => s.conversations);
  const messages = useResidenceStore((s) => s.messages);
  const applicants = useResidenceStore((s) => s.applicants);
  const residents = useResidenceStore((s) => s.residents);
  const applications = useResidenceStore((s) => s.applications);
  const apartments = useResidenceStore((s) => s.apartments);
  const rooms = useResidenceStore((s) => s.rooms);
  const beds = useResidenceStore((s) => s.beds);
  const reservations = useResidenceStore((s) => s.reservations);
  const markConversationRead = useResidenceStore((s) => s.markConversationRead);
  const sendReply = useResidenceStore((s) => s.sendReply);
  const addInternalNote = useResidenceStore((s) => s.addInternalNote);
  const assignBedToApplication = useResidenceStore((s) => s.assignBedToApplication);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>("all");
  const [replyBody, setReplyBody] = useState("");
  const [aiDraftActive, setAiDraftActive] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [extraction, setExtraction] = useState<InquiryExtraction | null>(null);

  const dateLocale = locale === "it" ? it : enUS;

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...conversations]
      .filter((c) => channelFilter === "all" || c.channel === channelFilter)
      .filter((c) => {
        if (!q) return true;
        const name = participantName(c, applicants, residents).toLowerCase();
        return (
          c.subject.toLowerCase().includes(q) ||
          name.includes(q) ||
          channelLabel(c.channel, locale).toLowerCase().includes(q)
        );
      })
      .sort(
        (a, b) =>
          parseISO(b.updatedAt).getTime() - parseISO(a.updatedAt).getTime(),
      );
  }, [conversations, channelFilter, search, applicants, residents, locale]);

  const queryConversationId = useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).get("conversation"),
    () => null,
  );

  const effectiveSelectedId =
    selectedId && filteredConversations.some((c) => c.id === selectedId)
      ? selectedId
      : queryConversationId &&
          filteredConversations.some((c) => c.id === queryConversationId)
        ? queryConversationId
        : (filteredConversations[0]?.id ?? null);

  useEffect(() => {
    if (queryConversationId && effectiveSelectedId === queryConversationId) {
      markConversationRead(queryConversationId);
    }
  }, [queryConversationId, effectiveSelectedId, markConversationRead]);

  const selected = useMemo(
    () => conversations.find((c) => c.id === effectiveSelectedId) ?? null,
    [conversations, effectiveSelectedId],
  );

  const threadMessages = useMemo(() => {
    if (!effectiveSelectedId) return [];
    return messages
      .filter((m) => m.conversationId === effectiveSelectedId)
      .sort(
        (a, b) => parseISO(a.sentAt).getTime() - parseISO(b.sentAt).getTime(),
      );
  }, [messages, effectiveSelectedId]);

  const selectConversation = useCallback(
    (id: string) => {
      setSelectedId(id);
      markConversationRead(id);
      setReplyBody("");
      setAiDraftActive(false);
      setExtraction(null);
      setExtracting(false);
    },
    [markConversationRead],
  );

  const participant = useMemo(() => {
    if (!selected?.participantId) return null;
    if (selected.participantType === "applicant") {
      return applicants.find((a) => a.id === selected.participantId) ?? null;
    }
    if (selected.participantType === "resident") {
      return residents.find((r) => r.id === selected.participantId) ?? null;
    }
    return null;
  }, [selected, applicants, residents]);

  const relatedApplication = useMemo(() => {
    if (!selected?.applicationId) return null;
    return applications.find((a) => a.id === selected.applicationId) ?? null;
  }, [selected, applications]);

  const bedId =
    relatedApplication?.assignedBedId ??
    (participant && "bedId" in participant ? participant.bedId : undefined);

  const bedInfo = useMemo(() => {
    if (!bedId) return null;
    return getBedContext(
      { apartments, rooms, beds, residents, reservations } as Parameters<
        typeof getBedContext
      >[0],
      bedId,
    );
  }, [bedId, apartments, rooms, beds, residents, reservations]);

  const inventory = useMemo(
    () =>
      ({
        apartments,
        rooms,
        beds,
        residents,
        reservations,
        applications,
        applicants,
      }) as ResidenceState,
    [apartments, rooms, beds, residents, reservations, applications, applicants],
  );

  const suggestedBeds = useMemo(() => {
    if (!relatedApplication) return [];
    return suggestBedsForApplication(inventory, relatedApplication.id);
  }, [inventory, relatedApplication]);

  const handleExtract = () => {
    const inbound = [...threadMessages]
      .reverse()
      .find((m) => m.sender !== "staff" && !m.isInternalNote);
    if (!inbound) return;
    setExtracting(true);
    setExtraction(null);
    window.setTimeout(() => {
      setExtraction(extractInquiry(inbound.body));
      setExtracting(false);
    }, 700);
  };

  const handleDraftAi = () => {
    if (!selected || !participant || drafting) return;
    const name =
      "firstName" in participant
        ? `${participant.firstName} ${participant.lastName}`
        : selected.subject;
    const replyLocale =
      participant && "preferredLanguage" in participant
        ? participant.preferredLanguage
        : locale;
    const bed = relatedApplication?.assignedBedId
      ? getBedContext(inventory, relatedApplication.assignedBedId)
      : suggestedBeds[0]
        ? getBedContext(inventory, suggestedBeds[0].id)
        : null;
    const available = Boolean(bed?.bed && bed.room);
    setDrafting(true);
    window.setTimeout(() => {
      const draft = draftAccommodationReply({
        locale: replyLocale,
        name,
        available,
        bedLabel: bed?.bed
          ? `${bed.apartment?.code ?? ""} · ${bed.room?.code ?? ""} · ${bed.bed.code}`
          : undefined,
        rentLabel: bed?.room ? formatEuro(bed.room.monthlyRent, replyLocale) : undefined,
        moveIn: relatedApplication?.preferredMoveIn,
        moveOut: relatedApplication?.preferredMoveOut,
        roomType: relatedApplication?.preferredRoomType,
      });
      setReplyBody(draft);
      setAiDraftActive(true);
      setDrafting(false);
    }, 700);
  };

  const handleApproveSend = () => {
    if (!effectiveSelectedId || !replyBody.trim()) return;
    sendReply({
      conversationId: effectiveSelectedId,
      body: replyBody.trim(),
      asAiDraft: aiDraftActive,
    });
    setReplyBody("");
    setAiDraftActive(false);
  };

  const handleInternalNote = () => {
    if (!effectiveSelectedId || !replyBody.trim()) return;
    addInternalNote(effectiveSelectedId, replyBody.trim());
    setReplyBody("");
    setAiDraftActive(false);
  };

  const unreadTotal = conversations.reduce((sum, c) => sum + c.unreadCount, 0);

  return (
    <div className="flex min-h-[calc(100dvh-3.25rem)] flex-col">
      <PageHeader
        title="Inbox"
        description={
          locale === "it"
            ? "Conversazioni multicanale — risposte e note interne"
            : "Omnichannel conversations — replies and internal notes"
        }
        crumbs={[
          { label: "Residence OS", href: "/" },
          { label: locale === "it" ? "Gestione" : "Manage", href: "/manage" },
          { label: "Inbox" },
        ]}
        actions={
          unreadTotal > 0 ? (
            <Badge variant="warning">
              {unreadTotal}{" "}
              {locale === "it" ? "non letti" : "unread"}
            </Badge>
          ) : null
        }
      />

      <div className="grid min-h-0 flex-1 border-t border-[var(--border)] lg:grid-cols-[minmax(240px,280px)_1fr_minmax(260px,300px)]">
        {/* Left — conversation list */}
        <aside className="flex min-h-[280px] flex-col border-b border-[var(--border)] lg:min-h-0 lg:border-b-0 lg:border-r">
          <div className="space-y-2 border-b border-[var(--border)] p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[var(--muted)]" />
              <Input
                className="pl-8"
                placeholder={
                  locale === "it" ? "Cerca conversazioni…" : "Search conversations…"
                }
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-1">
              {CHANNELS.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setChannelFilter(ch)}
                  className={cn(
                    "rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors",
                    channelFilter === ch
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-muted)]",
                  )}
                >
                  {ch === "all"
                    ? locale === "it"
                      ? "Tutti"
                      : "All"
                    : channelLabel(ch as MessageChannel, locale)}
                </button>
              ))}
            </div>
          </div>
          <ScrollArea className="min-h-0 flex-1">
            <ul className="divide-y divide-[var(--border)]">
              {filteredConversations.length === 0 ? (
                <li className="p-4 text-center text-xs text-[var(--muted)]">
                  {locale === "it"
                    ? "Nessuna conversazione trovata"
                    : "No conversations found"}
                </li>
              ) : (
                filteredConversations.map((c) => {
                  const name = participantName(c, applicants, residents);
                  const active = c.id === effectiveSelectedId;
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => selectConversation(c.id)}
                        className={cn(
                          "flex w-full flex-col gap-1 px-3 py-2.5 text-left transition-colors",
                          active
                            ? "bg-[var(--accent-soft)]/60"
                            : "hover:bg-[var(--surface-muted)]",
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={cn(
                              "line-clamp-1 text-sm font-medium",
                              c.unreadCount > 0
                                ? "text-[var(--foreground)]"
                                : "text-[var(--foreground)]/90",
                            )}
                          >
                            {c.subject}
                          </span>
                          {c.unreadCount > 0 ? (
                            <Badge
                              variant="default"
                              className="min-w-[1.25rem] justify-center px-1.5 text-[10px]"
                            >
                              {c.unreadCount}
                            </Badge>
                          ) : null}
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs text-[var(--muted)]">
                            {name}
                          </span>
                          <span className="shrink-0 text-[10px] text-[var(--muted)]">
                            {format(parseISO(c.updatedAt), "d MMM HH:mm", {
                              locale: dateLocale,
                            })}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px] text-[var(--muted)]">
                            <ChannelIcon channel={c.channel} />
                            {channelLabel(c.channel, locale)}
                          </span>
                          <StatusBadge value={c.status} />
                        </div>
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </ScrollArea>
        </aside>

        {/* Center — thread + composer */}
        <section className="flex min-h-[360px] min-w-0 flex-col border-b border-[var(--border)] lg:min-h-0 lg:border-b-0 lg:border-r">
          {!selected ? (
            <div className="flex flex-1 items-center justify-center p-6 text-sm text-[var(--muted)]">
              {locale === "it"
                ? "Seleziona una conversazione"
                : "Select a conversation"}
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-2">
                <span className="truncate text-sm font-medium">{selected.subject}</span>
                <span className="shrink-0 text-[11px] text-[var(--muted)]">
                  {participantName(selected, applicants, residents)}
                </span>
              </div>
              <ScrollArea className="min-h-0 flex-1 px-4 py-3">
                <div className="space-y-3">
                  {threadMessages.map((msg) => {
                    if (msg.isInternalNote) {
                      return (
                        <div
                          key={msg.id}
                          className="rounded-md border border-dashed border-[var(--warning)]/40 bg-[var(--warning-soft)]/30 px-3 py-2 text-xs text-[var(--foreground)]"
                        >
                          <span className="mb-1 flex items-center gap-1 font-medium text-[var(--warning)]">
                            <StickyNote className="h-3 w-3" />
                            {locale === "it" ? "Nota interna" : "Internal note"} ·{" "}
                            {msg.senderName}
                          </span>
                          <span className="whitespace-pre-wrap">{msg.body}</span>
                          <span className="mt-1 block text-[10px] text-[var(--muted)]">
                            {format(parseISO(msg.sentAt), "d MMM HH:mm", {
                              locale: dateLocale,
                            })}
                          </span>
                        </div>
                      );
                    }
                    const isStaff = msg.sender === "staff";
                    return (
                      <div
                        key={msg.id}
                        className={cn(
                          "flex",
                          isStaff ? "justify-end" : "justify-start",
                        )}
                      >
                        <span
                          className={cn(
                            "max-w-[85%] rounded-lg border px-3 py-2 text-sm",
                            isStaff
                              ? "border-[var(--accent)]/20 bg-[var(--accent-soft)]/50"
                              : "border-[var(--border)] bg-[var(--surface)]",
                          )}
                        >
                          <span className="mb-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--muted)]">
                            <span className="font-medium text-[var(--foreground)]">
                              {msg.senderName}
                            </span>
                            {msg.aiDraft ? (
                              <Badge variant="outline" className="text-[10px]">
                                AI
                              </Badge>
                            ) : null}
                            {format(parseISO(msg.sentAt), "d MMM HH:mm", {
                              locale: dateLocale,
                            })}
                          </span>
                          <span className="whitespace-pre-wrap text-[var(--foreground)]">
                            {msg.body}
                          </span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
              <div className="border-t border-[var(--border)] p-3">
                {drafting ? (
                  <p className="mb-2 flex items-center gap-1 text-[11px] text-[var(--muted)]">
                    <Sparkles className="h-3 w-3 animate-pulse" />
                    {locale === "it"
                      ? "Bozza in preparazione…"
                      : "Preparing a draft…"}
                  </p>
                ) : null}
                {aiDraftActive ? (
                  <p className="mb-2 flex items-center gap-1 text-[11px] text-[var(--accent)]">
                    <Sparkles className="h-3 w-3" />
                    {locale === "it"
                      ? "Bozza simulata — modifica e approva per inviare. Nessuna API esterna."
                      : "Simulated draft — edit and approve to send. No external API."}
                  </p>
                ) : null}
                <Textarea
                  className="min-h-[88px] resize-none text-sm"
                  placeholder={
                    locale === "it"
                      ? "Scrivi una risposta o una nota…"
                      : "Write a reply or note…"
                  }
                  value={replyBody}
                  onChange={(e) => {
                    setReplyBody(e.target.value);
                    if (aiDraftActive) setAiDraftActive(false);
                  }}
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleDraftAi}
                    disabled={!participant || drafting}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {locale === "it" ? "Bozza AI" : "Draft AI reply"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleApproveSend}
                    disabled={!replyBody.trim()}
                  >
                    {locale === "it" ? "Approva e invia" : "Approve & send"}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={handleInternalNote}
                    disabled={!replyBody.trim()}
                  >
                    <StickyNote className="h-3.5 w-3.5" />
                    {locale === "it" ? "Nota interna" : "Add internal note"}
                  </Button>
                </div>
              </div>
            </>
          )}
        </section>

        {/* Right — context */}
        <aside className="flex min-h-[240px] flex-col bg-[var(--surface-muted)]/30 lg:min-h-0">
          <div className="border-b border-[var(--border)] px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            {locale === "it" ? "Contesto" : "Context"}
          </div>
          <ScrollArea className="min-h-0 flex-1">
            {!selected ? (
              <p className="p-4 text-xs text-[var(--muted)]">—</p>
            ) : (
              <div className="space-y-4 p-4 text-sm">
                <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-2.5">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted)]">
                    {locale === "it" ? "Estrazione simulata" : "Simulated extraction"}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="mt-2"
                    onClick={handleExtract}
                    disabled={extracting}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {extracting
                      ? locale === "it"
                        ? "Lettura…"
                        : "Reading…"
                      : locale === "it"
                        ? "Estrai dati"
                        : "Extract details"}
                  </Button>
                  {extraction ? (
                    <p className="mt-2 text-xs leading-relaxed text-[var(--foreground)]">
                      {locale === "it" ? extraction.summary.it : extraction.summary.en}
                    </p>
                  ) : (
                    <p className="mt-2 text-[11px] text-[var(--muted)]">
                      {locale === "it"
                        ? "Classificazione locale sul testo del messaggio. Nessun modello esterno."
                        : "Local classification of the message text. No external model."}
                    </p>
                  )}
                  {suggestedBeds.length > 0 && relatedApplication ? (
                    <div className="mt-2 space-y-1.5">
                      <p className="text-[11px] text-[var(--muted)]">
                        {locale === "it"
                          ? "Letti liberi nel periodo richiesto"
                          : "Free beds for the requested dates"}
                      </p>
                      {suggestedBeds.slice(0, 3).map((bed) => {
                        const ctx = getBedContext(inventory, bed.id);
                        const label = ctx
                          ? `${ctx.apartment?.code ?? ""} · ${ctx.room?.code ?? ""} · ${bed.code}`
                          : bed.code;
                        return (
                          <Button
                            key={bed.id}
                            type="button"
                            size="sm"
                            variant="secondary"
                            className="w-full justify-start"
                            onClick={() => {
                              const ok = assignBedToApplication(relatedApplication.id, bed.id);
                              if (!ok) return;
                            }}
                          >
                            {label}
                          </Button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted)]">
                    {selected.participantType === "resident"
                      ? locale === "it"
                        ? "Residente"
                        : "Resident"
                      : selected.participantType === "applicant"
                        ? locale === "it"
                          ? "Candidato"
                          : "Applicant"
                        : locale === "it"
                          ? "Partecipante"
                          : "Participant"}
                  </p>
                  {participant && "email" in participant ? (
                    <ul className="mt-2 space-y-1 text-xs">
                      <li className="font-medium text-[var(--foreground)]">
                        {participant.firstName} {participant.lastName}
                      </li>
                      <li className="text-[var(--muted)]">{participant.email}</li>
                      <li className="text-[var(--muted)]">{participant.phone}</li>
                      <li className="text-[var(--muted)]">
                        {participant.nationality} ·{" "}
                        {participant.profileType === "student"
                          ? locale === "it"
                            ? "Studente"
                            : "Student"
                          : locale === "it"
                            ? "Professionista"
                            : "Professional"}
                      </li>
                    </ul>
                  ) : (
                    <p className="mt-1 text-xs text-[var(--muted)]">—</p>
                  )}
                </div>

                {relatedApplication ? (
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted)]">
                      {locale === "it" ? "Candidatura" : "Application"}
                    </p>
                    <ul className="mt-2 space-y-1.5 text-xs">
                      <li>
                        <StatusBadge
                          value={applicationStatusLabel(
                            relatedApplication.status,
                            locale,
                          )}
                        />
                      </li>
                      <li className="text-[var(--muted)]">
                        {locale === "it" ? "Ingresso" : "Move-in"}:{" "}
                        {format(parseISO(relatedApplication.preferredMoveIn), "d MMM yyyy", {
                          locale: dateLocale,
                        })}
                      </li>
                      <li className="text-[var(--muted)]">
                        {relatedApplication.preferredRoomType === "single"
                          ? locale === "it"
                            ? "Singola"
                            : "Single"
                          : locale === "it"
                            ? "Doppia"
                            : "Twin"}
                      </li>
                    </ul>
                  </div>
                ) : null}

                {bedInfo ? (
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted)]">
                      {locale === "it" ? "Posto letto" : "Assigned bed"}
                    </p>
                    <ul className="mt-2 space-y-1 text-xs">
                      <li className="font-medium">{bedInfo.bed.code}</li>
                      {bedInfo.room ? (
                        <li className="text-[var(--muted)]">
                          {bedInfo.room.code} · {bedInfo.apartment?.label}
                        </li>
                      ) : null}
                      <li>
                        <StatusBadge value={bedInfo.bed.status} />
                      </li>
                    </ul>
                  </div>
                ) : bedId ? (
                  <p className="text-xs text-[var(--muted)]">{bedId}</p>
                ) : (
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted)]">
                      {locale === "it" ? "Posto letto" : "Assigned bed"}
                    </p>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      {locale === "it" ? "Non assegnato" : "Not assigned"}
                    </p>
                  </div>
                )}

                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted)]">
                    {locale === "it" ? "Note interne (elenco)" : "Internal notes"}
                  </p>
                  {selected.internalNotes.length === 0 ? (
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      {locale === "it" ? "Nessuna nota" : "No notes yet"}
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {selected.internalNotes.map((note, i) => (
                        <li
                          key={`${selected.id}-note-${i}`}
                          className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-xs text-[var(--foreground)]"
                        >
                          {note}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </ScrollArea>
        </aside>
      </div>
    </div>
  );
}