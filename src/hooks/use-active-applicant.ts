"use client";

import {
  getActiveApplication,
  getApplicantContract,
  getApplicantConversation,
  getApplicantDeposit,
  getApplicantDocumentChecklist,
  getOfferContext,
  nextApplicantAction,
} from "@/lib/applicant";
import { useResidenceStore } from "@/store/use-residence-store";

export function useActiveApplicant() {
  const locale = useResidenceStore((s) => s.locale);
  const activeApplicantId = useResidenceStore((s) => s.activeApplicantId);
  const applicants = useResidenceStore((s) => s.applicants);
  const applications = useResidenceStore((s) => s.applications);
  const property = useResidenceStore((s) => s.property);
  const state = useResidenceStore();

  const applicant = applicants.find((a) => a.id === activeApplicantId);
  const application = getActiveApplication(
    { ...state, applications, applicants },
    activeApplicantId,
  );
  const offer = getOfferContext(state, application);
  const checklist = getApplicantDocumentChecklist(state, activeApplicantId);
  const deposit = getApplicantDeposit(state, activeApplicantId);
  const contract = getApplicantContract(state, activeApplicantId);
  const conversation = getApplicantConversation(state, activeApplicantId);
  const messages = conversation
    ? state.messages
        .filter((m) => m.conversationId === conversation.id && !m.isInternalNote)
        .sort((a, b) => a.sentAt.localeCompare(b.sentAt))
    : [];
  const next = application ? nextApplicantAction(application.status) : null;
  const linkedResident = state.residents.find(
    (r) => r.applicantId === activeApplicantId,
  );

  return {
    locale,
    property,
    applicant,
    application,
    offer,
    checklist,
    deposit,
    contract,
    conversation,
    messages,
    next,
    linkedResident,
    state,
  };
}
