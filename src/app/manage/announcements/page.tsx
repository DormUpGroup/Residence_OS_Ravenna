"use client";

import { useState } from "react";
import { format, parseISO } from "date-fns";
import { enUS, it } from "date-fns/locale";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/manage/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Announcement, Locale } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";

const selectClass =
  "flex h-9 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]";

function t(locale: Locale, itText: string, enText: string) {
  return locale === "it" ? itText : enText;
}

function audienceLabel(locale: Locale, audience: Announcement["audience"]) {
  const map = {
    all: { it: "Tutti", en: "Everyone" },
    residents: { it: "Residenti", en: "Residents" },
    applicants: { it: "Candidati", en: "Applicants" },
  };
  return map[audience][locale];
}

export default function ManageAnnouncementsPage() {
  const locale = useResidenceStore((s) => s.locale);
  const announcements = useResidenceStore((s) => s.announcements);
  const createAnnouncement = useResidenceStore((s) => s.createAnnouncement);
  const toggleAnnouncementPublished = useResidenceStore((s) => s.toggleAnnouncementPublished);

  const dateLocale = locale === "it" ? it : enUS;

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<Announcement["audience"]>("residents");
  const [author, setAuthor] = useState("Marianna");

  const sorted = [...announcements].sort(
    (a, b) => parseISO(b.publishedAt).getTime() - parseISO(a.publishedAt).getTime(),
  );

  const handleCreate = (publish: boolean) => {
    if (!title.trim() || !body.trim()) {
      toast.error(t(locale, "Titolo e testo obbligatori.", "Title and body are required."));
      return;
    }
    createAnnouncement({
      title: title.trim(),
      body: body.trim(),
      audience,
      author,
      publish,
    });
    setTitle("");
    setBody("");
    toast.success(
      publish
        ? t(locale, "Avviso pubblicato nel portale residenti.", "Announcement published to resident portal.")
        : t(locale, "Bozza salvata.", "Draft saved."),
    );
  };

  const handleToggle = (id: string, currentlyPublished: boolean) => {
    toggleAnnouncementPublished(id);
    toast.message(
      currentlyPublished
        ? t(locale, "Avviso non più visibile ai residenti.", "Announcement hidden from residents.")
        : t(locale, "Avviso visibile ai residenti.", "Announcement visible to residents."),
    );
  };

  return (
    <>
      <PageHeader
        title={t(locale, "Avvisi", "Announcements")}
        description={t(
          locale,
          "Componi e pubblica comunicazioni — stato condiviso con il portale residenti.",
          "Compose and publish notices — state shared with the resident portal.",
        )}
        crumbs={[
          { label: "Residence OS", href: "/" },
          { label: t(locale, "Gestione", "Manage"), href: "/manage" },
          { label: t(locale, "Avvisi", "Announcements") },
        ]}
      />

      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_360px] md:p-6">
        <Card>
          <CardHeader>
            <CardTitle>{t(locale, "Elenco avvisi", "Announcement list")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {sorted.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">
                {t(locale, "Nessun avviso ancora.", "No announcements yet.")}
              </p>
            ) : (
              sorted.map((ann) => (
                <article
                  key={ann.id}
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-medium">{ann.title}</h3>
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        {format(parseISO(ann.publishedAt), "d MMM yyyy HH:mm", {
                          locale: dateLocale,
                        })}{" "}
                        · {ann.author} · {audienceLabel(locale, ann.audience)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={ann.published ? "default" : "outline"}>
                        {ann.published
                          ? t(locale, "Pubblicato", "Published")
                          : t(locale, "Bozza", "Draft")}
                      </Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8"
                        onClick={() => handleToggle(ann.id, ann.published)}
                      >
                        {ann.published
                          ? t(locale, "Nascondi", "Unpublish")
                          : t(locale, "Pubblica", "Publish")}
                      </Button>
                    </div>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--foreground)]">
                    {ann.body}
                  </p>
                </article>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="h-fit lg:sticky lg:top-20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              {t(locale, "Nuovo avviso", "New announcement")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <label className="mb-1 block text-xs text-[var(--muted)]">
                {t(locale, "Titolo", "Title")}
              </label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--muted)]">
                {t(locale, "Testo", "Body")}
              </label>
              <Textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={6}
                className="min-h-[120px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--muted)]">
                {t(locale, "Destinatari", "Audience")}
              </label>
              <select
                className={selectClass}
                value={audience}
                onChange={(e) => setAudience(e.target.value as Announcement["audience"])}
              >
                <option value="all">{audienceLabel(locale, "all")}</option>
                <option value="residents">{audienceLabel(locale, "residents")}</option>
                <option value="applicants">{audienceLabel(locale, "applicants")}</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--muted)]">
                {t(locale, "Autore", "Author")}
              </label>
              <select
                className={selectClass}
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
              >
                <option value="Marianna">Marianna</option>
                <option value="Alberto">Alberto</option>
              </select>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button className={cn("flex-1")} onClick={() => handleCreate(true)}>
                {t(locale, "Pubblica", "Publish")}
              </Button>
              <Button variant="outline" className="flex-1" onClick={() => handleCreate(false)}>
                {t(locale, "Salva bozza", "Save draft")}
              </Button>
            </div>
            <p className="text-[11px] text-[var(--muted)]">
              {t(
                locale,
                "Gli avvisi con «Pubblicato» e audience residenti/tutti sono visibili nel portale (store condiviso).",
                "Items marked Published with residents/all audience appear in the portal (shared store).",
              )}
            </p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}