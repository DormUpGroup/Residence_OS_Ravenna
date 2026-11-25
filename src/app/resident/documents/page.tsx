"use client";

import { useState } from "react";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { FileText } from "lucide-react";
import { DocumentPreview } from "@/components/resident/document-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getActiveResidentContext } from "@/lib/resident-context";
import type { DocumentRecord } from "@/lib/types";
import { useResidenceStore } from "@/store/use-residence-store";

export default function DocumentsPage() {
  const locale = useResidenceStore((s) => s.locale);
  const ctx = useResidenceStore(getActiveResidentContext);
  const t = getDictionary(locale);
  const dateLocale = locale === "it" ? it : enUS;
  const [preview, setPreview] = useState<DocumentRecord | null>(null);

  if (!ctx) return null;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{t.nav.documents}</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {locale === "it"
            ? "Documenti dimostrativi — nessuna elaborazione di documenti personali reali."
            : "Demo documents only — no real personal document processing."}
        </p>
      </div>

      {ctx.documents.length === 0 ? (
        <Card>
          <CardContent className="py-6 text-sm text-[var(--muted)]">
            {t.resident.emptyDocs}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {ctx.documents.map((doc) => (
            <Card key={doc.id}>
              <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
                <div className="flex gap-3">
                  <span className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-md bg-[var(--surface-muted)] text-[var(--accent)]">
                    <FileText className="h-4 w-4" />
                  </span>
                  <div>
                    <CardTitle>{doc.title}</CardTitle>
                    <CardDescription>
                      {doc.category} ·{" "}
                      {format(parseISO(doc.uploadedAt), "d MMM yyyy", { locale: dateLocale })}
                    </CardDescription>
                  </div>
                </div>
                <Badge variant="outline">{doc.reviewStatus}</Badge>
              </CardHeader>
              <CardContent>
                <Button size="sm" variant="outline" onClick={() => setPreview(doc)}>
                  {t.resident.openDocument}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {preview ? (
        <DocumentPreview
          doc={preview}
          title={t.resident.demoPreview}
          closeLabel={t.resident.closePreview}
          demoLabel={t.common.demoOnly}
          onClose={() => setPreview(null)}
        />
      ) : null}
    </div>
  );
}
