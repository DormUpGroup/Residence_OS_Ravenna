"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  assertInventoryCounts,
  createSeedState,
  DEMO_STORAGE_KEY,
} from "@/lib/mock/seed";
import { notificationCategory, notificationTarget } from "@/lib/nav-unread";
import { derivePaymentReminders } from "@/lib/payment-reminders";
import { applicationStatusLabel, bedHasConflict, findAvailableBeds, getBedContext, stayExtensionSlot } from "@/lib/selectors";
import {
  applicantDocsApproved,
  getOfferContext,
  requirementsForApplicant,
} from "@/lib/applicant";
import type {
  ActivityEvent,
  ProfileType,
  StayReason,
  Announcement,
  Application,
  ApplicationStatus,
  DemoRole,
  DocumentRequirementKey,
  DocumentReviewStatus,
  Locale,
  Payment,
  MaintenanceCategory,
  MaintenancePriority,
  MaintenanceRequest,
  MaintenanceStatus,
  MessageChannel,
  PaymentStatus,
  ResidenceState,
  Resident,
  ResidentNotificationPrefs,
  StayChangeStatus,
  StayChangeType,
  Task,
  TaskCategory,
  TaskPriority,
  NotificationItem,
  StaffName,
  TaskTrigger,
} from "@/lib/types";
import { CHECK_IN_CHECKLIST } from "@/lib/types";
import {
  EMAIL_APPLICANT_EMAIL,
  EMAIL_INQUIRY,
  ERASMUS_INQUIRY,
  INSTAGRAM_DM,
  INSTAGRAM_HANDLE,
  WEBSITE_APPLICANT_EMAIL,
  classifyMaintenance,
  draftMissingDocumentReminder,
  draftOfferReminder,
  draftSentOfferMessage,
  extractInquiry,
  residentInquiryBody,
  stayFromMonths,
} from "@/lib/simulated-ai";
import { format } from "date-fns";
import { formatEuro } from "@/lib/utils";
import { DEMO_TODAY, demoNowIso } from "@/lib/demo-clock";
import { localizeValue } from "@/lib/i18n/content";
import { documentTypeLabel } from "@/lib/document-types";
import { TASK_RULES, MAINTENANCE_DUE_DAYS, dueDateFromNow } from "@/lib/task-priority";
import { applyTaskAutomation } from "@/lib/task-automation";
import { deriveScheduledTasks } from "@/lib/task-priority";

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function nowIso() {
  return demoNowIso();
}

function pushActivity(
  log: ActivityEvent[],
  actor: string,
  label: string,
  detail?: string,
): ActivityEvent[] {
  return [
    {
      id: uid("act"),
      at: nowIso(),
      actor,
      label,
      detail,
    },
    ...log,
  ].slice(0, 80);
}

type ResidenceActions = {
  setRole: (role: DemoRole) => void;
  setLocale: (locale: Locale) => void;
  setActiveApplicantId: (id: string) => void;
  setActiveResidentId: (id: string) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  /** Opening a menu category clears its unread counter. */
  markCategoryNotificationsRead: (category: string) => void;
  /** Clicking a highlighted item clears just that item's unread marker. */
  markTargetNotificationsRead: (category: string, targetId: string) => void;
  /** Opening an uploaded document clears its "new" marker. */
  markDocumentSeen: (documentId: string) => void;
  resetDemoData: () => void;

  addInternalNote: (conversationId: string, note: string) => void;
  sendReply: (input: {
    conversationId: string;
    body: string;
    asAiDraft?: boolean;
  }) => void;
  markConversationRead: (conversationId: string) => void;

  createApplication: (input: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    nationality: string;
    preferredRoomType: "single" | "twin";
    preferredMoveIn: string;
    preferredMoveOut: string;
    profileType: "student" | "professional";
    notes?: string;
  }) => string;
/** Staff override of the stage: only the status moves, nothing else is triggered. */
  changeApplicationStatusManually: (id: string, status: ApplicationStatus) => boolean;
  /** Undoes the latest manual stage change while it is still the current state. */
  rollbackApplicationStatus: (id: string) => boolean;
  setActiveStaff: (name: StaffName) => void;
  assignBedToApplication: (applicationId: string, bedId: string) => boolean;
  /** After the offer: proposes another bed; it applies only if the applicant accepts. */
  requestBedChange: (applicationId: string, bedId: string) => boolean;
  respondBedChange: (requestId: string, accept: boolean) => boolean;
  sendOffer: (applicationId: string) => boolean;
  acceptOffer: (applicationId: string) => boolean;
  declineOffer: (applicationId: string) => boolean;
  uploadApplicantDocument: (input: {
    applicantId: string;
    requirementKey: DocumentRequirementKey;
    fileName?: string;
  }) => boolean;
  acknowledgeContract: (applicationId: string) => boolean;
  sendApplicantMessage: (input: {
    conversationId?: string;
    subject?: string;
    body: string;
  }) => string;
  /** Verifies the deposit: needs an attached receipt, or `received` when the money arrived without one. */
  verifyDepositForApplication: (applicationId: string, opts?: { received?: boolean }) => boolean;
  completeCheckIn: (applicationId: string) => boolean;

  updateResident: (id: string, patch: Partial<Resident>) => void;

  reviewDocument: (id: string, status: DocumentReviewStatus, notes?: string) => void;

  /** Needs an attached receipt, or `received` when the money arrived without one. */
  verifyPayment: (id: string, opts?: { received?: boolean }) => boolean;
  rejectPaymentProof: (id: string, reason?: string) => boolean;
  /** Undoes a verification of a paid payment (back to receipt-pending, pending or overdue). */
  revokePaymentConfirmation: (id: string) => boolean;
  /** Charges a paid payment again with a new due date and tells the payer. */
  reissuePayment: (id: string, newDueDate: string) => boolean;
  /** Card payment through the online checkout: confirmed on the spot, no receipt to check. */
  payOnline: (id: string) => boolean;
  sendPaymentReminder: (id: string) => boolean;

  createTask: (input: {
    title: string;
    category: TaskCategory;
    assignee: string;
    /** "auto" lets the urgency rules decide; any level pins it by hand. */
    priority: TaskPriority | "auto";
    dueDate?: string;
    description?: string;
    withCheckInChecklist?: boolean;
  }) => void;
  updateTask: (
    id: string,
    patch: Partial<Pick<Task, "status" | "assignee" | "title" | "description">> & {
      priority?: TaskPriority | "auto";
    },
  ) => void;
  /** Creates the time-based tasks (overdue rent, upcoming check-in / check-out). */
  syncScheduledTasks: () => void;
  /** Sends the due-date reminders owed today and marks long-unpaid transfers overdue. */
  syncPaymentReminders: () => void;
  toggleChecklistItem: (taskId: string, itemId: string) => void;
  addTaskComment: (taskId: string, author: string, body: string) => void;
  updateMaintenance: (
    id: string,
    patch: Partial<
      Pick<MaintenanceRequest, "status" | "priority" | "assignedTo" | "resolutionConfirmedByResident">
    >,
  ) => void;
  createMaintenanceRequest: (input: {
    title: string;
    description: string;
    category: MaintenanceCategory;
    priority?: MaintenancePriority;
    preferredAvailability?: string;
    photoName?: string;
    residentId?: string;
  }) => string;
  addMaintenanceComment: (id: string, body: string, asStaff?: boolean) => void;
  confirmMaintenanceResolution: (id: string) => void;

  submitPaymentProof: (id: string, note?: string, fileName?: string) => void;

  sendResidentMessage: (input: {
    conversationId?: string;
    subject?: string;
    body: string;
  }) => string;

  createStayChangeRequest: (input: {
    type: StayChangeType;
    proposedDate: string;
    note?: string;
  }) => string;
  reviewStayChangeRequest: (
    id: string,
    status: StayChangeStatus,
    reviewedBy?: string,
  ) => boolean;

  updateResidentNotificationPrefs: (
    id: string,
    prefs: Partial<ResidentNotificationPrefs>,
  ) => void;

  createAnnouncement: (input: {
    title: string;
    body: string;
    audience: Announcement["audience"];
    author: string;
    publish: boolean;
  }) => void;
  toggleAnnouncementPublished: (id: string) => void;

  createReservation: (input: {
    bedId: string;
    startDate: string;
    endDate: string;
    applicantId?: string;
    residentId?: string;
    status?: "pending" | "confirmed";
  }) => boolean;
  cancelReservation: (reservationId: string) => boolean;
  setBedMaintenance: (bedId: string, blocked: boolean) => boolean;

  confirmDemoContract: (applicationId: string) => boolean;
  /** Nudges the applicant about an offer that has not been answered yet. */
  sendOfferReminder: (applicationId: string) => boolean;
  sendDocumentReminder: (applicationId: string) => boolean;
  approveApplicantDocuments: (applicantId: string) => number;
  simulateWebsiteApplication: () => {
    created: boolean;
    conversationId: string;
    applicantId: string;
    applicationId: string;
  };
  /** First contact by email: a conversation only, waiting for the spam filter. */
  simulateIncomingEmail: () => { created: boolean; conversationId: string };
  /** First contact by Instagram DM: a conversation only, waiting for the spam filter. */
  simulateInstagramMessage: () => { created: boolean; conversationId: string };
  acceptConversation: (conversationId: string) => void;
  /** Deletes a first contact with its messages and notices. */
  ignoreConversation: (conversationId: string) => void;
  /** Sends the applicant-portal link in the chat. */
  sendPortalInvite: (conversationId: string) => boolean;
  /** Portal form filled in from an invite: creates the applicant and the application. */
  submitApplicantOnboarding: (
    conversationId: string,
    form: ApplicantOnboardingForm,
  ) => { applicantId: string; applicationId: string } | null;
  simulateResidentInquiry: () => {
    created: boolean;
    conversationId: string;
    residentId: string;
  };
};

export type ResidenceStore = ResidenceState & ResidenceActions;

export type ApplicantOnboardingForm = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  nationality: string;
  moveIn: string;
  moveOut: string;
  profileType: ProfileType;
  stayReason: StayReason;
  stayReasonNote?: string;
};

type FirstContactChannel = "email" | "instagram";

const FIRST_CONTACT: Record<
  FirstContactChannel,
  { firstName: string; lastName: string; contact: string; subject: string; body: string }
> = {
  email: {
    firstName: "Noah",
    lastName: "Berg",
    contact: EMAIL_APPLICANT_EMAIL,
    subject: "Room request",
    body: EMAIL_INQUIRY,
  },
  instagram: {
    firstName: "Marta",
    lastName: "Kowalska",
    contact: INSTAGRAM_HANDLE,
    subject: "Instagram DM",
    body: INSTAGRAM_DM,
  },
};

/** New first-contact conversation (no applicant yet), or the existing one for that contact. */
function openFirstContact(
  state: ResidenceStore,
  channel: FirstContactChannel,
): { created: boolean; conversationId: string; patch?: Partial<ResidenceStore> } {
  const preset = FIRST_CONTACT[channel];
  const existing = state.conversations.find(
    (c) =>
      c.channel === channel &&
      (c.lead?.contact === preset.contact ||
        (c.participantType === "applicant" &&
          state.applicants.some((a) => a.id === c.participantId && a.email === preset.contact))),
  );
  if (existing) return { created: false, conversationId: existing.id };
  const conversationId = uid("cnv");
  const at = nowIso();
  const name = `${preset.firstName} ${preset.lastName}`;
  return {
    created: true,
    conversationId,
    patch: {
      conversations: [
        {
          id: conversationId,
          subject: preset.subject,
          participantType: "applicant",
          channel,
          status: "open",
          updatedAt: at,
          unreadCount: 1,
          internalNotes: [],
          screening: "pending",
          lead: { firstName: preset.firstName, lastName: preset.lastName, contact: preset.contact },
        },
        ...state.conversations,
      ],
      messages: [
        ...state.messages,
        {
          id: uid("msg"),
          conversationId,
          sender: "applicant",
          senderName: name,
          body: preset.body,
          sentAt: at,
          channel,
        },
      ],
      notifications: [
        {
          id: uid("ntf"),
          role: "manager",
          title:
            state.locale === "it"
              ? channel === "email"
                ? "Nuovo contatto via email"
                : "Nuovo contatto da Instagram"
              : channel === "email"
                ? "New email contact"
                : "New Instagram contact",
          body: name,
          createdAt: at,
          read: false,
          href: `/manage/inbox?conversation=${conversationId}`,
        },
        ...state.notifications,
      ],
      activityLog: pushActivity(
        state.activityLog,
        channel === "email" ? "Email" : "Instagram",
        "First contact received",
        name,
      ),
    },
  };
}

const LOCALIZED_COLLECTIONS = [
  "apartments",
  "rooms",
  "beds",
  "applicants",
  "residents",
  "applications",
  "reservations",
  "contracts",
  "documents",
  "payments",
  "conversations",
  "messages",
  "maintenanceRequests",
  "stayChangeRequests",
  "tasks",
  "announcements",
  "notifications",
  "activityLog",
] as const;

/** Translates known record content (seed text, generated labels) to `locale`. */
function localizeCollections(locale: Locale, state: ResidenceState): Partial<ResidenceState> {
  const out: Record<string, unknown> = {};
  for (const key of LOCALIZED_COLLECTIONS) {
    out[key] = localizeValue(locale, state[key]);
  }
  return out as Partial<ResidenceState>;
}

/** A payment is verified on a bank receipt, or when staff say the money arrived without one. */
function canVerifyPayment(payment: Payment, received?: boolean) {
  if (payment.status === "paid" || payment.status === "cancelled") return false;
  return payment.status === "proof_submitted" || Boolean(received);
}

/** Notice for the person who owes a payment, shown in their portal's bell. */
function payerNotice(
  state: ResidenceState,
  payment: Payment,
  titleIt: string,
  titleEn: string,
  bodyIt: string,
  bodyEn: string,
): NotificationItem {
  const forApplicant = Boolean(payment.applicantId) && !payment.residentId;
  const it = state.locale === "it";
  return {
    id: uid("ntf"),
    role: forApplicant ? "applicant" : "resident",
    recipientId: forApplicant ? payment.applicantId : payment.residentId,
    title: it ? titleIt : titleEn,
    body: it ? bodyIt : bodyEn,
    createdAt: nowIso(),
    read: false,
    href: forApplicant ? "/applicant/payments" : `/resident/payments?payment=${payment.id}`,
  };
}

/**
 * Older saved states can hold an application past the offer with no bed chosen, so its Offer page
 * would be empty. Such applications get the seed's bed (and reservation) back.
 */
function repairPostOfferBeds<T extends ResidenceStore>(saved: T, seed: ResidenceStore): T {
  const needsBed = (a: Application) =>
    !a.assignedBedId && (BED_CHANGE_STATUSES.has(a.status) || a.status === "checked_in");
  if (!saved.applications.some(needsBed)) return saved;
  let reservations = saved.reservations;
  let beds = saved.beds;
  const applications = saved.applications.map((a) => {
    if (!needsBed(a)) return a;
    const fromSeed = seed.applications.find((x) => x.id === a.id)?.assignedBedId;
    if (!fromSeed) return a;
    if (!reservations.some((r) => r.applicantId === a.applicantId && r.status !== "cancelled")) {
      const seedReservation = seed.reservations.find((r) => r.applicantId === a.applicantId);
      if (seedReservation) reservations = [...reservations, seedReservation];
    }
    beds = beds.map((b) => (b.id === fromSeed && b.status === "available" ? { ...b, status: "reserved" as const } : b));
    return { ...a, assignedBedId: fromSeed };
  });
  return { ...saved, applications, reservations, beds };
}

/** Stages in which the applicant may upload documents. */
const DOCUMENT_UPLOAD_STATUSES = new Set<ApplicationStatus>(["offer_accepted", "documents_pending"]);

/** Stages after the offer went out: the bed can then change only with the applicant's consent. */
const BED_CHANGE_STATUSES = new Set<ApplicationStatus>([
  "offer_sent",
  "offer_accepted",
  "documents_pending",
  "deposit_pending",
  "contract_ready",
  "confirmed",
]);

function createLocalizedSeed(): ResidenceState {
  const fresh = createSeedState();
  assertInventoryCounts(fresh);
  return { ...fresh, ...localizeCollections(fresh.locale, fresh) };
}

const seed = createLocalizedSeed();

// Task automation reacts to every state change; whole-state replacements (reset) must not
// be mistaken for events.
let taskAutomationSuspended = false;
function suspendTaskAutomation(run: () => void) {
  taskAutomationSuspended = true;
  try {
    run();
  } finally {
    taskAutomationSuspended = false;
  }
}

export const useResidenceStore = create<ResidenceStore>()(
  persist(
    (set, get) => ({
      ...seed,

      setRole: (role) => set({ role }),
      setLocale: (locale) =>
        set((state) => ({ locale, ...localizeCollections(locale, state) })),
      setActiveApplicantId: (activeApplicantId) => set({ activeApplicantId }),
      setActiveResidentId: (activeResidentId) => set({ activeResidentId }),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),

      markNotificationRead: (id) =>
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n,
          ),
        })),

      markCategoryNotificationsRead: (category) =>
        set((state) => {
          const touched = state.notifications.some(
            (n) => !n.read && notificationCategory(n.href) === category,
          );
          if (!touched) return state;
          return {
            notifications: state.notifications.map((n) =>
              !n.read && notificationCategory(n.href) === category ? { ...n, read: true } : n,
            ),
          };
        }),

      markTargetNotificationsRead: (category, targetId) =>
        set((state) => {
          // A notice about one document stays unread until that document is opened.
          const hit = (n: NotificationItem) =>
            !n.read &&
            !n.href?.includes("doc=") &&
            notificationTarget(n.href)?.category === category &&
            notificationTarget(n.href)?.id === targetId;
          if (!state.notifications.some(hit)) return state;
          return {
            notifications: state.notifications.map((n) => (hit(n) ? { ...n, read: true } : n)),
          };
        }),

      markDocumentSeen: (documentId) =>
        set((state) => {
          const hit = (n: NotificationItem) =>
            !n.read && Boolean(n.href?.includes(`doc=${documentId}`));
          if (!state.notifications.some(hit)) return state;
          return {
            notifications: state.notifications.map((n) => (hit(n) ? { ...n, read: true } : n)),
          };
        }),

      markAllNotificationsRead: () =>
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.role === "manager" || n.role === "all" ? { ...n, read: true } : n,
          ),
        })),

      resetDemoData: () => {
        const fresh = createSeedState();
        assertInventoryCounts(fresh);
        const { locale } = get();
        suspendTaskAutomation(() => set({ ...fresh, ...localizeCollections(locale, fresh), locale }));
      },

      addInternalNote: (conversationId, note) =>
        set((state) => ({
          conversations: state.conversations.map((c) =>
            c.id === conversationId
              ? { ...c, internalNotes: [...c.internalNotes, note], updatedAt: nowIso() }
              : c,
          ),
          messages: [
            ...state.messages,
            {
              id: uid("msg"),
              conversationId,
              sender: "staff" as const,
              senderName: "Staff",
              body: note,
              sentAt: nowIso(),
              channel: "internal" as MessageChannel,
              isInternalNote: true,
            },
          ],
          activityLog: pushActivity(state.activityLog, "Staff", "Added internal note"),
        })),

      sendReply: ({ conversationId, body, asAiDraft }) =>
        set((state) => {
          const conversation = state.conversations.find((c) => c.id === conversationId);
          if (!conversation) return state;
          return {
            messages: [
              ...state.messages,
              {
                id: uid("msg"),
                conversationId,
                sender: "staff" as const,
                senderName: "Marianna",
                body,
                sentAt: nowIso(),
                channel: conversation.channel,
                aiDraft: asAiDraft,
              },
            ],
            conversations: state.conversations.map((c) =>
              c.id === conversationId
                ? { ...c, updatedAt: nowIso(), unreadCount: 0, status: "pending" as const }
                : c,
            ),
            notifications:
              (conversation.participantType === "applicant" ||
                conversation.participantType === "resident") &&
              conversation.participantId
                ? [
                    {
                      id: uid("ntf"),
                      role: conversation.participantType,
                      title: state.locale === "it" ? "Nuova risposta" : "New reply",
                      body: body.slice(0, 120),
                      createdAt: nowIso(),
                      read: false,
                      recipientId: conversation.participantId,
                      href:
                        conversation.participantType === "applicant"
                          ? "/applicant/messages"
                          : `/resident/messages?conversation=${conversationId}`,
                    },
                    ...state.notifications,
                  ]
                : state.notifications,
            activityLog: pushActivity(
              state.activityLog,
              "Marianna",
              asAiDraft ? "Approved draft" : "Sent reply",
              conversation.subject,
            ),
          };
        }),

      markConversationRead: (conversationId) =>
        set((state) => ({
          conversations: state.conversations.map((c) =>
            c.id === conversationId ? { ...c, unreadCount: 0 } : c,
          ),
        })),

      createApplication: (input) => {
        const applicantId = uid("apl");
        const applicationId = uid("app");
        set((state) => ({
          applicants: [
            ...state.applicants,
            {
              id: applicantId,
              firstName: input.firstName,
              lastName: input.lastName,
              email: input.email,
              phone: input.phone,
              nationality: input.nationality,
              preferredLanguage: "en",
              profileType: input.profileType,
              preferredRoomType: input.preferredRoomType,
              preferredMoveIn: input.preferredMoveIn,
              preferredMoveOut: input.preferredMoveOut,
              notes: input.notes,
            },
          ],
          applications: [
            ...state.applications,
            {
              id: applicationId,
              applicantId,
              submittedAt: nowIso(),
              status: "new_inquiry",
              preferredRoomType: input.preferredRoomType,
              preferredMoveIn: input.preferredMoveIn,
              preferredMoveOut: input.preferredMoveOut,
              notes: input.notes,
              missingDocuments: ["passport"],
              timeline: [
                {
                  id: uid("atl"),
                  at: nowIso(),
                  actor: "Staff",
                  label: "Application created",
                },
              ],
            },
          ],
          activityLog: pushActivity(
            state.activityLog,
            "Staff",
            "Created application",
            `${input.firstName} ${input.lastName}`,
          ),
        }));
        return applicationId;
      },

      setActiveStaff: (activeStaff) => set({ activeStaff }),

      changeApplicationStatusManually: (id, status) => {
        const state = get();
        const app = state.applications.find((a) => a.id === id);
        if (!app || app.status === status) return false;
        const applicant = state.applicants.find((a) => a.id === app.applicantId);
        const who = state.activeStaff;
        const detail = `${applicant ? `${applicant.firstName} ${applicant.lastName}: ` : ""}${applicationStatusLabel(app.status, state.locale)} → ${applicationStatusLabel(status, state.locale)}`;
        set((s) => ({
          applications: s.applications.map((a) =>
            a.id === id
              ? {
                  ...a,
                  status,
                  timeline: [
                    ...a.timeline,
                    {
                      id: uid("atl"),
                      at: nowIso(),
                      actor: who,
                      label: "Manual status change",
                      detail,
                      manual: true,
                      fromStatus: app.status,
                      toStatus: status,
                    },
                  ],
                }
              : a,
          ),
          activityLog: pushActivity(s.activityLog, who, "Manual status change", detail),
        }));
        return true;
      },

      rollbackApplicationStatus: (id) => {
        const state = get();
        const app = state.applications.find((a) => a.id === id);
        const last = app?.timeline[app.timeline.length - 1];
        if (!app || !last?.manual || !last.fromStatus || last.toStatus !== app.status) return false;
        const applicant = state.applicants.find((a) => a.id === app.applicantId);
        const who = state.activeStaff;
        const detail = `${applicant ? `${applicant.firstName} ${applicant.lastName}: ` : ""}${applicationStatusLabel(app.status, state.locale)} → ${applicationStatusLabel(last.fromStatus, state.locale)}`;
        set((s) => ({
          applications: s.applications.map((a) =>
            a.id === id
              ? {
                  ...a,
                  status: last.fromStatus!,
                  // The reverted entry stops being "latest manual", so it cannot be undone twice.
                  timeline: [
                    ...a.timeline.map((e) => (e.id === last.id ? { ...e, manual: false } : e)),
                    {
                      id: uid("atl"),
                      at: nowIso(),
                      actor: who,
                      label: "Manual status change reverted",
                      detail,
                    },
                  ],
                }
              : a,
          ),
          activityLog: pushActivity(s.activityLog, who, "Manual status change reverted", detail),
        }));
        return true;
      },

      assignBedToApplication: (applicationId, bedId) => {
        const state = get();
        const app = state.applications.find((a) => a.id === applicationId);
        if (!app) return false;
        // After the offer, a bed change goes through requestBedChange (applicant consent).
        if (BED_CHANGE_STATUSES.has(app.status) && app.assignedBedId) return false;
        if (
          bedHasConflict(
            state.reservations,
            bedId,
            app.preferredMoveIn,
            app.preferredMoveOut,
          )
        ) {
          return false;
        }
        set((s) => {
          const existing = s.reservations.find(
            (r) => r.applicantId === app.applicantId && r.status !== "cancelled",
          );
          const reservations = existing
            ? s.reservations.map((r) =>
                r.id === existing.id
                  ? {
                      ...r,
                      bedId,
                      startDate: app.preferredMoveIn,
                      endDate: app.preferredMoveOut,
                      status: "pending" as const,
                    }
                  : r,
              )
            : [
                ...s.reservations,
                {
                  id: uid("rsv"),
                  applicantId: app.applicantId,
                  bedId,
                  status: "pending" as const,
                  startDate: app.preferredMoveIn,
                  endDate: app.preferredMoveOut,
                  createdAt: nowIso(),
                },
              ];
          return {
            reservations,
            beds: s.beds.map((b) => {
              if (b.id === bedId) return { ...b, status: "reserved" as const };
              if (existing && b.id === existing.bedId && b.status === "reserved") {
                return { ...b, status: "available" as const };
              }
              return b;
            }),
            applications: s.applications.map((a) =>
              a.id === applicationId
                ? {
                    ...a,
                    assignedBedId: bedId,
                    status:
                      a.status === "new_inquiry" || a.status === "availability_review"
                        ? ("availability_review" as ApplicationStatus)
                        : a.status,
                    timeline: [
                      ...a.timeline,
                      {
                        id: uid("atl"),
                        at: nowIso(),
                        actor: "Staff",
                        label: "Bed assigned",
                        detail: bedId,
                      },
                    ],
                  }
                : a,
            ),
            activityLog: pushActivity(s.activityLog, "Staff", "Assigned bed", bedId),
          };
        });
        return true;
      },

      requestBedChange: (applicationId, bedId) => {
        const state = get();
        const app = state.applications.find((a) => a.id === applicationId);
        if (!app?.assignedBedId || app.assignedBedId === bedId) return false;
        if (!BED_CHANGE_STATUSES.has(app.status)) return false;
        if (state.bedChangeRequests.some((r) => r.applicationId === applicationId && r.status === "pending")) {
          return false;
        }
        // Free for the stay dates (a bed occupied today may still be free by move-in).
        const free = findAvailableBeds(state, {
          startDate: app.preferredMoveIn,
          endDate: app.preferredMoveOut,
        });
        if (!free.some((b) => b.id === bedId)) return false;
        const applicant = state.applicants.find((a) => a.id === app.applicantId);
        set((s) => ({
          bedChangeRequests: [
            {
              id: uid("bcr"),
              applicationId,
              fromBedId: app.assignedBedId!,
              toBedId: bedId,
              status: "pending" as const,
              createdAt: nowIso(),
            },
            ...s.bedChangeRequests,
          ],
          applications: s.applications.map((a) =>
            a.id === applicationId
              ? {
                  ...a,
                  timeline: [
                    ...a.timeline,
                    {
                      id: uid("atl"),
                      at: nowIso(),
                      actor: "Staff",
                      label: "Bed change proposed",
                      detail: bedId,
                    },
                  ],
                }
              : a,
          ),
          notifications: [
            {
              id: uid("ntf"),
              role: "applicant" as const,
              title: s.locale === "it" ? "Proposta di cambio letto" : "Bed change proposed",
              body:
                applicant?.preferredLanguage === "en" || s.locale === "en"
                  ? "We suggest another bed. Please review it."
                  : "Ti proponiamo un altro letto. Rivedi la proposta.",
              createdAt: nowIso(),
              read: false,
              href: "/applicant/offer",
            },
            ...s.notifications,
          ],
          activityLog: pushActivity(s.activityLog, "Staff", "Proposed bed change", bedId),
        }));
        return true;
      },

      respondBedChange: (requestId, accept) => {
        const state = get();
        const request = state.bedChangeRequests.find((r) => r.id === requestId);
        if (!request || request.status !== "pending") return false;
        const app = state.applications.find((a) => a.id === request.applicationId);
        if (!app) return false;
        const stillFree = findAvailableBeds(state, {
          startDate: app.preferredMoveIn,
          endDate: app.preferredMoveOut,
        }).some((b) => b.id === request.toBedId);
        const applies = accept && stillFree;
        set((s) => ({
          bedChangeRequests: s.bedChangeRequests.map((r) =>
            r.id === requestId
              ? { ...r, status: applies ? ("accepted" as const) : ("declined" as const), respondedAt: nowIso() }
              : r,
          ),
          reservations: applies
            ? s.reservations.map((r) =>
                r.applicantId === app.applicantId && r.bedId === request.fromBedId
                  ? { ...r, bedId: request.toBedId }
                  : r,
              )
            : s.reservations,
          beds: applies
            ? s.beds.map((b) =>
                b.id === request.toBedId && b.status === "available"
                  ? { ...b, status: "reserved" as const }
                  : b.id === request.fromBedId && b.status === "reserved"
                    ? { ...b, status: "available" as const }
                    : b,
              )
            : s.beds,
          applications: s.applications.map((a) =>
            a.id === app.id
              ? {
                  ...a,
                  assignedBedId: applies ? request.toBedId : a.assignedBedId,
                  timeline: [
                    ...a.timeline,
                    {
                      id: uid("atl"),
                      at: nowIso(),
                      actor: "Applicant",
                      label: applies ? "Bed change accepted" : "Bed change declined",
                      detail: request.toBedId,
                    },
                  ],
                }
              : a,
          ),
          notifications: [
            {
              id: uid("ntf"),
              role: "manager" as const,
              title:
                s.locale === "it"
                  ? applies ? "Cambio letto accettato" : "Cambio letto rifiutato"
                  : applies ? "Bed change accepted" : "Bed change declined",
              body: request.toBedId,
              createdAt: nowIso(),
              read: false,
              href: `/manage/applications?id=${app.id}`,
            },
            ...s.notifications,
          ],
          activityLog: pushActivity(
            s.activityLog,
            "Applicant",
            applies ? "Accepted bed change" : "Declined bed change",
            request.toBedId,
          ),
        }));
        return applies || !accept;
      },

      sendOffer: (applicationId) => {
        const state = get();
        const app = state.applications.find((a) => a.id === applicationId);
        if (!app?.assignedBedId) return false;
        // An offer goes out once; later stages never send it again.
        if (app.status !== "new_inquiry" && app.status !== "availability_review") return false;
        const applicant = state.applicants.find((a) => a.id === app.applicantId);
        const bedCtx = getBedContext(state, app.assignedBedId);
        const bedLabel = bedCtx
          ? `${bedCtx.apartment?.code ?? ""} · ${bedCtx.room?.code ?? ""} · ${bedCtx.bed.code}`
          : app.assignedBedId;
        const replyLocale = applicant?.preferredLanguage ?? state.locale;
        const offerBody = draftSentOfferMessage({
          locale: replyLocale,
          name: applicant ? applicant.firstName : "there",
          bedLabel,
          rentLabel: formatEuro(bedCtx?.room?.monthlyRent ?? 0, replyLocale),
          moveIn: app.preferredMoveIn,
          moveOut: app.preferredMoveOut,
        });
        const existing = state.conversations.find(
          (c) =>
            c.applicationId === app.id ||
            (c.participantType === "applicant" && c.participantId === app.applicantId),
        );
        const conversationId = existing?.id ?? uid("cnv");
        set((s) => ({
          applications: s.applications.map((a) =>
            a.id === applicationId
              ? {
                  ...a,
                  status: "offer_sent" as ApplicationStatus,
                  timeline: [
                    ...a.timeline,
                    {
                      id: uid("atl"),
                      at: nowIso(),
                      actor: "Marianna",
                      label: "Offer sent",
                      detail: a.assignedBedId,
                    },
                  ],
                }
              : a,
          ),
          reservations: s.reservations.map((r) =>
            r.applicantId === app.applicantId && r.bedId === app.assignedBedId
              ? { ...r, status: "pending" as const }
              : r,
          ),
          conversations: existing
            ? s.conversations.map((c) =>
                c.id === conversationId
                  ? { ...c, updatedAt: nowIso(), status: "pending" as const, applicationId: app.id }
                  : c,
              )
            : [
                ...s.conversations,
                {
                  id: conversationId,
                  subject: replyLocale === "it" ? "Offerta di alloggio" : "Accommodation offer",
                  participantType: "applicant" as const,
                  participantId: app.applicantId,
                  channel: "portal" as const,
                  status: "pending" as const,
                  updatedAt: nowIso(),
                  unreadCount: 0,
                  applicationId: app.id,
                  internalNotes: [],
                },
              ],
          messages: [
            ...s.messages,
            {
              id: uid("msg"),
              conversationId,
              sender: "staff" as const,
              senderName: "Marianna",
              body: offerBody,
              sentAt: nowIso(),
              channel: existing?.channel ?? ("portal" as const),
              aiDraft: true,
            },
          ],
          notifications: [
            {
              id: uid("ntf"),
              role: "applicant" as const,
              title: s.locale === "it" ? "Offerta alloggio" : "Accommodation offer",
              body:
                s.locale === "it"
                  ? "Hai ricevuto un'offerta per un posto letto."
                  : "You received a bed offer.",
              createdAt: nowIso(),
              read: false,
              href: "/applicant/offer",
            },
            ...s.notifications,
          ],
          activityLog: pushActivity(s.activityLog, "Marianna", "Sent offer", applicationId),
        }));
        return true;
      },

      acceptOffer: (applicationId) => {
        const state = get();
        const app = state.applications.find((a) => a.id === applicationId);
        const applicant = state.applicants.find((a) => a.id === app?.applicantId);
        if (!app || !applicant || app.status !== "offer_sent" || !app.assignedBedId) {
          return false;
        }
        const requirements = requirementsForApplicant(applicant);
        set((s) => ({
          applications: s.applications.map((a) =>
            a.id === applicationId
              ? {
                  ...a,
                  status: "documents_pending" as ApplicationStatus,
                  missingDocuments: requirements.map((r) => r.key),
                  timeline: [
                    ...a.timeline,
                    {
                      id: uid("atl"),
                      at: nowIso(),
                      actor: `${applicant.firstName} ${applicant.lastName}`,
                      label: "Offer accepted",
                    },
                    {
                      id: uid("atl"),
                      at: nowIso(),
                      actor: "System",
                      label: "Documents requested",
                    },
                  ],
                }
              : a,
          ),
          reservations: s.reservations.map((r) =>
            r.applicantId === app.applicantId && r.bedId === app.assignedBedId
              ? { ...r, status: "confirmed" as const }
              : r,
          ),
          notifications: [
            {
              id: uid("ntf"),
              role: "manager" as const,
              title: s.locale === "it" ? "Offerta accettata" : "Offer accepted",
              body: `${applicant.firstName} ${applicant.lastName}`,
              createdAt: nowIso(),
              read: false,
              href: `/manage/applications?id=${applicationId}`,
            },
            ...s.notifications,
          ],
          activityLog: pushActivity(
            s.activityLog,
            `${applicant.firstName} ${applicant.lastName}`,
            "Accepted accommodation offer",
            applicationId,
          ),
        }));
        return true;
      },

      declineOffer: (applicationId) => {
        const state = get();
        const app = state.applications.find((a) => a.id === applicationId);
        const applicant = state.applicants.find((a) => a.id === app?.applicantId);
        if (!app || !applicant || app.status !== "offer_sent") return false;
        const bedId = app.assignedBedId;
        set((s) => ({
          applications: s.applications.map((a) =>
            a.id === applicationId
              ? {
                  ...a,
                  status: "withdrawn" as ApplicationStatus,
                  assignedBedId: undefined,
                  timeline: [
                    ...a.timeline,
                    {
                      id: uid("atl"),
                      at: nowIso(),
                      actor: `${applicant.firstName} ${applicant.lastName}`,
                      label: "Offer declined",
                    },
                  ],
                }
              : a,
          ),
          reservations: s.reservations.map((r) =>
            r.applicantId === app.applicantId && r.status !== "cancelled"
              ? { ...r, status: "cancelled" as const }
              : r,
          ),
          beds: bedId
            ? s.beds.map((b) =>
                b.id === bedId && b.status === "reserved"
                  ? { ...b, status: "available" as const }
                  : b,
              )
            : s.beds,
          notifications: [
            {
              id: uid("ntf"),
              role: "manager" as const,
              title: s.locale === "it" ? "Offerta rifiutata" : "Offer declined",
              body: `${applicant.firstName} ${applicant.lastName}`,
              createdAt: nowIso(),
              read: false,
              href: `/manage/applications?id=${applicationId}`,
            },
            ...s.notifications,
          ],
          activityLog: pushActivity(
            s.activityLog,
            `${applicant.firstName} ${applicant.lastName}`,
            "Declined accommodation offer",
            applicationId,
          ),
        }));
        return true;
      },

      uploadApplicantDocument: ({ applicantId, requirementKey, fileName }) => {
        const state = get();
        const applicant = state.applicants.find((a) => a.id === applicantId);
        const app = state.applications.find((a) => a.applicantId === applicantId);
        if (!applicant || !app) return false;
        // Documents are requested only once the offer was accepted.
        if (!DOCUMENT_UPLOAD_STATUSES.has(app.status)) return false;
        const requirement = requirementsForApplicant(applicant).find(
          (r) => r.key === requirementKey,
        );
        if (!requirement) return false;
        const existing = state.documents.find(
          (d) =>
            d.ownerType === "applicant" &&
            d.ownerId === applicantId &&
            d.requirementKey === requirementKey,
        );
        const demoName =
          fileName ??
          `${requirementKey}-${applicant.lastName.toLowerCase()}.pdf`;
        const docId = existing?.id ?? uid("doc");
        const preview =
          state.locale === "it"
            ? `Documento caricato: ${demoName}`
            : `Uploaded document: ${demoName}`;

        set((s) => {
          const documents = existing
            ? s.documents.map((d) =>
                d.id === existing.id
                  ? {
                      ...d,
                      title: requirement.title.en,
                      fileName: demoName,
                      uploadedAt: nowIso(),
                      reviewStatus: "under_review" as DocumentReviewStatus,
                      notes: undefined,
                      previewBody: preview,
                      requirementKey,
                    }
                  : d,
              )
            : [
                ...s.documents,
                {
                  id: docId,
                  title: requirement.title.en,
                  category: requirement.category,
                  ownerType: "applicant" as const,
                  ownerId: applicantId,
                  uploadedAt: nowIso(),
                  fileName: demoName,
                  reviewStatus: "under_review" as DocumentReviewStatus,
                  previewBody: preview,
                  requirementKey,
                },
              ];

          const checklistKeys = requirementsForApplicant(applicant).map((r) => r.key);
          const stillMissing = checklistKeys.filter((key) => {
            const doc = documents.find(
              (d) =>
                d.ownerType === "applicant" &&
                d.ownerId === applicantId &&
                d.requirementKey === key,
            );
            return !doc || doc.reviewStatus === "required" || doc.reviewStatus === "rejected";
          });

          return {
            documents,
            applications: s.applications.map((a) =>
              a.id === app.id
                ? {
                    ...a,
                    status:
                      a.status === "offer_accepted"
                        ? ("documents_pending" as ApplicationStatus)
                        : a.status,
                    missingDocuments: stillMissing,
                    timeline: [
                      ...a.timeline,
                      {
                        id: uid("atl"),
                        at: nowIso(),
                        actor: `${applicant.firstName} ${applicant.lastName}`,
                        label: "Document uploaded",
                        detail: requirement.title.en,
                      },
                    ],
                  }
                : a,
            ),
            notifications: [
              {
                id: uid("ntf"),
                role: "manager" as const,
                title:
                  s.locale === "it" ? "Documento da revisionare" : "Document to review",
                body: `${applicant.firstName} ${applicant.lastName} — ${requirement.title.en}`,
                createdAt: nowIso(),
                read: false,
                href: `/manage/applications?id=${app.id}&doc=${docId}`,
              },
              ...s.notifications,
            ],
            activityLog: pushActivity(
              s.activityLog,
              `${applicant.firstName} ${applicant.lastName}`,
              "Uploaded document",
              requirement.title.en,
            ),
          };
        });
        return true;
      },

      acknowledgeContract: (applicationId) => {
        const state = get();
        const app = state.applications.find((a) => a.id === applicationId);
        const applicant = state.applicants.find((a) => a.id === app?.applicantId);
        if (!app || !applicant || app.status !== "contract_ready") return false;
        set((s) => ({
          applications: s.applications.map((a) =>
            a.id === applicationId
              ? {
                  ...a,
                  status: "confirmed" as ApplicationStatus,
                  contractAcknowledgedAt: nowIso(),
                  timeline: [
                    ...a.timeline,
                    {
                      id: uid("atl"),
                      at: nowIso(),
                      actor: `${applicant.firstName} ${applicant.lastName}`,
                      label: "Contract acknowledged",
                    },
                  ],
                }
              : a,
          ),
          contracts: s.contracts.map((c) =>
            c.applicantId === app.applicantId
              ? { ...c, acknowledgedAt: nowIso() }
              : c,
          ),
          notifications: [
            {
              id: uid("ntf"),
              role: "manager" as const,
              title:
                s.locale === "it" ? "Contratto confermato" : "Contract acknowledged",
              body: `${applicant.firstName} ${applicant.lastName}`,
              createdAt: nowIso(),
              read: false,
              href: `/manage/applications?id=${applicationId}`,
            },
            {
              id: uid("ntf"),
              role: "applicant" as const,
              title:
                s.locale === "it" ? "Istruzioni di arrivo" : "Arrival instructions",
              body:
                s.locale === "it"
                  ? "Il contratto è confermato. Consulta le istruzioni di arrivo."
                  : "Contract confirmed. Review your arrival instructions.",
              createdAt: nowIso(),
              read: false,
              href: "/applicant/arrival",
            },
            ...s.notifications,
          ],
          activityLog: pushActivity(
            s.activityLog,
            `${applicant.firstName} ${applicant.lastName}`,
            "Acknowledged contract",
            applicationId,
          ),
        }));
        return true;
      },

      confirmDemoContract: (applicationId) => {
        const state = get();
        const app = state.applications.find((a) => a.id === applicationId);
        const applicant = state.applicants.find((a) => a.id === app?.applicantId);
        if (!app || !applicant || app.status !== "contract_ready") return false;
        set((s) => ({
          applications: s.applications.map((a) =>
            a.id === applicationId
              ? {
                  ...a,
                  status: "confirmed" as ApplicationStatus,
                  contractAcknowledgedAt: a.contractAcknowledgedAt ?? nowIso(),
                  timeline: [
                    ...a.timeline,
                    {
                      id: uid("atl"),
                      at: nowIso(),
                      actor: "Marianna",
                      label: "Demo contract confirmed",
                    },
                  ],
                }
              : a,
          ),
          contracts: s.contracts.map((c) =>
            c.applicantId === app.applicantId && c.status === "draft"
              ? { ...c, acknowledgedAt: nowIso() }
              : c,
          ),
          notifications: [
            {
              id: uid("ntf"),
              role: "applicant" as const,
              title: s.locale === "it" ? "Contratto confermato" : "Contract confirmed",
              body:
                s.locale === "it"
                  ? "La segreteria ha confermato il contratto."
                  : "The secretariat confirmed the contract.",
              createdAt: nowIso(),
              read: false,
              href: "/applicant/arrival",
            },
            ...s.notifications,
          ],
          activityLog: pushActivity(
            s.activityLog,
            "Marianna",
            "Confirmed demo contract",
            `${applicant.firstName} ${applicant.lastName}`,
          ),
        }));
        return true;
      },

      sendOfferReminder: (applicationId) => {
        const state = get();
        const app = state.applications.find((a) => a.id === applicationId);
        const applicant = state.applicants.find((a) => a.id === app?.applicantId);
        if (!app || !applicant || app.status !== "offer_sent") return false;
        const replyLocale = applicant.preferredLanguage ?? state.locale;
        const body = draftOfferReminder({ locale: replyLocale, name: applicant.firstName });
        const existing = state.conversations.find(
          (c) =>
            c.applicationId === app.id ||
            (c.participantType === "applicant" && c.participantId === applicant.id),
        );
        const conversationId = existing?.id ?? uid("cnv");
        set((s) => ({
          conversations: existing
            ? s.conversations.map((c) =>
                c.id === conversationId
                  ? { ...c, updatedAt: nowIso(), status: "pending" as const, applicationId: app.id }
                  : c,
              )
            : [
                ...s.conversations,
                {
                  id: conversationId,
                  subject: replyLocale === "it" ? "Offerta di alloggio" : "Accommodation offer",
                  participantType: "applicant" as const,
                  participantId: applicant.id,
                  channel: "email" as const,
                  status: "pending" as const,
                  updatedAt: nowIso(),
                  unreadCount: 0,
                  applicationId: app.id,
                  internalNotes: [],
                },
              ],
          messages: [
            ...s.messages,
            {
              id: uid("msg"),
              conversationId,
              sender: "staff" as const,
              senderName: "Marianna",
              body,
              sentAt: nowIso(),
              channel: existing?.channel ?? ("email" as const),
              aiDraft: true,
            },
          ],
          activityLog: pushActivity(s.activityLog, "Marianna", "Sent offer reminder", applicant.email),
        }));
        return true;
      },

      sendDocumentReminder: (applicationId) => {
        const state = get();
        const app = state.applications.find((a) => a.id === applicationId);
        const applicant = state.applicants.find((a) => a.id === app?.applicantId);
        if (!app || !applicant || app.missingDocuments.length === 0) return false;
        // Documents are requested only after the offer was accepted.
        if (app.status !== "offer_accepted" && app.status !== "documents_pending") return false;
        const replyLocale = applicant.preferredLanguage ?? state.locale;
        const body = draftMissingDocumentReminder({
          locale: replyLocale,
          name: applicant.firstName,
          documents: app.missingDocuments.map((key) => documentTypeLabel(replyLocale, key)),
        });
        const existing = state.conversations.find(
          (c) =>
            c.applicationId === app.id ||
            (c.participantType === "applicant" && c.participantId === applicant.id),
        );
        const conversationId = existing?.id ?? uid("cnv");
        set((s) => ({
          conversations: existing
            ? s.conversations.map((c) =>
                c.id === conversationId
                  ? { ...c, updatedAt: nowIso(), status: "pending" as const, applicationId: app.id }
                  : c,
              )
            : [
                ...s.conversations,
                {
                  id: conversationId,
                  subject:
                    replyLocale === "it" ? "Documenti mancanti" : "Missing documents",
                  participantType: "applicant" as const,
                  participantId: applicant.id,
                  channel: "email" as const,
                  status: "pending" as const,
                  updatedAt: nowIso(),
                  unreadCount: 0,
                  applicationId: app.id,
                  internalNotes: [],
                },
              ],
          messages: [
            ...s.messages,
            {
              id: uid("msg"),
              conversationId,
              sender: "staff" as const,
              senderName: "Marianna",
              body,
              sentAt: nowIso(),
              channel: existing?.channel ?? ("email" as const),
              aiDraft: true,
            },
          ],
          activityLog: pushActivity(
            s.activityLog,
            "Marianna",
            "Sent document reminder",
            applicant.email,
          ),
        }));
        return true;
      },

      approveApplicantDocuments: (applicantId) => {
        const state = get();
        const applicant = state.applicants.find((a) => a.id === applicantId);
        const app = state.applications.find((a) => a.applicantId === applicantId);
        if (!applicant || !app) return 0;
        const pendingIds = state.documents
          .filter(
            (d) =>
              d.ownerType === "applicant" &&
              d.ownerId === applicantId &&
              (d.reviewStatus === "under_review" ||
                d.reviewStatus === "submitted" ||
                d.reviewStatus === "pending"),
          )
          .map((d) => d.id);
        if (pendingIds.length === 0) return 0;
        set((s) => {
          const documents = s.documents.map((d) =>
            pendingIds.includes(d.id)
              ? { ...d, reviewStatus: "approved" as const }
              : d,
          );
          const approvedNow = applicantDocsApproved({ ...s, documents }, applicantId);
          const canAdvance =
            approvedNow &&
            (app.status === "documents_pending" || app.status === "offer_accepted");
          const offer = getOfferContext(s, app);
          const hasDeposit = s.payments.some(
            (p) => p.applicantId === applicantId && p.type === "deposit",
          );
          return {
            documents,
            applications: canAdvance
              ? s.applications.map((a) =>
                  a.id === app.id
                    ? {
                        ...a,
                        status: "deposit_pending" as ApplicationStatus,
                        missingDocuments: [],
                        timeline: [
                          ...a.timeline,
                          {
                            id: uid("atl"),
                            at: nowIso(),
                            actor: "Marianna",
                            label: "Documents approved — deposit requested",
                          },
                        ],
                      }
                    : a,
                )
              : s.applications,
            payments:
              canAdvance && !hasDeposit && offer
                ? [
                    ...s.payments,
                    {
                      id: uid("pay"),
                      applicantId,
                      type: "deposit" as const,
                      amount: offer.deposit,
                      dueDate: nowIso().slice(0, 10),
                      status: "pending" as const,
                      method: "Bonifico",
                      reference: `DEP-${applicantId.toUpperCase()}`,
                    },
                  ]
                : s.payments,
            notifications: [
              {
                id: uid("ntf"),
                role: "applicant" as const,
                title: s.locale === "it" ? "Documenti approvati" : "Documents approved",
                body: `${applicant.firstName} ${applicant.lastName}`,
                createdAt: nowIso(),
                read: false,
                href: canAdvance ? "/applicant/payments" : "/applicant/documents",
              },
              ...s.notifications,
            ],
            activityLog: pushActivity(
              s.activityLog,
              "Marianna",
              "Approved applicant documents",
              applicant.email,
            ),
          };
        });
        return pendingIds.length;
      },

      sendApplicantMessage: ({ conversationId, subject, body }) => {
        const state = get();
        const applicant = state.applicants.find((a) => a.id === state.activeApplicantId);
        if (!applicant) return "";
        const application = state.applications.find(
          (a) => a.applicantId === applicant.id,
        );
        let targetId = conversationId;
        if (!targetId) {
          const existing = state.conversations.find(
            (c) =>
              c.participantType === "applicant" && c.participantId === applicant.id,
          );
          targetId = existing?.id;
        }
        if (!targetId) {
          targetId = uid("cnv");
          set((s) => ({
            conversations: [
              {
                id: targetId!,
                subject:
                  subject ??
                  (s.locale === "it"
                    ? "Messaggio dal portale candidati"
                    : "Applicant portal message"),
                participantType: "applicant" as const,
                participantId: applicant.id,
                channel: "portal" as MessageChannel,
                status: "open" as const,
                updatedAt: nowIso(),
                unreadCount: 0,
                applicationId: application?.id,
                internalNotes: [],
              },
              ...s.conversations,
            ],
          }));
        }
        const cnvId = targetId;
        set((s) => ({
          messages: [
            ...s.messages,
            {
              id: uid("msg"),
              conversationId: cnvId,
              sender: "applicant" as const,
              senderName: `${applicant.firstName} ${applicant.lastName}`,
              body,
              sentAt: nowIso(),
              channel: "portal" as MessageChannel,
            },
          ],
          conversations: s.conversations.map((c) =>
            c.id === cnvId
              ? {
                  ...c,
                  updatedAt: nowIso(),
                  status: "open" as const,
                  unreadCount: c.unreadCount + 1,
                }
              : c,
          ),
          notifications: [
            {
              id: uid("ntf"),
              role: "manager" as const,
              title: s.locale === "it" ? "Messaggio candidato" : "Applicant message",
              body: body.slice(0, 120),
              createdAt: nowIso(),
              read: false,
              href: `/manage/inbox?conversation=${cnvId}`,
            },
            ...s.notifications,
          ],
          activityLog: pushActivity(
            s.activityLog,
            `${applicant.firstName} ${applicant.lastName}`,
            "Sent applicant portal message",
          ),
        }));
        return cnvId;
      },

      verifyDepositForApplication: (applicationId, opts) => {
        const current = get();
        const target = current.applications.find((a) => a.id === applicationId);
        const deposit = current.payments.find(
          (p) => p.applicantId === target?.applicantId && p.type === "deposit",
        );
        if (!target || !deposit || !canVerifyPayment(deposit, opts?.received)) return false;
        const who = current.activeStaff;
        set((state) => {
          const app = state.applications.find((a) => a.id === applicationId);
          if (!app) return state;
          const offer = getOfferContext(state, app);
          const hasDraft = state.contracts.some(
            (c) => c.applicantId === app.applicantId && c.status === "draft",
          );
          return {
            payments: state.payments.map((p) =>
              p.applicantId === app.applicantId && p.type === "deposit"
                ? {
                    ...p,
                    status: "paid" as PaymentStatus,
                    paidAt: nowIso(),
                    verifiedBy: who,
                  }
                : p,
            ),
            contracts:
              !hasDraft && offer
                ? [
                    ...state.contracts,
                    {
                      id: uid("ctr"),
                      applicantId: app.applicantId,
                      bedId: offer.bed.id,
                      startDate: offer.startDate,
                      endDate: offer.endDate,
                      monthlyRent: offer.monthlyRent,
                      deposit: offer.deposit,
                      status: "draft" as const,
                    },
                  ]
                : state.contracts,
            applications: state.applications.map((a) =>
              a.id === applicationId
                ? {
                    ...a,
                    status: "contract_ready" as ApplicationStatus,
                    timeline: [
                      ...a.timeline,
                      {
                        id: uid("atl"),
                        at: nowIso(),
                        actor: who,
                        label: "Deposit verified",
                      },
                    ],
                  }
                : a,
            ),
            notifications: [
              {
                id: uid("ntf"),
                role: "applicant" as const,
                title:
                  state.locale === "it" ? "Contratto pronto" : "Contract ready",
                body:
                  state.locale === "it"
                    ? "Il deposito è stato verificato. Puoi rivedere il contratto."
                    : "Deposit verified. You can review the contract.",
                createdAt: nowIso(),
                read: false,
                href: "/applicant/contract",
              },
              ...state.notifications,
            ],
            activityLog: pushActivity(
              state.activityLog,
              who,
              opts?.received && deposit.status !== "proof_submitted"
                ? "Marked deposit as received"
                : "Verified deposit",
              applicationId,
            ),
          };
        });
        return true;
      },

      completeCheckIn: (applicationId) => {
        const state = get();
        const app = state.applications.find((a) => a.id === applicationId);
        const applicant = state.applicants.find((a) => a.id === app?.applicantId);
        if (!app?.assignedBedId || !applicant) return false;
        const bed = state.beds.find((b) => b.id === app.assignedBedId);
        if (!bed) return false;
        const existingResident = state.residents.find(
          (r) =>
            r.applicantId === applicant.id ||
            r.email.toLowerCase() === applicant.email.toLowerCase(),
        );
        const residentId = existingResident?.id ?? uid("res");
        const room = state.rooms.find((r) => r.id === bed.roomId);
        const draftContract = state.contracts.find(
          (c) => c.applicantId === applicant.id && (!c.residentId || c.status === "draft"),
        );
        const newContractId = uid("ctr");
        const monthlyRent = draftContract?.monthlyRent ?? room?.monthlyRent ?? 420;
        const firstRent: Payment = {
          id: uid("pay"),
          residentId,
          contractId: draftContract?.id ?? newContractId,
          type: "rent",
          amount: monthlyRent,
          dueDate: app.preferredMoveIn,
          status: "pending",
          method: "Bonifico",
          reference: `RENT-${app.preferredMoveIn.slice(0, 7)}-${applicant.lastName.toUpperCase().slice(0, 6)}`,
        };
        set((s) => {
          const residents = existingResident
            ? s.residents.map((r) =>
                r.id === existingResident.id
                  ? {
                      ...r,
                      applicantId: applicant.id,
                      bedId: bed.id,
                      moveIn: app.preferredMoveIn,
                      moveOut: app.preferredMoveOut,
                      status: "active" as const,
                      firstName: applicant.firstName,
                      lastName: applicant.lastName,
                      email: applicant.email,
                      phone: applicant.phone,
                      nationality: applicant.nationality,
                      preferredLanguage: applicant.preferredLanguage,
                      profileType: applicant.profileType,
                      university: applicant.university,
                    }
                  : r,
              )
            : [
                ...s.residents,
                {
                  id: residentId,
                  applicantId: applicant.id,
                  firstName: applicant.firstName,
                  lastName: applicant.lastName,
                  email: applicant.email,
                  phone: applicant.phone,
                  nationality: applicant.nationality,
                  preferredLanguage: applicant.preferredLanguage,
                  profileType: applicant.profileType,
                  university: applicant.university,
                  bedId: bed.id,
                  moveIn: app.preferredMoveIn,
                  moveOut: app.preferredMoveOut,
                  status: "active" as const,
                },
              ];

          const contracts = draftContract
            ? s.contracts.map((c) =>
                c.id === draftContract.id
                  ? {
                      ...c,
                      residentId,
                      applicantId: applicant.id,
                      status: "active" as const,
                      signedAt: c.acknowledgedAt ?? nowIso(),
                    }
                  : c,
              )
            : [
                ...s.contracts,
                {
                  id: newContractId,
                  residentId,
                  applicantId: applicant.id,
                  bedId: bed.id,
                  startDate: app.preferredMoveIn,
                  endDate: app.preferredMoveOut,
                  monthlyRent: room?.monthlyRent ?? 420,
                  deposit: room?.monthlyRent ?? 420,
                  status: "active" as const,
                  signedAt: nowIso(),
                },
              ];

          return {
            residents,
            beds: s.beds.map((b) =>
              b.id === bed.id
                ? { ...b, status: "occupied" as const, residentId }
                : b,
            ),
            contracts,
            payments: s.payments.some((p) => p.residentId === residentId && p.type === "rent")
              ? s.payments
              : [...s.payments, firstRent],
            reservations: s.reservations.map((r) =>
              r.applicantId === app.applicantId
                ? { ...r, status: "confirmed" as const, residentId }
                : r,
            ),
            applications: s.applications.map((a) =>
              a.id === applicationId
                ? {
                    ...a,
                    status: "checked_in" as ApplicationStatus,
                    timeline: [
                      ...a.timeline,
                      {
                        id: uid("atl"),
                        at: nowIso(),
                        actor: "Alberto",
                        label: "Checked in",
                      },
                    ],
                  }
                : a,
            ),
            activeResidentId: residentId,
            notifications: [
              {
                id: uid("ntf"),
                role: "applicant" as const,
                title:
                  s.locale === "it"
                    ? "Benvenuto/a come residente"
                    : "Welcome as a resident",
                body:
                  s.locale === "it"
                    ? "Il check-in è completato. Il portale residente è disponibile."
                    : "Check-in is complete. The resident portal is available.",
                createdAt: nowIso(),
                read: false,
                href: "/resident",
              },
              ...s.notifications,
            ],
            activityLog: pushActivity(
              s.activityLog,
              "Alberto",
              "Completed check-in",
              `${applicant.firstName} ${applicant.lastName}`,
            ),
          };
        });
        return true;
      },

      updateResident: (id, patch) =>
        set((state) => ({
          residents: state.residents.map((r) => (r.id === id ? { ...r, ...patch } : r)),
          activityLog: pushActivity(state.activityLog, "Staff", "Updated resident", id),
        })),

      reviewDocument: (id, status, notes) =>
        set((state) => {
          const doc = state.documents.find((d) => d.id === id);
          const documents = state.documents.map((d) =>
            d.id === id ? { ...d, reviewStatus: status, notes } : d,
          );
          const nextState = { ...state, documents };
          let applications = state.applications;
          let payments = state.payments;
          let extraNotifications = state.notifications;

          if (doc?.ownerType === "applicant" && status === "approved") {
            const app = state.applications.find((a) => a.applicantId === doc.ownerId);
            if (
              app &&
              (app.status === "documents_pending" || app.status === "offer_accepted") &&
              applicantDocsApproved(nextState, doc.ownerId)
            ) {
              const offer = getOfferContext(state, app);
              const hasDeposit = state.payments.some(
                (p) => p.applicantId === doc.ownerId && p.type === "deposit",
              );
              applications = state.applications.map((a) =>
                a.id === app.id
                  ? {
                      ...a,
                      status: "deposit_pending" as ApplicationStatus,
                      missingDocuments: [],
                      timeline: [
                        ...a.timeline,
                        {
                          id: uid("atl"),
                          at: nowIso(),
                          actor: "Marianna",
                          label: "Documents approved — deposit requested",
                        },
                      ],
                    }
                  : a,
              );
              if (!hasDeposit && offer) {
                payments = [
                  ...state.payments,
                  {
                    id: uid("pay"),
                    applicantId: doc.ownerId,
                    type: "deposit" as const,
                    amount: offer.deposit,
                    dueDate: nowIso().slice(0, 10),
                    status: "pending" as PaymentStatus,
                    method: "Bonifico",
                    reference: `DEP-${doc.ownerId.toUpperCase()}`,
                  },
                ];
              }
              extraNotifications = [
                {
                  id: uid("ntf"),
                  role: "applicant" as const,
                  title:
                    state.locale === "it"
                      ? "Documenti approvati"
                      : "Documents approved",
                  body:
                    state.locale === "it"
                      ? "Puoi procedere con il deposito."
                      : "You can proceed with the deposit.",
                  createdAt: nowIso(),
                  read: false,
                  href: "/applicant/payments",
                },
                ...extraNotifications,
              ];
            }
          }

          return {
            documents,
            applications,
            payments,
            notifications: doc
              ? [
                  {
                    id: uid("ntf"),
                    role:
                      doc.ownerType === "applicant"
                        ? ("applicant" as const)
                        : doc.ownerType === "resident"
                          ? ("resident" as const)
                          : ("manager" as const),
                    title:
                      status === "approved"
                        ? state.locale === "it"
                          ? "Documento approvato"
                          : "Document approved"
                        : state.locale === "it"
                          ? "Documento rifiutato"
                          : "Document rejected",
                    body: doc.title,
                    createdAt: nowIso(),
                    read: false,
                    href:
                      doc.ownerType === "applicant"
                        ? "/applicant/documents"
                        : "/resident/documents",
                  },
                  ...extraNotifications,
                ]
              : extraNotifications,
            activityLog: pushActivity(state.activityLog, "Staff", `Document ${status}`, id),
          };
        }),

      verifyPayment: (id, opts) => {
        const state = get();
        const payment = state.payments.find((p) => p.id === id);
        if (!payment || !canVerifyPayment(payment, opts?.received)) return false;
        if (payment.applicantId && payment.type === "deposit") {
          const app = state.applications.find((a) => a.applicantId === payment.applicantId);
          if (app) return get().verifyDepositForApplication(app.id, opts);
        }
        const who = state.activeStaff;
        set((s) => ({
          payments: s.payments.map((p) =>
            p.id === id ? { ...p, status: "paid" as PaymentStatus, paidAt: nowIso(), verifiedBy: who } : p,
          ),
          notifications: [
            payerNotice(s, payment, "Pagamento confermato", "Payment confirmed", "Abbiamo registrato il tuo pagamento.", "We have recorded your payment."),
            ...s.notifications,
          ],
          activityLog: pushActivity(
            s.activityLog,
            who,
            opts?.received && payment.status !== "proof_submitted" ? "Marked payment as received" : "Verified payment",
            id,
          ),
        }));
        return true;
      },

      rejectPaymentProof: (id, reason) => {
        const state = get();
        const payment = state.payments.find((p) => p.id === id);
        if (payment?.status !== "proof_submitted") return false;
        const who = state.activeStaff;
        const nextStatus: PaymentStatus =
          payment.dueDate < format(DEMO_TODAY, "yyyy-MM-dd") ? "overdue" : "pending";
        const note = reason?.trim() || undefined;
        set((s) => ({
          payments: s.payments.map((p) =>
            p.id === id
              ? {
                  ...p,
                  status: nextStatus,
                  proofSubmittedAt: undefined,
                  proofNote: undefined,
                  proofFileName: undefined,
                  proofRejectedAt: nowIso(),
                  proofRejectionReason: note,
                }
              : p,
          ),
          notifications: [
            payerNotice(
              s,
              payment,
              "Ricevuta rifiutata",
              "Payment proof declined",
              `La ricevuta non è stata accettata${note ? `: ${note}` : ""}. Allega una nuova ricevuta.`,
              `Your receipt was not accepted${note ? `: ${note}` : ""}. Please attach a new receipt.`,
            ),
            ...s.notifications,
          ],
          activityLog: pushActivity(s.activityLog, who, "Declined payment proof", note ? `${id}: ${note}` : id),
        }));
        return true;
      },

      revokePaymentConfirmation: (id) => {
        const state = get();
        const payment = state.payments.find((p) => p.id === id);
        if (payment?.status !== "paid") return false;
        const who = state.activeStaff;
        const status: PaymentStatus = payment.proofFileName
          ? "proof_submitted"
          : payment.dueDate < format(DEMO_TODAY, "yyyy-MM-dd")
            ? "overdue"
            : "pending";
        set((s) => ({
          payments: s.payments.map((p) =>
            p.id === id ? { ...p, status, paidAt: undefined, verifiedBy: undefined } : p,
          ),
          notifications: [
            payerNotice(
              s,
              payment,
              "Conferma pagamento annullata",
              "Payment confirmation cancelled",
              "La conferma del tuo pagamento è stata annullata. L'amministrazione verificherà di nuovo.",
              "The confirmation of your payment was cancelled. The administration will check it again.",
            ),
            ...s.notifications,
          ],
          activityLog: pushActivity(s.activityLog, who, "Cancelled payment confirmation", id),
        }));
        return true;
      },

      reissuePayment: (id, newDueDate) => {
        const state = get();
        const payment = state.payments.find((p) => p.id === id);
        if (payment?.status !== "paid" || !newDueDate) return false;
        const who = state.activeStaff;
        set((s) => ({
          payments: s.payments.map((p) =>
            p.id === id
              ? {
                  ...p,
                  status: "pending" as PaymentStatus,
                  dueDate: newDueDate,
                  paidAt: undefined,
                  verifiedBy: undefined,
                  proofSubmittedAt: undefined,
                  proofNote: undefined,
                  proofFileName: undefined,
                  proofRejectedAt: undefined,
                  proofRejectionReason: undefined,
                  lastReminderAt: undefined,
                  lastAutoReminderOn: undefined,
                }
              : p,
          ),
          notifications: [
            payerNotice(
              s,
              payment,
              "Nuova richiesta di pagamento",
              "New payment request",
              `Ti chiediamo di nuovo il pagamento di ${formatEuro(payment.amount, "it")}, scadenza ${newDueDate}.`,
              `We are asking for the ${formatEuro(payment.amount, "en")} payment again, due ${newDueDate}.`,
            ),
            ...s.notifications,
          ],
          activityLog: pushActivity(s.activityLog, who, "Re-issued payment request", `${id} → ${newDueDate}`),
        }));
        return true;
      },

      payOnline: (id) => {
        const state = get();
        const payment = state.payments.find((p) => p.id === id);
        if (!payment || (payment.status !== "pending" && payment.status !== "overdue")) return false;
        const payer = payment.residentId
          ? state.residents.find((r) => r.id === payment.residentId)
          : state.applicants.find((a) => a.id === payment.applicantId);
        const name = payer ? `${payer.firstName} ${payer.lastName}` : "";
        set((s) => ({
          payments: s.payments.map((p) =>
            p.id === id
              ? {
                  ...p,
                  status: "paid" as PaymentStatus,
                  paidAt: nowIso(),
                  method: "Card",
                  verifiedBy: "Stripe",
                  proofRejectedAt: undefined,
                  proofRejectionReason: undefined,
                }
              : p,
          ),
          notifications: [
            payerNotice(
              s,
              payment,
              "Pagamento ricevuto",
              "Payment received",
              `Abbiamo ricevuto il pagamento con carta di ${formatEuro(payment.amount, "it")}.`,
              `We received your ${formatEuro(payment.amount, "en")} card payment.`,
            ),
            {
              id: uid("ntf"),
              role: "manager" as const,
              title: s.locale === "it" ? "Pagamento online ricevuto" : "Online payment received",
              body: `${name} — ${formatEuro(payment.amount, s.locale)}`,
              createdAt: nowIso(),
              read: false,
              href: `/manage/payments?payment=${payment.id}`,
            },
            ...s.notifications,
          ],
          activityLog: pushActivity(s.activityLog, name || "Resident", "Paid online by card", id),
        }));
        return true;
      },

      sendPaymentReminder: (id) => {
        const state = get();
        const payment = state.payments.find((p) => p.id === id);
        if (!payment || (payment.status !== "pending" && payment.status !== "overdue")) return false;
        const who = state.activeStaff;
        set((s) => ({
          payments: s.payments.map((p) => (p.id === id ? { ...p, lastReminderAt: nowIso() } : p)),
          notifications: [
            payerNotice(
              s,
              payment,
              "Promemoria di pagamento",
              "Payment reminder",
              `Ricordiamo il pagamento di ${formatEuro(payment.amount, "it")} in scadenza il ${payment.dueDate}.`,
              `A reminder about your ${formatEuro(payment.amount, "en")} payment due ${payment.dueDate}.`,
            ),
            ...s.notifications,
          ],
          activityLog: pushActivity(s.activityLog, who, "Sent payment reminder", id),
        }));
        return true;
      },

      createTask: (input) =>
        set((state) => ({
          tasks: [
            {
              id: uid("tsk"),
              title: input.title,
              description: input.description,
              status: "todo",
              priority: input.priority === "auto" ? TASK_RULES.manual.base : input.priority,
              priorityLocked: input.priority !== "auto",
              trigger: "manual" as const,
              category: input.category,
              dueDate: input.dueDate,
              assignee: input.assignee,
              createdAt: nowIso(),
              checklist: input.withCheckInChecklist
                ? CHECK_IN_CHECKLIST.map((item) => ({ ...item, done: false }))
                : [],
              comments: [],
            },
            ...state.tasks,
          ],
          activityLog: pushActivity(state.activityLog, "Staff", "Created task", input.title),
        })),

      updateTask: (id, patch) =>
        set((state) => {
          const { priority, ...rest } = patch;
          return {
            tasks: state.tasks.map((t) => {
              if (t.id !== id) return t;
              if (priority === undefined) return { ...t, ...rest };
              // A hand-picked level pins the priority; "auto" hands it back to the rules.
              return priority === "auto"
                ? { ...t, ...rest, priorityLocked: false }
                : { ...t, ...rest, priority, priorityLocked: true };
            }),
          };
        }),

      syncPaymentReminders: () =>
        set((state) => {
          const owed = derivePaymentReminders(state.payments, DEMO_TODAY);
          if (owed.length === 0) return {};
          const todayKey = format(DEMO_TODAY, "yyyy-MM-dd");
          const byId = new Map(owed.map((r) => [r.paymentId, r]));
          const notices: NotificationItem[] = [];
          const payments = state.payments.map((p) => {
            const r = byId.get(p.id);
            if (!r) return p;
            const amountIt = formatEuro(p.amount, "it");
            const amountEn = formatEuro(p.amount, "en");
            if (r.becomesOverdue) {
              notices.push(
                payerNotice(state, p, "Pagamento scaduto", "Payment overdue",
                  `Il pagamento di ${amountIt} (scadenza ${p.dueDate}) risulta scaduto: nessun bonifico ricevuto.`,
                  `Your ${amountEn} payment (due ${p.dueDate}) is overdue: no transfer was received.`),
              );
            } else if (r.kind === "before") {
              notices.push(
                payerNotice(state, p, "Pagamento in scadenza", "Payment due soon",
                  `Il pagamento di ${amountIt} scade tra 7 giorni (${p.dueDate}).`,
                  `Your ${amountEn} payment is due in 7 days (${p.dueDate}).`),
              );
            } else if (r.kind === "due") {
              notices.push(
                payerNotice(state, p, "Pagamento in scadenza oggi", "Payment due today",
                  `Oggi scade il pagamento di ${amountIt}.`,
                  `Your ${amountEn} payment is due today.`),
              );
            } else {
              notices.push(
                payerNotice(state, p, "Pagamento in ritardo", "Payment late",
                  `Il pagamento di ${amountIt} è in ritardo di ${-r.days} giorni.`,
                  `Your ${amountEn} payment is ${-r.days} day${r.days === -1 ? "" : "s"} late.`),
              );
            }
            return {
              ...p,
              lastAutoReminderOn: todayKey,
              status: r.becomesOverdue ? ("overdue" as PaymentStatus) : p.status,
            };
          });
          return { payments, notifications: [...notices, ...state.notifications] };
        }),

      syncScheduledTasks: () =>
        set((state) => {
          const seeds = deriveScheduledTasks(state, DEMO_TODAY, state.locale);
          if (seeds.length === 0) return {};
          return {
            tasks: [
              ...seeds.map((seed) => ({
                ...seed,
                id: uid("tsk"),
                status: "todo" as const,
                priority: TASK_RULES[seed.trigger ?? "manual"].base,
                createdAt: nowIso(),
                checklist: [],
                comments: [],
              })),
              ...state.tasks,
            ],
          };
        }),

      toggleChecklistItem: (taskId, itemId) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  checklist: t.checklist.map((c) =>
                    c.id === itemId ? { ...c, done: !c.done } : c,
                  ),
                }
              : t,
          ),
        })),

      addTaskComment: (taskId, author, body) =>
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  comments: [
                    ...t.comments,
                    { id: uid("tc"), author, body, createdAt: nowIso() },
                  ],
                }
              : t,
          ),
        })),

      updateMaintenance: (id, patch) =>
        set((state) => {
          const current = state.maintenanceRequests.find((m) => m.id === id);
          const nextStatus = patch.status;
          const tasks =
            (nextStatus || patch.priority) && current
              ? state.tasks.map((t) =>
                  t.relatedType === "maintenance" && t.relatedId === id
                    ? {
                        ...t,
                        priority: patch.priority && !t.priorityLocked ? patch.priority : t.priority,
                        status:
                          nextStatus === "resolved" || nextStatus === "closed"
                            ? ("done" as const)
                            : nextStatus === "in_progress" || nextStatus === "assigned"
                              ? ("doing" as const)
                              : t.status,
                      }
                    : t,
                )
              : state.tasks;
          const notifications =
            nextStatus && current?.residentId
              ? [
                  {
                    id: uid("ntf"),
                    role: "resident" as const,
                    title:
                      state.locale === "it"
                        ? "Aggiornamento manutenzione"
                        : "Maintenance update",
                    body: `${current.title}: ${nextStatus}`,
                    createdAt: nowIso(),
                    read: false,
                    recipientId: current.residentId,
                    href: `/resident/requests?request=${current.id}`,
                  },
                  ...state.notifications,
                ]
              : state.notifications;
          return {
            maintenanceRequests: state.maintenanceRequests.map((m) =>
              m.id === id ? { ...m, ...patch, updatedAt: nowIso() } : m,
            ),
            tasks,
            notifications,
            activityLog: pushActivity(state.activityLog, "Staff", "Updated maintenance", id),
          };
        }),

      createMaintenanceRequest: (input) => {
        const state = get();
        const residentId = input.residentId ?? state.activeResidentId;
        const resident = state.residents.find((r) => r.id === residentId);
        if (!resident) return "";
        const bed = state.beds.find((b) => b.id === resident.bedId);
        const room = state.rooms.find((r) => r.id === bed?.roomId);
        const apartmentId = room?.apartmentId;
        if (!apartmentId || !room) return "";
        const requestId = uid("mnt");
        const title = input.title;
        set((s) => ({
          maintenanceRequests: [
            {
              id: requestId,
              title,
              description: input.description,
              apartmentId,
              roomId: room.id,
              residentId,
              status: "submitted" as MaintenanceStatus,
              priority: input.priority ?? "medium",
              category: input.category,
              createdAt: nowIso(),
              updatedAt: nowIso(),
              preferredAvailability: input.preferredAvailability,
              photoName: input.photoName,
              comments: [],
              aiClassification: classifyMaintenance(
                input.description,
                input.category,
              ).label[s.locale],
            },
            ...s.maintenanceRequests,
          ],
          tasks: [
            {
              id: uid("tsk"),
              title:
                s.locale === "it"
                  ? `Manutenzione: ${title}`
                  : `Maintenance: ${title}`,
              description: input.description,
              status: "todo" as const,
              priority: (input.priority ?? "medium") as TaskPriority,
              category: "maintenance" as TaskCategory,
              dueDate: dueDateFromNow(DEMO_TODAY, MAINTENANCE_DUE_DAYS[input.priority ?? "medium"]),
              assignee: "Alberto",
              relatedType: "maintenance" as const,
              relatedId: requestId,
              trigger: "maintenance" as const,
              createdAt: nowIso(),
              checklist: [],
              comments: [],
            },
            ...s.tasks,
          ],
          notifications: [
            {
              id: uid("ntf"),
              role: "manager" as const,
              title: s.locale === "it" ? "Nuova manutenzione" : "New maintenance",
              body: `${resident.firstName} ${resident.lastName}: ${title}`,
              createdAt: nowIso(),
              read: false,
              href: `/manage/operations?section=maintenance&request=${requestId}`,
            },
            ...s.notifications,
          ],
          activityLog: pushActivity(
            s.activityLog,
            `${resident.firstName} ${resident.lastName}`,
            "Opened maintenance request",
            title,
          ),
        }));
        return requestId;
      },

      addMaintenanceComment: (id, body, asStaff = false) =>
        set((state) => {
          const request = state.maintenanceRequests.find((m) => m.id === id);
          if (!request) return state;
          const resident = state.residents.find((r) => r.id === request.residentId);
          const author = asStaff
            ? "Staff"
            : resident
              ? `${resident.firstName} ${resident.lastName}`
              : "Resident";
          return {
            maintenanceRequests: state.maintenanceRequests.map((m) =>
              m.id === id
                ? {
                    ...m,
                    updatedAt: nowIso(),
                    comments: [
                      ...m.comments,
                      {
                        id: uid("mc"),
                        author,
                        authorRole: asStaff ? ("staff" as const) : ("resident" as const),
                        body,
                        createdAt: nowIso(),
                      },
                    ],
                  }
                : m,
            ),
            notifications: asStaff
              ? [
                  {
                    id: uid("ntf"),
                    role: "resident" as const,
                    title:
                      state.locale === "it"
                        ? "Commento sulla richiesta"
                        : "Comment on your request",
                    body: body.slice(0, 120),
                    createdAt: nowIso(),
                    read: false,
                    recipientId: request.residentId,
                    href: `/resident/requests?request=${request.id}`,
                  },
                  ...state.notifications,
                ]
              : [
                  {
                    id: uid("ntf"),
                    role: "manager" as const,
                    title:
                      state.locale === "it"
                        ? "Commento residente"
                        : "Resident comment",
                    body: body.slice(0, 120),
                    createdAt: nowIso(),
                    read: false,
                    href: `/manage/operations?section=maintenance&request=${id}`,
                  },
                  ...state.notifications,
                ],
          };
        }),

      confirmMaintenanceResolution: (id) =>
        set((state) => ({
          maintenanceRequests: state.maintenanceRequests.map((m) =>
            m.id === id
              ? {
                  ...m,
                  resolutionConfirmedByResident: true,
                  status: "resolved" as MaintenanceStatus,
                  updatedAt: nowIso(),
                }
              : m,
          ),
          activityLog: pushActivity(
            state.activityLog,
            "Resident",
            "Confirmed maintenance resolution",
            id,
          ),
        })),

      submitPaymentProof: (id, note, fileName) =>
        set((state) => {
          const payment = state.payments.find((p) => p.id === id);
          if (!payment) return state;
          const actorPerson = payment.applicantId
            ? state.applicants.find((a) => a.id === payment.applicantId)
            : state.residents.find((r) => r.id === payment.residentId);
          const actorName = actorPerson
            ? `${actorPerson.firstName} ${actorPerson.lastName}`
            : payment.applicantId
              ? "Applicant"
              : "Resident";
          return {
            payments: state.payments.map((p) =>
              p.id === id
                ? {
                    ...p,
                    status: "proof_submitted" as PaymentStatus,
                    proofSubmittedAt: nowIso(),
                    proofNote: note,
                    proofFileName: fileName ?? `bonifico-${id}.pdf`,
                    proofRejectedAt: undefined,
                    proofRejectionReason: undefined,
                  }
                : p,
            ),
            applications:
              payment.applicantId && payment.type === "deposit"
                ? state.applications.map((a) =>
                    a.applicantId === payment.applicantId
                      ? {
                          ...a,
                          timeline: [
                            ...a.timeline,
                            {
                              id: uid("atl"),
                              at: nowIso(),
                              actor: actorName,
                              label: "Deposit proof submitted",
                            },
                          ],
                        }
                      : a,
                  )
                : state.applications,
            notifications: [
              payerNotice(
                state,
                payment,
                "Pagamento in attesa",
                "Payment pending",
                "L'amministrazione sta elaborando il tuo pagamento.",
                "The administration is processing your payment.",
              ),
              {
                id: uid("ntf"),
                role: "manager" as const,
                title:
                  state.locale === "it"
                    ? "Prova di pagamento inviata"
                    : "Payment proof submitted",
                body: payment.reference ?? payment.id,
                createdAt: nowIso(),
                read: false,
                href: `/manage/payments?payment=${payment.id}`,
              },
              ...state.notifications,
            ],
            activityLog: pushActivity(
              state.activityLog,
              actorName,
              "Submitted payment proof",
              id,
            ),
          };
        }),

      sendResidentMessage: ({ conversationId, subject, body }) => {
        const state = get();
        const resident = state.residents.find((r) => r.id === state.activeResidentId);
        if (!resident) return "";
        let targetId = conversationId;
        if (!targetId) {
          targetId = uid("cnv");
          set((s) => ({
            conversations: [
              {
                id: targetId!,
                subject: subject ?? (s.locale === "it" ? "Messaggio residente" : "Resident message"),
                participantType: "resident" as const,
                participantId: resident.id,
                channel: "portal" as MessageChannel,
                status: "open" as const,
                updatedAt: nowIso(),
                unreadCount: 0,
                internalNotes: [],
              },
              ...s.conversations,
            ],
          }));
        }
        const cnvId = targetId;
        set((s) => ({
          messages: [
            ...s.messages,
            {
              id: uid("msg"),
              conversationId: cnvId,
              sender: "resident" as const,
              senderName: `${resident.firstName} ${resident.lastName}`,
              body,
              sentAt: nowIso(),
              channel: "portal" as MessageChannel,
            },
          ],
          conversations: s.conversations.map((c) =>
            c.id === cnvId
              ? {
                  ...c,
                  updatedAt: nowIso(),
                  status: "open" as const,
                  unreadCount: c.unreadCount + 1,
                }
              : c,
          ),
          notifications: [
            {
              id: uid("ntf"),
              role: "manager" as const,
              title: s.locale === "it" ? "Messaggio residente" : "Resident message",
              body: body.slice(0, 120),
              createdAt: nowIso(),
              read: false,
              href: `/manage/inbox?conversation=${cnvId}`,
            },
            ...s.notifications,
          ],
          activityLog: pushActivity(
            s.activityLog,
            `${resident.firstName} ${resident.lastName}`,
            "Sent portal message",
          ),
        }));
        return cnvId;
      },

      createStayChangeRequest: (input) => {
        const state = get();
        const resident = state.residents.find((r) => r.id === state.activeResidentId);
        if (!resident) return "";
        const contract = state.contracts.find(
          (c) => c.residentId === resident.id && c.status !== "ended",
        );
        const requestId = uid("scr");
        set((s) => ({
          stayChangeRequests: [
            {
              id: requestId,
              residentId: resident.id,
              contractId: contract?.id,
              type: input.type,
              proposedDate: input.proposedDate,
              note: input.note,
              status: "pending",
              createdAt: nowIso(),
              updatedAt: nowIso(),
            },
            ...s.stayChangeRequests,
          ],
          contracts: contract
            ? s.contracts.map((c) =>
                c.id === contract.id && input.type === "extension"
                  ? { ...c, renewalRequested: true, status: "renewal_requested" as const }
                  : c,
              )
            : s.contracts,
          residents:
            input.type === "departure"
              ? s.residents.map((r) =>
                  r.id === resident.id ? { ...r, status: "leaving" as const } : r,
                )
              : s.residents,
          tasks: [
            {
              id: uid("tsk"),
              title:
                input.type === "extension"
                  ? s.locale === "it"
                    ? `Rinnovo: ${resident.firstName} ${resident.lastName}`
                    : `Renewal: ${resident.firstName} ${resident.lastName}`
                  : s.locale === "it"
                    ? `Partenza: ${resident.firstName} ${resident.lastName}`
                    : `Departure: ${resident.firstName} ${resident.lastName}`,
              description: input.note,
              status: "todo" as const,
              priority: "medium" as TaskPriority,
              category:
                input.type === "extension"
                  ? ("contract_renewal" as TaskCategory)
                  : ("check_out" as TaskCategory),
              dueDate: dueDateFromNow(
                DEMO_TODAY,
                TASK_RULES[input.type === "extension" ? "stay_extension" : "stay_departure"].dueInDays ?? 3,
              ),
              assignee: "Marianna",
              relatedType: "contract" as const,
              relatedId: contract?.id,
              trigger: (input.type === "extension" ? "stay_extension" : "stay_departure") as TaskTrigger,
              createdAt: nowIso(),
              checklist: [],
              comments: [],
            },
            ...s.tasks,
          ],
          notifications: [
            {
              id: uid("ntf"),
              role: "manager" as const,
              title:
                input.type === "extension"
                  ? s.locale === "it"
                    ? "Richiesta rinnovo"
                    : "Renewal request"
                  : s.locale === "it"
                    ? "Richiesta partenza"
                    : "Departure request",
              body: `${resident.firstName} ${resident.lastName} → ${input.proposedDate}`,
              createdAt: nowIso(),
              read: false,
              href: `/manage/residents?id=${resident.id}`,
            },
            ...s.notifications,
          ],
          activityLog: pushActivity(
            s.activityLog,
            `${resident.firstName} ${resident.lastName}`,
            input.type === "extension" ? "Requested extension" : "Proposed departure",
            input.proposedDate,
          ),
        }));
        return requestId;
      },

      reviewStayChangeRequest: (id, status, reviewedBy = "Marianna") => {
        const current = get();
        const pending = current.stayChangeRequests.find((r) => r.id === id);
        if (!pending) return false;
        if (
          status === "approved" &&
          pending.type === "extension" &&
          stayExtensionSlot(current, pending.residentId, pending.proposedDate) ===
            "conflict"
        ) {
          return false;
        }
        set((state) => {
          const request = state.stayChangeRequests.find((r) => r.id === id);
          if (!request) return state;
          const approved = status === "approved";
          return {
            stayChangeRequests: state.stayChangeRequests.map((r) =>
              r.id === id
                ? { ...r, status, reviewedBy, updatedAt: nowIso() }
                : r,
            ),
            contracts:
              approved && request.contractId
                ? state.contracts.map((c) => {
                    if (c.id !== request.contractId) return c;
                    if (request.type === "extension") {
                      return {
                        ...c,
                        endDate: request.proposedDate,
                        renewalRequested: false,
                        status: "active" as const,
                      };
                    }
                    return {
                      ...c,
                      endDate: request.proposedDate,
                      status: "ending_soon" as const,
                    };
                  })
                : state.contracts,
            residents: approved
              ? state.residents.map((r) => {
                  if (r.id !== request.residentId) return r;
                  if (request.type === "extension") {
                    return {
                      ...r,
                      moveOut: request.proposedDate,
                      status: "active" as const,
                    };
                  }
                  return {
                    ...r,
                    moveOut: request.proposedDate,
                    status: "leaving" as const,
                  };
                })
              : request.type === "departure" && status === "rejected"
                ? state.residents.map((r) =>
                    r.id === request.residentId ? { ...r, status: "active" as const } : r,
                  )
                : state.residents,
            notifications: [
              {
                id: uid("ntf"),
                role: "resident" as const,
                title:
                  status === "approved"
                    ? state.locale === "it"
                      ? "Richiesta approvata"
                      : "Request approved"
                    : state.locale === "it"
                      ? "Richiesta rifiutata"
                      : "Request declined",
                body: `${request.type} → ${request.proposedDate}`,
                createdAt: nowIso(),
                read: false,
                recipientId: request.residentId,
                href: "/resident/renewal",
              },
              ...state.notifications,
            ],
            activityLog: pushActivity(
              state.activityLog,
              reviewedBy,
              `Stay change ${status}`,
              request.id,
            ),
          };
        });
        return true;
      },

      updateResidentNotificationPrefs: (id, prefs) =>
        set((state) => ({
          residents: state.residents.map((r) =>
            r.id === id
              ? {
                  ...r,
                  notificationPrefs: {
                    announcements: true,
                    payments: true,
                    maintenance: true,
                    messages: true,
                    ...r.notificationPrefs,
                    ...prefs,
                  },
                }
              : r,
          ),
        })),

      createAnnouncement: (input) => {
        const announcementId = uid("ann");
        set((state) => ({
          announcements: [
            {
              id: announcementId,
              title: input.title,
              body: input.body,
              audience: input.audience,
              publishedAt: nowIso(),
              author: input.author,
              published: input.publish,
            },
            ...state.announcements,
          ],
          notifications: input.publish
            ? [
                {
                  id: uid("ntf"),
                  role: "resident" as const,
                  title: input.title,
                  body: input.body.slice(0, 120),
                  createdAt: nowIso(),
                  read: false,
                  href: `/resident/announcements?announcement=${announcementId}`,
                },
                ...state.notifications,
              ]
            : state.notifications,
          activityLog: pushActivity(
            state.activityLog,
            input.author,
            input.publish ? "Published announcement" : "Drafted announcement",
            input.title,
          ),
        }));
      },

      toggleAnnouncementPublished: (id) =>
        set((state) => ({
          announcements: state.announcements.map((a) =>
            a.id === id ? { ...a, published: !a.published, publishedAt: nowIso() } : a,
          ),
        })),

      simulateWebsiteApplication: () => {
        const state = get();
        const existing = state.applicants.find((a) => a.email === WEBSITE_APPLICANT_EMAIL);
        if (existing) {
          const application = state.applications.find((a) => a.applicantId === existing.id);
          const conversation = state.conversations.find(
            (c) => c.participantType === "applicant" && c.participantId === existing.id,
          );
          set({ activeApplicantId: existing.id });
          return {
            created: false,
            conversationId: conversation?.id ?? "",
            applicantId: existing.id,
            applicationId: application?.id ?? "",
          };
        }
        const extracted = extractInquiry(ERASMUS_INQUIRY);
        const dates =
          extracted.moveIn && extracted.moveOut
            ? { moveIn: extracted.moveIn, moveOut: extracted.moveOut }
            : stayFromMonths(DEMO_TODAY, 2, 6);
        const applicantId = uid("apl");
        const applicationId = uid("app");
        const conversationId = uid("cnv");
        const at = nowIso();
        set((s) => ({
          activeApplicantId: applicantId,
          applicants: [
            ...s.applicants,
            {
              id: applicantId,
              firstName: "Lea",
              lastName: "Hoffmann",
              email: WEBSITE_APPLICANT_EMAIL,
              phone: "+49 151 880 2144",
              nationality: "DE",
              preferredLanguage: extracted.language,
              profileType: "student" as const,
              university: "Erasmus — Università di Bologna, campus Ravenna",
              preferredRoomType: extracted.roomType ?? "single",
              preferredMoveIn: dates.moveIn,
              preferredMoveOut: dates.moveOut,
              notes: extracted.summary.en,
            },
          ],
          applications: [
            ...s.applications,
            {
              id: applicationId,
              applicantId,
              submittedAt: at,
              status: "new_inquiry" as const,
              preferredRoomType: extracted.roomType ?? ("single" as const),
              preferredMoveIn: dates.moveIn,
              preferredMoveOut: dates.moveOut,
              notes: ERASMUS_INQUIRY,
              missingDocuments: ["passport"],
              timeline: [
                {
                  id: uid("atl"),
                  at,
                  actor: "WordPress",
                  label: "Website inquiry received",
                },
              ],
            },
          ],
          conversations: [
            {
              id: conversationId,
              subject: "Richiesta alloggio dal sito",
              participantType: "applicant" as const,
              participantId: applicantId,
              channel: "wordpress" as const,
              status: "open" as const,
              updatedAt: at,
              unreadCount: 1,
              applicationId,
              internalNotes: [],
            },
            ...s.conversations,
          ],
          messages: [
            ...s.messages,
            {
              id: uid("msg"),
              conversationId,
              sender: "applicant" as const,
              senderName: "Lea Hoffmann",
              body: ERASMUS_INQUIRY,
              sentAt: at,
              channel: "wordpress" as const,
            },
          ],
          notifications: [
            {
              id: uid("ntf"),
              role: "manager" as const,
              title: "Nuova richiesta dal sito",
              body: "Lea Hoffmann — camera singola",
              createdAt: at,
              read: false,
              href: `/manage/inbox?conversation=${conversationId}`,
            },
            {
              id: uid("ntf"),
              role: "manager" as const,
              title: s.locale === "it" ? "Nuova candidatura dal sito" : "New website application",
              body: "Lea Hoffmann",
              createdAt: at,
              read: false,
              href: `/manage/applications?id=${applicationId}`,
            },
            ...s.notifications,
          ],
          activityLog: pushActivity(
            s.activityLog,
            "WordPress",
            "Simulated website application",
            "Lea Hoffmann",
          ),
        }));
        return { created: true, conversationId, applicantId, applicationId };
      },

      simulateIncomingEmail: () => {
        const result = openFirstContact(get(), "email");
        if (result.patch) set(result.patch);
        return { created: result.created, conversationId: result.conversationId };
      },

      simulateInstagramMessage: () => {
        const result = openFirstContact(get(), "instagram");
        if (result.patch) set(result.patch);
        return { created: result.created, conversationId: result.conversationId };
      },

      acceptConversation: (conversationId) =>
        set((s) => {
          const c = s.conversations.find((x) => x.id === conversationId);
          if (!c || c.screening !== "pending") return s;
          return {
            conversations: s.conversations.map((x) =>
              x.id === conversationId ? { ...x, screening: "accepted" as const } : x,
            ),
            activityLog: pushActivity(
              s.activityLog,
              s.activeStaff,
              "Accepted conversation",
              [c.lead?.firstName, c.lead?.lastName].filter(Boolean).join(" "),
            ),
          };
        }),

      ignoreConversation: (conversationId) =>
        set((s) => {
          const c = s.conversations.find((x) => x.id === conversationId);
          if (!c) return s;
          return {
            conversations: s.conversations.filter((x) => x.id !== conversationId),
            messages: s.messages.filter((m) => m.conversationId !== conversationId),
            notifications: s.notifications.filter(
              (n) => !n.href?.includes(`conversation=${conversationId}`),
            ),
            activityLog: pushActivity(
              s.activityLog,
              s.activeStaff,
              "Ignored first contact",
              [c.lead?.firstName, c.lead?.lastName].filter(Boolean).join(" ") || c.subject,
            ),
          };
        }),

      sendPortalInvite: (conversationId) => {
        const s = get();
        const c = s.conversations.find((x) => x.id === conversationId);
        if (!c || c.participantId || c.screening !== "accepted") return false;
        const at = nowIso();
        const body =
          s.locale === "it"
            ? "Per continuare, compila il modulo sul portale candidati: ti chiediamo i dati di contatto, il periodo del soggiorno e il motivo. I documenti arriveranno dopo."
            : "To continue, please fill in the form on the applicant portal: we ask for your contact details, the stay period and the reason. Documents come later.";
        set({
          conversations: s.conversations.map((x) =>
            x.id === conversationId
              ? { ...x, portalInviteSentAt: at, updatedAt: at, status: "pending" as const }
              : x,
          ),
          messages: [
            ...s.messages,
            {
              id: uid("msg"),
              conversationId,
              sender: "staff",
              senderName: s.activeStaff,
              body,
              sentAt: at,
              channel: c.channel,
              portalInvite: true,
            },
          ],
          activityLog: pushActivity(s.activityLog, s.activeStaff, "Sent applicant portal link", c.subject),
        });
        return true;
      },

      submitApplicantOnboarding: (conversationId, form) => {
        const s = get();
        const c = s.conversations.find((x) => x.id === conversationId);
        if (!c || c.participantId) return null;
        const applicantId = uid("apl");
        const applicationId = uid("app");
        const at = nowIso();
        const name = `${form.firstName} ${form.lastName}`;
        set({
          activeApplicantId: applicantId,
          applicants: [
            ...s.applicants,
            {
              id: applicantId,
              firstName: form.firstName,
              lastName: form.lastName,
              email: form.email,
              phone: form.phone,
              nationality: form.nationality,
              preferredLanguage: s.locale,
              profileType: form.profileType,
              preferredRoomType: "single",
              preferredMoveIn: form.moveIn,
              preferredMoveOut: form.moveOut,
              stayReason: form.stayReason,
              stayReasonNote: form.stayReasonNote,
            },
          ],
          applications: [
            ...s.applications,
            {
              id: applicationId,
              applicantId,
              submittedAt: at,
              status: "new_inquiry",
              preferredRoomType: "single",
              preferredMoveIn: form.moveIn,
              preferredMoveOut: form.moveOut,
              missingDocuments: ["passport"],
              timeline: [
                { id: uid("atl"), at, actor: name, label: "Applicant portal form submitted" },
              ],
            },
          ],
          conversations: s.conversations.map((x) =>
            x.id === conversationId
              ? {
                  ...x,
                  participantId: applicantId,
                  applicationId,
                  lead: undefined,
                  screening: undefined,
                  updatedAt: at,
                  unreadCount: x.unreadCount + 1,
                }
              : x,
          ),
          messages: [
            ...s.messages,
            {
              id: uid("msg"),
              conversationId,
              sender: "system",
              senderName: "Residence OS",
              body:
                s.locale === "it"
                  ? `${name} ha compilato il modulo sul portale candidati.`
                  : `${name} filled in the applicant portal form.`,
              sentAt: at,
              channel: c.channel,
            },
          ],
          notifications: [
            {
              id: uid("ntf"),
              role: "manager",
              title: s.locale === "it" ? "Nuova candidatura dal portale" : "New application from the portal",
              body: name,
              createdAt: at,
              read: false,
              href: `/manage/applications?id=${applicationId}`,
            },
            ...s.notifications,
          ],
          activityLog: pushActivity(s.activityLog, name, "Submitted applicant portal form"),
        });
        return { applicantId, applicationId };
      },

      simulateResidentInquiry: () => {
        const state = get();
        const resident = state.residents.find((r) => r.id === state.activeResidentId);
        if (!resident) {
          return { created: false, conversationId: "", residentId: "" };
        }
        const body = residentInquiryBody(resident.preferredLanguage);
        const existing = state.conversations.find(
          (c) => c.participantType === "resident" && c.participantId === resident.id,
        );
        const conversationId = existing?.id ?? uid("cnv");
        const already = state.messages.some(
          (m) => m.conversationId === conversationId && m.body === body,
        );
        if (existing && already) {
          return { created: false, conversationId, residentId: resident.id };
        }
        const at = nowIso();
        set((s) => ({
          conversations: existing
            ? s.conversations.map((c) =>
                c.id === conversationId
                  ? {
                      ...c,
                      updatedAt: at,
                      status: "open" as const,
                      unreadCount: c.unreadCount + 1,
                    }
                  : c,
              )
            : [
                {
                  id: conversationId,
                  subject:
                    resident.preferredLanguage === "it"
                      ? "Messaggio dal portale residenti"
                      : "Resident portal message",
                  participantType: "resident" as const,
                  participantId: resident.id,
                  channel: "portal" as const,
                  status: "open" as const,
                  updatedAt: at,
                  unreadCount: 1,
                  internalNotes: [],
                },
                ...s.conversations,
              ],
          messages: [
            ...s.messages,
            {
              id: uid("msg"),
              conversationId,
              sender: "resident" as const,
              senderName: `${resident.firstName} ${resident.lastName}`,
              body,
              sentAt: at,
              channel: "portal" as const,
            },
          ],
          notifications: [
            {
              id: uid("ntf"),
              role: "manager" as const,
              title: s.locale === "it" ? "Messaggio residente" : "Resident message",
              body: `${resident.firstName} ${resident.lastName}`,
              createdAt: at,
              read: false,
              href: `/manage/inbox?conversation=${conversationId}`,
            },
            ...s.notifications,
          ],
          activityLog: pushActivity(
            s.activityLog,
            `${resident.firstName} ${resident.lastName}`,
            "Simulated resident inquiry",
          ),
        }));
        return { created: true, conversationId, residentId: resident.id };
      },

      createReservation: (input) => {
        const state = get();
        if (
          bedHasConflict(
            state.reservations,
            input.bedId,
            input.startDate,
            input.endDate,
          )
        ) {
          return false;
        }
        set((s) => ({
          reservations: [
            ...s.reservations,
            {
              id: uid("rsv"),
              bedId: input.bedId,
              applicantId: input.applicantId,
              residentId: input.residentId,
              status: input.status ?? "confirmed",
              startDate: input.startDate,
              endDate: input.endDate,
              createdAt: nowIso(),
            },
          ],
          beds: s.beds.map((b) =>
            b.id === input.bedId && b.status === "available"
              ? { ...b, status: "reserved" as const }
              : b,
          ),
          activityLog: pushActivity(s.activityLog, "Staff", "Created reservation", input.bedId),
        }));
        return true;
      },

      cancelReservation: (reservationId) => {
        const state = get();
        const reservation = state.reservations.find((r) => r.id === reservationId);
        if (!reservation || reservation.status === "cancelled") return false;
        set((s) => {
          const stillBooked = s.reservations.some(
            (r) =>
              r.id !== reservationId &&
              r.bedId === reservation.bedId &&
              (r.status === "confirmed" || r.status === "pending"),
          );
          const hasResident = s.residents.some(
            (r) => r.bedId === reservation.bedId && r.status !== "alumni",
          );
          return {
            reservations: s.reservations.map((r) =>
              r.id === reservationId ? { ...r, status: "cancelled" as const } : r,
            ),
            beds: s.beds.map((b) => {
              if (b.id !== reservation.bedId) return b;
              if (hasResident) return { ...b, status: "occupied" as const };
              if (stillBooked) return { ...b, status: "reserved" as const };
              if (b.status === "maintenance") return b;
              return { ...b, status: "available" as const, residentId: undefined };
            }),
            activityLog: pushActivity(
              s.activityLog,
              "Staff",
              "Cancelled reservation",
              reservation.bedId,
            ),
          };
        });
        return true;
      },

      setBedMaintenance: (bedId, blocked) => {
        const state = get();
        const bed = state.beds.find((b) => b.id === bedId);
        if (!bed) return false;
        if (blocked && bed.status === "occupied") return false;
        set((s) => ({
          beds: s.beds.map((b) => {
            if (b.id !== bedId) return b;
            if (blocked) return { ...b, status: "maintenance" as const };
            const hasResident = s.residents.some(
              (r) => r.bedId === bedId && r.status !== "alumni",
            );
            const hasReservation = s.reservations.some(
              (r) =>
                r.bedId === bedId &&
                (r.status === "confirmed" || r.status === "pending"),
            );
            if (hasResident) return { ...b, status: "occupied" as const };
            if (hasReservation) return { ...b, status: "reserved" as const };
            return { ...b, status: "available" as const };
          }),
          activityLog: pushActivity(
            s.activityLog,
            "Staff",
            blocked ? "Blocked bed for maintenance" : "Cleared bed maintenance",
            bedId,
          ),
        }));
        return true;
      },
    }),
    {
      name: DEMO_STORAGE_KEY,
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<ResidenceStore>;
        const base = current as ResidenceStore;
        const merged = {
          ...base,
          ...saved,
          property: {
            ...base.property,
            ...(saved.property ?? {}),
            name: base.property.name,
            shortName: base.property.shortName,
            operator: base.property.operator,
            address: base.property.address,
            city: base.property.city,
            country: base.property.country,
            email: base.property.email,
            phone: base.property.phone,
            website: base.property.website,
            secretariat: base.property.secretariat,
          },
        };
        const repaired = repairPostOfferBeds(merged, base);
        return { ...repaired, ...localizeCollections(repaired.locale, repaired) };
      },
      partialize: (state) => ({
        property: state.property,
        apartments: state.apartments,
        rooms: state.rooms,
        beds: state.beds,
        applicants: state.applicants,
        residents: state.residents,
        applications: state.applications,
        reservations: state.reservations,
        contracts: state.contracts,
        documents: state.documents,
        payments: state.payments,
        conversations: state.conversations,
        messages: state.messages,
        maintenanceRequests: state.maintenanceRequests,
        stayChangeRequests: state.stayChangeRequests,
        bedChangeRequests: state.bedChangeRequests,
        activeStaff: state.activeStaff,
        tasks: state.tasks,
        announcements: state.announcements,
        notifications: state.notifications,
        activityLog: state.activityLog,
        integrations: state.integrations,
        role: state.role,
        locale: state.locale,
        activeApplicantId: state.activeApplicantId,
        activeResidentId: state.activeResidentId,
        sidebarCollapsed: state.sidebarCollapsed,
      }),
    },
  ),
);

// Create and advance admin tasks from what just happened (see src/lib/task-automation.ts).
// Skipped while the persisted state is still loading, so a reload never replays old events.
useResidenceStore.subscribe((state, prev) => {
  if (taskAutomationSuspended || !useResidenceStore.persist.hasHydrated()) return;
  const tasks = applyTaskAutomation(prev, state, {
    today: DEMO_TODAY,
    now: demoNowIso(),
    newId: () => uid("tsk"),
  });
  if (tasks) useResidenceStore.setState({ tasks });
});

// Back-compat selector used by older pages
export function selectOccupancyMetrics(state: ResidenceState) {
  const occupied = state.beds.filter((b) => b.status === "occupied").length;
  return {
    totalBeds: state.beds.length,
    occupied,
    reserved: state.beds.filter((b) => b.status === "reserved").length,
    available: state.beds.filter((b) => b.status === "available").length,
    maintenance: state.beds.filter((b) => b.status === "maintenance").length,
    occupancyRate: Math.round((occupied / state.beds.length) * 100),
    openApplications: state.applications.filter((a) =>
      !["checked_in", "rejected", "withdrawn"].includes(a.status),
    ).length,
    openMaintenance: state.maintenanceRequests.filter((m) =>
      ["submitted", "under_review", "assigned", "in_progress"].includes(m.status),
    ).length,
    overduePayments: state.payments.filter((p) => p.status === "overdue").length,
    openTasks: state.tasks.filter((t) => t.status !== "done").length,
  };
}
