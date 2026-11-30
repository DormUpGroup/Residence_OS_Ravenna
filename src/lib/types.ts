export type Locale = "it" | "en";
export type DemoRole = "manager" | "applicant" | "resident";

export type RoomType = "single" | "twin";
export type BedStatus = "available" | "reserved" | "occupied" | "maintenance";
export type ApartmentStatus = "active" | "maintenance";

export type ApplicationStatus =
  | "new_inquiry"
  | "availability_review"
  | "offer_sent"
  | "offer_accepted"
  | "documents_pending"
  | "deposit_pending"
  | "contract_ready"
  | "confirmed"
  | "checked_in"
  | "rejected"
  | "withdrawn";

export type ReservationStatus = "pending" | "confirmed" | "cancelled" | "expired";
export type ContractStatus = "draft" | "active" | "ending_soon" | "ended" | "renewal_requested";
export type PaymentStatus = "pending" | "paid" | "overdue" | "cancelled" | "proof_submitted";
export type PaymentType = "rent" | "deposit" | "laundry" | "other";
export type MaintenanceStatus =
  | "submitted"
  | "under_review"
  | "assigned"
  | "in_progress"
  | "resolved"
  | "closed";
export type MaintenancePriority = "low" | "medium" | "high" | "urgent";
export type MaintenanceCategory =
  | "heating_ac"
  | "plumbing"
  | "electricity"
  | "internet"
  | "furniture"
  | "laundry"
  | "access_keys"
  | "common_areas"
  | "administrative"
  | "other";
export type StayChangeType = "extension" | "departure";
export type StayChangeStatus = "pending" | "approved" | "rejected";
export type DocumentCategory =
  | "contract"
  | "id"
  | "invoice"
  | "rules"
  | "handover"
  | "receipt"
  | "other";
export type TaskStatus = "todo" | "doing" | "done";
export type StaffName = "Marianna" | "Alberto";
export type TaskPriority = "low" | "medium" | "high" | "urgent";
/** The administration event a task was created for; drives its urgency and its automatic status. */
export type TaskTrigger =
  | "new_application"
  | "offer_accepted"
  | "documents_uploaded"
  | "payment_proof"
  | "applicant_message"
  | "resident_message"
  | "maintenance"
  | "stay_extension"
  | "stay_departure"
  | "overdue_payment"
  | "check_in_prep"
  | "check_out_prep"
  | "contract_ready"
  | "manual";
export type TaskCategory =
  | "check_in"
  | "check_out"
  | "maintenance"
  | "cleaning"
  | "document_review"
  | "payment_follow_up"
  | "contract_renewal"
  | "other";

export type MessageChannel = "wordpress" | "email" | "instagram" | "portal" | "internal";
export type DocumentReviewStatus =
  | "required"
  | "submitted"
  | "under_review"
  | "pending"
  | "approved"
  | "rejected";
export type ProfileType = "student" | "professional";
export type DocumentRequirementKey =
  | "passport"
  | "codice_fiscale"
  | "enrollment"
  | "guarantor"
  | "proof_of_funds"
  | "visa";

export interface PropertyConfig {
  id: string;
  name: string;
  shortName: string;
  operator: string;
  address: string;
  city: string;
  country: string;
  email: string;
  phone: string;
  website: string;
  apartments: number;
  rooms: number;
  beds: number;
  singleRooms: number;
  twinRooms: number;
  secretariat: {
    days: string;
    hours: string;
  };
  communicationChannels: string[];
  paymentMethods: string[];
}

export interface Apartment {
  id: string;
  code: string;
  floor: number;
  label: string;
  status: ApartmentStatus;
  notes?: string;
}

export interface Room {
  id: string;
  apartmentId: string;
  code: string;
  type: RoomType;
  monthlyRent: number;
}

export interface Bed {
  id: string;
  roomId: string;
  code: string;
  status: BedStatus;
  residentId?: string;
}

export interface Applicant {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  nationality: string;
  preferredLanguage: Locale;
  profileType: ProfileType;
  university?: string;
  preferredRoomType: RoomType;
  preferredMoveIn: string;
  preferredMoveOut: string;
  notes?: string;
  /** Why the person comes to Ravenna (portal form). */
  stayReason?: StayReason;
  stayReasonNote?: string;
}

export type StayReason = "study" | "erasmus" | "work" | "other";

export interface ResidentNotificationPrefs {
  announcements: boolean;
  payments: boolean;
  maintenance: boolean;
  messages: boolean;
}

export interface Resident {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  nationality: string;
  preferredLanguage: Locale;
  profileType: ProfileType;
  university?: string;
  bedId: string;
  moveIn: string;
  moveOut: string;
  status: "active" | "leaving" | "alumni";
  notes?: string;
  /** Links residency back to the same person from the applicant pipeline */
  applicantId?: string;
  notificationPrefs?: ResidentNotificationPrefs;
}

export interface Application {
  id: string;
  applicantId: string;
  submittedAt: string;
  status: ApplicationStatus;
  preferredRoomType: RoomType;
  preferredMoveIn: string;
  preferredMoveOut: string;
  assignedBedId?: string;
  score?: number;
  notes?: string;
  /** Canonical document type keys still outstanding; see `src/lib/document-types.ts`. */
  missingDocuments: DocumentRequirementKey[];
  timeline: ActivityEvent[];
  contractAcknowledgedAt?: string;
}

export interface Reservation {
  id: string;
  applicantId?: string;
  residentId?: string;
  bedId: string;
  status: ReservationStatus;
  startDate: string;
  endDate: string;
  createdAt: string;
  notes?: string;
}

export interface Contract {
  id: string;
  residentId?: string;
  applicantId?: string;
  bedId: string;
  startDate: string;
  endDate: string;
  monthlyRent: number;
  deposit: number;
  status: ContractStatus;
  signedAt?: string;
  acknowledgedAt?: string;
  renewalRequested?: boolean;
}

export interface DocumentRecord {
  id: string;
  title: string;
  category: DocumentCategory;
  ownerType: "resident" | "applicant" | "property";
  ownerId: string;
  uploadedAt: string;
  fileName: string;
  reviewStatus: DocumentReviewStatus;
  notes?: string;
  previewBody?: string;
  requirementKey?: DocumentRequirementKey;
}

export interface Payment {
  id: string;
  residentId?: string;
  applicantId?: string;
  contractId?: string;
  type: PaymentType;
  amount: number;
  dueDate: string;
  paidAt?: string;
  status: PaymentStatus;
  method?: string;
  reference?: string;
  verifiedBy?: string;
  proofSubmittedAt?: string;
  proofNote?: string;
  proofFileName?: string;
  /** Set when staff declined the attached receipt; cleared on the next submission. */
  proofRejectedAt?: string;
  proofRejectionReason?: string;
  lastReminderAt?: string;
  /** Day (yyyy-MM-dd) of the last automatic due-date reminder, so it is sent once a day. */
  lastAutoReminderOn?: string;
}

export interface Conversation {
  id: string;
  subject: string;
  participantType: "applicant" | "resident" | "internal";
  participantId?: string;
  channel: MessageChannel;
  status: "open" | "pending" | "closed";
  updatedAt: string;
  unreadCount: number;
  applicationId?: string;
  internalNotes: string[];
  /** First contact (non-website channels): waits for the spam filter, then for the portal form. */
  screening?: "pending" | "accepted";
  /** Who wrote, until the portal form creates an applicant. */
  lead?: { firstName: string; lastName?: string; contact: string };
  portalInviteSentAt?: string;
}

export interface Message {
  id: string;
  conversationId: string;
  sender: "staff" | "applicant" | "resident" | "system";
  senderName: string;
  body: string;
  sentAt: string;
  channel?: MessageChannel;
  isInternalNote?: boolean;
  aiDraft?: boolean;
  /** Staff message carrying the link to the applicant portal form. */
  portalInvite?: boolean;
}

export interface MaintenanceComment {
  id: string;
  author: string;
  authorRole: "resident" | "staff";
  body: string;
  createdAt: string;
}

export interface MaintenanceRequest {
  id: string;
  title: string;
  description: string;
  apartmentId: string;
  roomId?: string;
  residentId?: string;
  status: MaintenanceStatus;
  priority: MaintenancePriority;
  category?: MaintenanceCategory | string;
  createdAt: string;
  updatedAt: string;
  assignedTo?: string;
  aiClassification?: string;
  preferredAvailability?: string;
  photoName?: string;
  comments: MaintenanceComment[];
  resolutionConfirmedByResident?: boolean;
}

export interface StayChangeRequest {
  id: string;
  residentId: string;
  contractId?: string;
  type: StayChangeType;
  proposedDate: string;
  note?: string;
  status: StayChangeStatus;
  createdAt: string;
  updatedAt: string;
  reviewedBy?: string;
}

/** Staff-proposed bed change after an offer went out; the applicant must agree before it applies. */
export interface BedChangeRequest {
  id: string;
  applicationId: string;
  fromBedId: string;
  toBedId: string;
  status: "pending" | "accepted" | "declined";
  createdAt: string;
  respondedAt?: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface TaskComment {
  id: string;
  author: string;
  body: string;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: TaskCategory;
  dueDate?: string;
  assignee: string;
  relatedType?: "application" | "maintenance" | "resident" | "payment" | "contract" | "conversation";
  relatedId?: string;
  /** Event the task was created for. Older records without it are inferred from category. */
  trigger?: TaskTrigger;
  /** True once staff picked a priority by hand; automatic urgency is then ignored. */
  priorityLocked?: boolean;
  createdAt: string;
  checklist: ChecklistItem[];
  comments: TaskComment[];
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  audience: "all" | "residents" | "applicants";
  publishedAt: string;
  author: string;
  published: boolean;
}

export interface NotificationItem {
  id: string;
  role: DemoRole | "all";
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  href?: string;
  /** Applicant or resident the notice is for; absent means every user of the role. */
  recipientId?: string;
}

export interface ActivityEvent {
  id: string;
  at: string;
  actor: string;
  label: string;
  detail?: string;
  /** Set on a manual application stage change so it can be reverted. */
  manual?: boolean;
  fromStatus?: ApplicationStatus;
  toStatus?: ApplicationStatus;
}

export interface IntegrationItem {
  id: string;
  name: string;
  description: string;
  category: string;
  status: "demo" | "not_configured" | "vendor_unknown";
}

export interface ResidenceState {
  property: PropertyConfig;
  apartments: Apartment[];
  rooms: Room[];
  beds: Bed[];
  applicants: Applicant[];
  residents: Resident[];
  applications: Application[];
  reservations: Reservation[];
  contracts: Contract[];
  documents: DocumentRecord[];
  payments: Payment[];
  conversations: Conversation[];
  messages: Message[];
  maintenanceRequests: MaintenanceRequest[];
  stayChangeRequests: StayChangeRequest[];
  bedChangeRequests: BedChangeRequest[];
  /** Staff member acting in the management workspace; named on manual changes. */
  activeStaff: StaffName;
  tasks: Task[];
  announcements: Announcement[];
  notifications: NotificationItem[];
  activityLog: ActivityEvent[];
  integrations: IntegrationItem[];
  role: DemoRole;
  locale: Locale;
  activeApplicantId: string;
  activeResidentId: string;
  sidebarCollapsed: boolean;
}

export const MAINTENANCE_LIFECYCLE: MaintenanceStatus[] = [
  "submitted",
  "under_review",
  "assigned",
  "in_progress",
  "resolved",
];

export const MAINTENANCE_CATEGORIES: MaintenanceCategory[] = [
  "heating_ac",
  "plumbing",
  "electricity",
  "internet",
  "furniture",
  "laundry",
  "access_keys",
  "common_areas",
  "administrative",
  "other",
];

export const APPLICATION_PIPELINE: ApplicationStatus[] = [
  "new_inquiry",
  "availability_review",
  "offer_sent",
  "offer_accepted",
  "documents_pending",
  "deposit_pending",
  "contract_ready",
  "confirmed",
  "checked_in",
];

export const CHECK_IN_CHECKLIST: Array<Omit<ChecklistItem, "done">> = [
  { id: "ci-1", label: "Contract reviewed" },
  { id: "ci-2", label: "Deposit verified" },
  { id: "ci-3", label: "Room prepared" },
  { id: "ci-4", label: "Handover report prepared" },
  { id: "ci-5", label: "Access badge issued" },
  { id: "ci-6", label: "Physical key handed over" },
  { id: "ci-7", label: "Resident arrival confirmed" },
];
