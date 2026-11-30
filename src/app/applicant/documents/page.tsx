"use client";

import { format, parseISO } from "date-fns";
import { enUS, it as itLocale } from "date-fns/locale";
import { Eye, FileText, Upload } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useActiveApplicant } from "@/hooks/use-active-applicant";
import { buildContractPdf, documentFile } from "@/lib/contract-file";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { DocumentRecord, DocumentRequirementKey } from "@/lib/types";
import { useResidenceStore } from "@/store/use-residence-store";

function statusVariant(
  status: "required" | "submitted" | "under_review" | "approved" | "rejected",
) {
  if (status === "approved") return "default" as const;
  if (status === "rejected") return "danger" as const;
  if (status === "under_review" || status === "submitted") return "warning" as const;
  return "secondary" as const;
}

export default function ApplicantDocumentsPage() {
  const { locale, applicant, checklist, application } = useActiveApplicant();
  const canUpload = application?.status === "offer_accepted" || application?.status === "documents_pending";
  const uploadApplicantDocument = useResidenceStore((s) => s.uploadApplicantDocument);
  const t = getDictionary(locale);

  // The applicant's own uploaded file, shown as a PDF in a new tab (generated from the record).
  function viewDocument(doc: DocumentRecord) {
    const owner = applicant ? `${applicant.firstName} ${applicant.lastName}` : "";
    const bytes = buildContractPdf(documentFile(doc, owner, locale));
    const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
    window.open(url, "_blank", "noopener");
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  function upload(key: DocumentRequirementKey, label: string) {
    if (!applicant) return;
    const fileName = `${key}-${applicant.lastName.toLowerCase()}.pdf`;
    const ok = uploadApplicantDocument({
      applicantId: applicant.id,
      requirementKey: key,
      fileName,
    });
    toast.success(
      ok
        ? locale === "it"
          ? `Caricato: ${fileName}`
          : `Uploaded: ${fileName}`
        : locale === "it"
          ? "Upload non riuscito"
          : "Upload failed",
    );
    void label;
  }

  return (
    <div className="space-y-4">
      <section className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">
          {t.applicant.documentsTitle}
        </h1>
        <p className="text-sm text-[var(--muted)]">{t.applicant.documentsHint}</p>
        {!canUpload ? (
          <p className="text-sm text-[var(--muted)]">
            {locale === "it"
              ? "I documenti vengono richiesti dopo l'accettazione dell'offerta."
              : "Documents are requested after you accept the offer."}
          </p>
        ) : null}
      </section>

      <div className="grid gap-3 md:grid-cols-2">
        {checklist.map(({ requirement, document, status }) => {
          const title =
            locale === "it" ? requirement.title.it : requirement.title.en;
          return (
            <Card key={requirement.key} className="flex flex-col">
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-[var(--accent)]" />
                      {title}
                    </CardTitle>
                    {document?.fileName ? (
                      <CardDescription>
                        {document.fileName}
                        {document.uploadedAt
                          ? ` · ${locale === "it" ? "caricato il" : "uploaded"} ${format(
                              parseISO(document.uploadedAt),
                              "d MMM yyyy, HH:mm",
                              { locale: locale === "it" ? itLocale : enUS },
                            )}`
                          : ""}
                      </CardDescription>
                    ) : (
                      <CardDescription>
                        {locale === "it"
                          ? "Nessun file caricato"
                          : "No file uploaded yet"}
                      </CardDescription>
                    )}
                  </div>
                  <Badge variant={statusVariant(status)}>
                    {t.applicant.docStatus[status]}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="mt-auto space-y-3 pt-0">
                {document?.previewBody ? (
                  <p className="rounded-md bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--muted)]">
                    {document.previewBody}
                  </p>
                ) : null}
                {document?.notes && status === "rejected" ? (
                  <p className="text-xs text-[var(--danger)]">{document.notes}</p>
                ) : null}
                {document?.fileName ? (
                  <Button
                    className="min-h-11 w-full"
                    variant="outline"
                    onClick={() => viewDocument(document)}
                  >
                    <Eye className="h-4 w-4" />
                    {locale === "it" ? "Visualizza file" : "View file"}
                  </Button>
                ) : null}
                {status !== "approved" && canUpload ? (
                  <Button
                    className="min-h-11 w-full border-2 border-[var(--accent)] bg-transparent text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                    variant="outline"
                    onClick={() => upload(requirement.key, title)}
                  >
                    <Upload className="h-4 w-4" />
                    {status === "required"
                      ? t.applicant.uploadDemo
                      : t.applicant.replaceDemo}
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
