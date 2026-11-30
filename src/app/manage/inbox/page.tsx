"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronLeft,
  ExternalLink,
  Link2,
  PenLine,
  Search,
  ShieldQuestion,
  StickyNote,
  UserRound,
  X,
} from "lucide-react";
import { ApplicationDetailDrawer } from "@/components/manage/applications/application-detail-drawer";
import { ResidentDetailDrawer } from "@/components/manage/residents/resident-detail-drawer";
import { PageHeader } from "@/components/manage/page-header";
import { PersonAvatar } from "@/components/media/person-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Drawer } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { StatusBadge } from "@/components/ui/status-badge";
import { Textarea } from "@/components/ui/textarea";
import {
  applicationStatusLabel,
  getBedContext,
  suggestBedsForApplication,
} from "@/lib/selectors";
import { draftAccommodationReply } from "@/lib/simulated-ai";
import type { Conversation, MessageChannel, ResidenceState } from "@/lib/types";
import { formatEuro } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { NEW_ITEM_CLASS, useUnreadTargets } from "@/hooks/use-unread-targets";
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
    wordpress: { it: "Web", en: "Web" },
    email: { it: "Email", en: "Email" },
    instagram: { it: "Instagram", en: "Instagram" },
    portal: { it: "Portale", en: "Portal" },
    internal: { it: "Interno", en: "Internal" },
  };
  return map[channel][locale];
}

function participantPerson(
  conversation: Conversation,
  applicants: ReturnType<typeof useResidenceStore.getState>["applicants"],
  residents: ReturnType<typeof useResidenceStore.getState>["residents"],
) {
  if (conversation.lead && !conversation.participantId) {
    return { firstName: conversation.lead.firstName, lastName: conversation.lead.lastName ?? "" };
  }
  if (conversation.participantType === "applicant" && conversation.participantId) {
    const a = applicants.find((x) => x.id === conversation.participantId);
    if (a) return { firstName: a.firstName, lastName: a.lastName };
  }
  if (conversation.participantType === "resident" && conversation.participantId) {
    const r = residents.find((x) => x.id === conversation.participantId);
    if (r) return { firstName: r.firstName, lastName: r.lastName };
  }
  if (conversation.participantType === "internal") {
    return { firstName: "Staff", lastName: "" };
  }
  return { firstName: "—", lastName: "" };
}

function participantName(
  conversation: Conversation,
  applicants: ReturnType<typeof useResidenceStore.getState>["applicants"],
  residents: ReturnType<typeof useResidenceStore.getState>["residents"],
) {
  const person = participantPerson(conversation, applicants, residents);
  return [person.firstName, person.lastName].filter(Boolean).join(" ");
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
  const acceptConversation = useResidenceStore((s) => s.acceptConversation);
  const ignoreConversation = useResidenceStore((s) => s.ignoreConversation);
  const sendPortalInvite = useResidenceStore((s) => s.sendPortalInvite);
  const setRole = useResidenceStore((s) => s.setRole);
  const router = useRouter();
  // Ignoring a first contact deletes it, so it takes two confirmations.
  const [ignoreStep, setIgnoreStep] = useState<0 | 1 | 2>(0);
  const [inviteConfirm, setInviteConfirm] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>("all");
  const [replyBody, setReplyBody] = useState("");
  const [aiDraftActive, setAiDraftActive] = useState(false);
  const [drafting, setDrafting] = useState(false);
  // Phones show either the list or one chat full screen (null = follow the URL).
  const [mobileChatOpen, setMobileChatOpen] = useState<boolean | null>(null);
  const [contactOpen, setContactOpen] = useState(false);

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

  const { isNew, seen } = useUnreadTargets("/manage/inbox");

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

  const chatOpenOnPhone = mobileChatOpen ?? Boolean(queryConversationId);

  useEffect(() => {
    if (queryConversationId && effectiveSelectedId === queryConversationId) {
      markConversationRead(queryConversationId);
      seen(queryConversationId);
    }
  }, [queryConversationId, effectiveSelectedId, markConversationRead, seen]);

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
      seen(id);
      setSelectedId(id);
      setMobileChatOpen(true);
      markConversationRead(id);
      setReplyBody("");
      setAiDraftActive(false);
    },
    [markConversationRead, seen],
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

  // Contact card behind the name: resident detail, the application, or "no data yet".
  const contact = useMemo(() => {
    if (!selected) return null;
    if (selected.participantType === "resident" && participant) {
      return { kind: "resident" as const, id: participant.id };
    }
    if (selected.participantType === "applicant") {
      const applicationId =
        relatedApplication?.id ??
        applications.find((a) => a.applicantId === selected.participantId)?.id;
      if (applicationId) return { kind: "application" as const, id: applicationId };
    }
    return { kind: "none" as const, id: selected.id };
  }, [selected, participant, relatedApplication, applications]);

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
        <aside
          className={cn(
            "min-h-[280px] min-w-0 flex-1 flex-col overflow-hidden border-b border-[var(--border)] lg:flex lg:min-h-0 lg:border-b-0 lg:border-r",
            chatOpenOnPhone ? "hidden" : "flex",
          )}
        >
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
          <ScrollArea className="min-h-0 w-full max-w-full flex-1">
            <ul className="w-full max-w-full divide-y divide-[var(--border)]">
              {filteredConversations.length === 0 ? (
                <li className="p-4 text-center text-xs text-[var(--muted)]">
                  {locale === "it"
                    ? "Nessuna conversazione trovata"
                    : "No conversations found"}
                </li>
              ) : (
                filteredConversations.map((c) => {
                  const person = participantPerson(c, applicants, residents);
                  const name = [person.firstName, person.lastName]
                    .filter(Boolean)
                    .join(" ");
                  const active = c.id === effectiveSelectedId;
                  const lastMessage = [...messages]
                    .filter(
                      (m) => m.conversationId === c.id && !m.isInternalNote,
                    )
                    .sort((a, b) => a.sentAt.localeCompare(b.sentAt))
                    .at(-1);
                  const preview = lastMessage
                    ? lastMessage.body.replace(/\s+/g, " ").trim()
                    : c.subject;
                  return (
                    <li key={c.id} className="min-w-0 max-w-full">
                      <button
                        type="button"
                        onClick={() => selectConversation(c.id)}
                        className={cn(
                          "box-border flex w-full max-w-full min-w-0 items-center gap-3 px-3 py-2.5 text-left transition-colors",
                          active
                            ? "bg-[var(--accent-soft)]/60"
                            : isNew(c.id) || c.unreadCount > 0
                              ? NEW_ITEM_CLASS
                              : "hover:bg-[var(--surface-muted)]",
                        )}
                      >
                        <PersonAvatar
                          firstName={person.firstName}
                          lastName={person.lastName}
                          className="h-10 w-10"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex min-w-0 items-baseline gap-1.5">
                            <span
                              className={cn(
                                "min-w-0 truncate text-sm",
                                c.unreadCount > 0
                                  ? "font-semibold text-[var(--foreground)]"
                                  : "font-medium text-[var(--foreground)]",
                              )}
                            >
                              {name}
                            </span>
                            <span className="shrink-0 text-[10px] uppercase tracking-wide text-[var(--muted)]/50">
                              {channelLabel(c.channel, locale)}
                            </span>
                            {c.screening === "pending" ? (
                              <span className="shrink-0 rounded bg-[var(--warning-soft)] px-1 text-[10px] font-medium text-[var(--warning)]">
                                {locale === "it" ? "Da filtrare" : "To screen"}
                              </span>
                            ) : null}
                            <span
                              className={cn(
                                "ml-auto shrink-0 text-[11px] tabular-nums",
                                c.unreadCount > 0
                                  ? "font-medium text-[var(--accent)]"
                                  : "text-[var(--muted)]",
                              )}
                            >
                              {format(parseISO(c.updatedAt), "d MMM HH:mm", {
                                locale: dateLocale,
                              })}
                            </span>
                          </div>
                          <div className="mt-0.5 flex min-w-0 items-center gap-2">
                            <p
                              className={cn(
                                "min-w-0 flex-1 truncate text-xs",
                                c.unreadCount > 0
                                  ? "text-[var(--foreground)]/75"
                                  : "text-[var(--muted)]",
                              )}
                            >
                              {preview}
                            </p>
                            {c.unreadCount > 0 ? (
                              <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] px-1.5 text-[10px] font-semibold text-white">
                                {c.unreadCount}
                              </span>
                            ) : null}
                          </div>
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
        <section
          className={cn(
            "min-w-0 flex-col lg:static lg:z-auto lg:flex lg:min-h-0 lg:border-r lg:pb-0",
            // Phone: one chat over the whole screen, like a messenger.
            chatOpenOnPhone
              ? "fixed inset-0 z-40 flex bg-[var(--surface)] pb-[env(safe-area-inset-bottom)]"
              : "hidden",
          )}
        >
          {!selected ? (
            <div className="flex flex-1 items-center justify-center p-6 text-sm text-[var(--muted)]">
              {locale === "it"
                ? "Seleziona una conversazione"
                : "Select a conversation"}
            </div>
          ) : (
            <>
              <div className="flex items-center gap-1 border-b border-[var(--border)] px-1.5 py-1.5 lg:gap-2.5 lg:px-4 lg:py-2">
                <button
                  type="button"
                  onClick={() => setMobileChatOpen(false)}
                  aria-label={locale === "it" ? "Torna alle conversazioni" : "Back to conversations"}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[var(--foreground)] hover:bg-[var(--surface-muted)] lg:hidden"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                {(() => {
                  const person = participantPerson(
                    selected,
                    applicants,
                    residents,
                  );
                  return (
                    <button
                      type="button"
                      onClick={() => setContactOpen(true)}
                      title={locale === "it" ? "Apri contatto" : "Open contact"}
                      className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-md px-1.5 text-left hover:bg-[var(--surface-muted)]"
                    >
                      <PersonAvatar
                        firstName={person.firstName}
                        lastName={person.lastName}
                        className="h-8 w-8"
                        textClassName="text-[10px]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex min-w-0 items-baseline gap-1.5">
                          <span className="truncate text-sm font-medium">
                            {[person.firstName, person.lastName]
                              .filter(Boolean)
                              .join(" ")}
                          </span>
                          <span className="shrink-0 text-[10px] uppercase tracking-wide text-[var(--muted)]/50">
                            {channelLabel(selected.channel, locale)}
                          </span>
                        </div>
                        <div className="text-[11px] text-[var(--muted)]">
                          {locale === "it" ? "Tocca per il contatto" : "Tap for contact details"}
                        </div>
                      </div>
                    </button>
                  );
                })()}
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
                          "flex items-end gap-2",
                          isStaff ? "justify-end" : "justify-start",
                        )}
                      >
                        {!isStaff ? (
                          <PersonAvatar
                            name={msg.senderName}
                            className="h-7 w-7"
                            textClassName="text-[9px]"
                          />
                        ) : null}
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
                            {format(parseISO(msg.sentAt), "d MMM HH:mm", {
                              locale: dateLocale,
                            })}
                          </span>
                          <span className="whitespace-pre-wrap text-[var(--foreground)]">
                            {msg.body}
                          </span>
                          {msg.portalInvite ? (
                            <button
                              type="button"
                              onClick={() => {
                                setRole("applicant");
                                router.push(`/applicant/welcome?invite=${msg.conversationId}`);
                              }}
                              className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-[var(--accent)]/40 bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              {locale === "it" ? "Apri portale candidati" : "Open applicant portal"}
                            </button>
                          ) : null}
                        </span>
                        {isStaff ? (
                          <PersonAvatar
                            name={msg.senderName}
                            className="h-7 w-7"
                            textClassName="text-[9px]"
                          />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
              {selected.screening === "pending" ? (
                <div className="border-t border-[var(--border)] bg-[var(--warning-soft)]/40 p-3">
                  <p className="flex items-center gap-1.5 text-sm font-medium text-[var(--foreground)]">
                    <ShieldQuestion className="h-4 w-4 text-[var(--warning)]" />
                    {locale === "it" ? "Primo contatto" : "First contact"}
                  </p>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {locale === "it"
                      ? "Controlla che non sia spam. Accetta per rispondere, oppure ignora per eliminare il contatto."
                      : "Check it is not spam. Accept to reply, or ignore to delete the contact."}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button type="button" size="sm" onClick={() => acceptConversation(selected.id)}>
                      <Check className="h-3.5 w-3.5" />
                      {locale === "it" ? "Accetta conversazione" : "Accept conversation"}
                    </Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => setIgnoreStep(1)}>
                      <X className="h-3.5 w-3.5" />
                      {locale === "it" ? "Ignora" : "Ignore"}
                    </Button>
                  </div>
                </div>
              ) : (
              <div className="border-t border-[var(--border)] p-3">
                {drafting ? (
                  <p className="mb-2 flex items-center gap-1 text-[11px] text-[var(--muted)]">
                    <PenLine className="h-3 w-3 animate-pulse" />
                    {locale === "it"
                      ? "Bozza in preparazione…"
                      : "Preparing a draft…"}
                  </p>
                ) : null}
                {aiDraftActive ? (
                  <p className="mb-2 flex items-center gap-1 text-[11px] text-[var(--accent)]">
                    <PenLine className="h-3 w-3" />
                    {locale === "it"
                      ? "Bozza — modifica e approva per inviare."
                      : "Draft — edit and approve to send."}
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
                    <PenLine className="h-3.5 w-3.5" />
                    {locale === "it" ? "Bozza risposta" : "Draft reply"}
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
                  {selected.screening === "accepted" && !selected.participantId ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setInviteConfirm(true)}
                      disabled={Boolean(selected.portalInviteSentAt)}
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      {selected.portalInviteSentAt
                        ? locale === "it"
                          ? "Link portale inviato"
                          : "Portal link sent"
                        : locale === "it"
                          ? "Invia link portale candidati"
                          : "Send applicant portal link"}
                    </Button>
                  ) : null}
                </div>
              </div>
              )}
            </>
          )}
        </section>

        {/* Right — context */}
        <aside className="hidden min-h-[240px] flex-col bg-[var(--surface-muted)]/30 lg:flex lg:min-h-0">
          <div className="border-b border-[var(--border)] px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            {locale === "it" ? "Contesto" : "Context"}
          </div>
          <ScrollArea className="min-h-0 flex-1">
            {!selected ? (
              <p className="p-4 text-xs text-[var(--muted)]">—</p>
            ) : (
              <div className="space-y-4 p-4 text-sm">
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
                  ) : selected.lead ? (
                    <ul className="mt-2 space-y-1 text-xs">
                      <li className="font-medium text-[var(--foreground)]">
                        {selected.lead.firstName} {selected.lead.lastName}
                      </li>
                      <li className="text-[var(--muted)]">{selected.lead.contact}</li>
                      <li className="text-[var(--muted)]">
                        {locale === "it"
                          ? "Primo contatto — nessuna candidatura ancora"
                          : "First contact — no application yet"}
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

      {contactOpen && contact?.kind === "resident" ? (
        <ResidentDetailDrawer
          key={contact.id}
          residentId={contact.id}
          open
          onClose={() => setContactOpen(false)}
          locale={locale}
        />
      ) : null}
      {contactOpen && contact?.kind === "application" ? (
        <ApplicationDetailDrawer
          key={contact.id}
          applicationId={contact.id}
          open
          onClose={() => setContactOpen(false)}
          locale={locale}
        />
      ) : null}
      <ConfirmDialog
        open={ignoreStep === 1}
        title={locale === "it" ? "Ignorare questo contatto?" : "Ignore this contact?"}
        confirmLabel={locale === "it" ? "Sì, ignora" : "Yes, ignore"}
        cancelLabel={locale === "it" ? "Annulla" : "Cancel"}
        onConfirm={() => setIgnoreStep(2)}
        onCancel={() => setIgnoreStep(0)}
      >
        {locale === "it"
          ? "La conversazione non riceverà risposta."
          : "The conversation will not get a reply."}
      </ConfirmDialog>
      <ConfirmDialog
        open={ignoreStep === 2}
        title={locale === "it" ? "Conferma definitiva" : "Final confirmation"}
        confirmLabel={locale === "it" ? "Elimina contatto" : "Delete contact"}
        cancelLabel={locale === "it" ? "Annulla" : "Cancel"}
        onConfirm={() => {
          if (selected) ignoreConversation(selected.id);
          setIgnoreStep(0);
          setSelectedId(null);
          setMobileChatOpen(false);
        }}
        onCancel={() => setIgnoreStep(0)}
      >
        {locale === "it"
          ? "Il contatto e i suoi messaggi verranno eliminati definitivamente."
          : "The contact and its messages will be deleted permanently."}
      </ConfirmDialog>
      <ConfirmDialog
        open={inviteConfirm}
        title={locale === "it" ? "Inviare il link al portale?" : "Send the portal link?"}
        confirmLabel={locale === "it" ? "Invia link" : "Send link"}
        cancelLabel={locale === "it" ? "Annulla" : "Cancel"}
        onConfirm={() => {
          if (selected) sendPortalInvite(selected.id);
          setInviteConfirm(false);
        }}
        onCancel={() => setInviteConfirm(false)}
      >
        {locale === "it"
          ? "La persona riceverà nella chat il link al modulo del portale candidati."
          : "The person gets the link to the applicant portal form in this chat."}
      </ConfirmDialog>
      <Drawer
        open={contactOpen && contact?.kind === "none"}
        onClose={() => setContactOpen(false)}
        title={selected ? participantName(selected, applicants, residents) : ""}
        widthClass="w-[min(92vw,26rem)]"
      >
        <div className="flex flex-col items-center gap-2 py-6 text-center">
          <UserRound className="h-8 w-8 text-[var(--muted)]" />
          <p className="text-sm font-medium">
            {locale === "it" ? "Nessun dato ancora" : "No data yet"}
          </p>
          <p className="max-w-xs text-xs text-[var(--muted)]">
            {locale === "it"
              ? "Primo contatto: non ci sono ancora una candidatura o un residente collegati."
              : "First contact: there is no application or resident linked yet."}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-2"
            onClick={() => setContactOpen(false)}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            {locale === "it" ? "Torna alla conversazione" : "Back to conversation"}
          </Button>
        </div>
      </Drawer>
    </div>
  );
}