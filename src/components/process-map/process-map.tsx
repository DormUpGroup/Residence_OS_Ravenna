"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  BedDouble,
  Building2,
  CalendarPlus,
  CalendarSearch,
  Camera,
  ChevronRight,
  ClipboardCheck,
  DoorClosed,
  DoorOpen,
  Euro,
  ExternalLink,
  FileInput,
  FileSignature,
  FileText,
  Gauge,
  Globe,
  GraduationCap,
  Grid3x3,
  Handshake,
  House,
  Inbox,
  KeyRound,
  Landmark,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Mail,
  Megaphone,
  MessagesSquare,
  PackageCheck,
  ReceiptText,
  ScanSearch,
  Send,
  SprayCan,
  WashingMachine,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  actorLabels,
  actorShort,
  flatten,
  processTree,
  t,
  type Actor,
  type ProcessNode,
} from "@/lib/process-map";
import { cn } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";
import type { DemoRole, Locale } from "@/lib/types";

const icons: Record<string, LucideIcon> = {
  BadgeCheck, BedDouble, Building2, CalendarPlus, CalendarSearch, Camera,
  ClipboardCheck, DoorClosed, DoorOpen, Euro, FileInput, FileSignature,
  FileText, Gauge, Globe, GraduationCap, Grid3x3, Handshake, Home: House,
  Inbox, KeyRound, Landmark, LayoutDashboard, ListChecks, LogOut, Mail,
  Megaphone, MessagesSquare, PackageCheck, ReceiptText, ScanSearch, Send,
  SprayCan, WashingMachine, Wrench,
};

const NODE_W = 236;
const NODE_H = 52;
const COL_GAP = 64;
const ROW_GAP = 10;
const PAD = 16;

const ui = {
  it: {
    back: "Demo",
    title: "Mappa dei processi",
    subtitle:
      "Come funziona oggi la parte di business di Via Marconi che Residence OS copre. Clicca un nodo per aprirlo.",
    expandAll: "Espandi tutto",
    collapse: "Comprimi",
    actor: "Chi è coinvolto",
    allActors: "Tutti",
    confirmed: "Dai documenti",
    assumed: "Da verificare",
    legend: "Legenda",
    confirmedHelp: "Emerge dai documenti di progetto.",
    assumedHelp: "Tipico del settore: da confermare con Ravimm.",
    today: "Come funziona oggi",
    system: "In Residence OS",
    actors: "Attori",
    tools: "Strumenti",
    related: "Collegato a",
    open: "Apri nel prototipo",
    children: "Passi",
    stats: "nodi",
  },
  en: {
    back: "Demo",
    title: "Process map",
    subtitle:
      "How the part of Via Marconi's business that Residence OS covers works today. Click a node to open it.",
    expandAll: "Expand all",
    collapse: "Collapse",
    actor: "Who is involved",
    allActors: "All",
    confirmed: "From the docs",
    assumed: "To verify",
    legend: "Legend",
    confirmedHelp: "Stated in the project documents.",
    assumedHelp: "Typical for the sector: confirm with Ravimm.",
    today: "How it works today",
    system: "In Residence OS",
    actors: "Actors",
    tools: "Tools",
    related: "Connected to",
    open: "Open in the prototype",
    children: "Steps",
    stats: "nodes",
  },
} as const;

interface Placed {
  node: ProcessNode;
  x: number;
  y: number;
  depth: number;
  parent?: string;
}

function layout(root: ProcessNode, expanded: Set<string>) {
  const placed: Placed[] = [];
  let row = 0;
  function walk(node: ProcessNode, depth: number, parent?: string): number {
    const visible = expanded.has(node.id) ? (node.children ?? []) : [];
    let y: number;
    if (visible.length === 0) {
      y = PAD + row * (NODE_H + ROW_GAP);
      row += 1;
    } else {
      const ys = visible.map((c) => walk(c, depth + 1, node.id));
      y = (ys[0] + ys[ys.length - 1]) / 2;
    }
    placed.push({ node, x: PAD + depth * (NODE_W + COL_GAP), y, depth, parent });
    return y;
  }
  walk(root, 0);
  const maxDepth = Math.max(...placed.map((p) => p.depth));
  return {
    placed,
    width: PAD * 2 + (maxDepth + 1) * NODE_W + maxDepth * COL_GAP,
    height: PAD * 2 + row * NODE_H + (row - 1) * ROW_GAP,
  };
}

function routeRole(route: string): DemoRole {
  if (route.startsWith("/applicant")) return "applicant";
  if (route.startsWith("/resident")) return "resident";
  return "manager";
}

export function ProcessMap() {
  const locale = useResidenceStore((s) => s.locale);
  const setLocale = useResidenceStore((s) => s.setLocale);
  const setRole = useResidenceStore((s) => s.setRole);
  const u = ui[locale];

  const all = useMemo(() => flatten(processTree), []);
  const byId = useMemo(() => new Map(all.map((n) => [n.id, n])), [all]);
  const parentOf = useMemo(() => {
    const m = new Map<string, string>();
    all.forEach((n) => n.children?.forEach((c) => m.set(c.id, n.id)));
    return m;
  }, [all]);

  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(["root"]));
  const [selectedId, setSelectedId] = useState("root");
  const [actor, setActor] = useState<Actor | "all">("all");

  const { placed, width, height } = useMemo(
    () => layout(processTree, expanded),
    [expanded],
  );
  const posById = useMemo(() => new Map(placed.map((p) => [p.node.id, p])), [placed]);

  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scrollRef.current;
    const p = posById.get(selectedId);
    if (!el || !p) return;
    el.scrollTo({
      top: Math.max(0, p.y - el.clientHeight / 2 + NODE_H / 2),
      left: Math.max(0, p.x - 48),
      behavior: "smooth",
    });
  }, [selectedId, posById]);

  const selected = byId.get(selectedId) ?? processTree;
  const pathIds = useMemo(() => {
    const s = new Set<string>();
    let cur: string | undefined = selectedId;
    while (cur) {
      s.add(cur);
      cur = parentOf.get(cur);
    }
    return s;
  }, [selectedId, parentOf]);

  const matches = useMemo(() => {
    const memo = new Map<string, boolean>();
    function m(n: ProcessNode): boolean {
      const childHits = (n.children ?? []).map(m);
      const hit =
        actor === "all" || n.actors.includes(actor) || childHits.some(Boolean);
      memo.set(n.id, hit);
      return hit;
    }
    m(processTree);
    return memo;
  }, [actor]);

  function reveal(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      let cur = parentOf.get(id);
      while (cur) {
        next.add(cur);
        cur = parentOf.get(cur);
      }
      return next;
    });
    setSelectedId(id);
  }

  function onNodeClick(node: ProcessNode) {
    setSelectedId(node.id);
    if (node.children?.length) {
      setExpanded((prev) => {
        const next = new Set(prev);
        if (next.has(node.id) && selectedId === node.id) next.delete(node.id);
        else next.add(node.id);
        return next;
      });
    }
  }

  const expandable = all.filter((n) => n.children?.length).map((n) => n.id);

  return (
    <div className="flex min-h-full flex-1 flex-col bg-[var(--background)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <Button asChild variant="ghost" size="sm">
            <Link href="/">
              <ArrowLeft className="h-3.5 w-3.5" />
              {u.back}
            </Link>
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="text-base font-semibold text-[var(--foreground)]">{u.title}</h1>
            <p className="max-w-3xl text-[13px] text-[var(--muted)]">{u.subtitle}</p>
          </div>
          <LocaleToggle locale={locale} onChange={setLocale} />
        </div>
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-5 gap-y-2 px-4 pb-3">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={u.actor}>
            <span className="mr-1 text-[11px] uppercase tracking-wide text-[var(--muted)]">
              {u.actor}
            </span>
            {(["all", "applicant", "resident", "management", "service"] as const).map((a) => (
              <button
                key={a}
                type="button"
                aria-pressed={actor === a}
                onClick={() => setActor(a)}
                className={cn(
                  "h-7 rounded-md border px-2.5 text-xs transition-colors",
                  actor === a
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-hover)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--surface-muted)]",
                )}
              >
                {a === "all" ? u.allActors : t(actorShort[a], locale)}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setExpanded(new Set(expandable))}
            >
              {u.expandAll}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setExpanded(new Set(["root"]));
                setSelectedId("root");
              }}
            >
              {u.collapse}
            </Button>
          </div>
          <div className="ml-auto flex items-center gap-4 text-xs text-[var(--muted)]">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
              {u.confirmed}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--warning)]" />
              {u.assumed}
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-[1600px] flex-1 gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div ref={scrollRef} className="relative h-[62vh] min-h-[420px] overflow-auto rounded-lg border border-[var(--border)] bg-[var(--surface)] lg:h-[calc(100vh-170px)]">
          <div className="relative" style={{ width, height, minWidth: "100%" }}>
            <svg
              className="pointer-events-none absolute inset-0"
              width={width}
              height={height}
              aria-hidden
            >
              {placed
                .filter((p) => p.parent)
                .map((p) => {
                  const from = posById.get(p.parent!)!;
                  const x1 = from.x + NODE_W;
                  const y1 = from.y + NODE_H / 2;
                  const x2 = p.x;
                  const y2 = p.y + NODE_H / 2;
                  const mx = (x1 + x2) / 2;
                  const onPath = pathIds.has(p.node.id) && pathIds.has(p.parent!);
                  const dim = !matches.get(p.node.id);
                  return (
                    <path
                      key={p.node.id}
                      d={`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`}
                      fill="none"
                      stroke={onPath ? "var(--accent)" : "var(--border)"}
                      strokeWidth={onPath ? 2 : 1.25}
                      opacity={dim ? 0.35 : 1}
                    />
                  );
                })}
            </svg>

            {placed.map(({ node, x, y }) => {
              const Icon = icons[node.icon] ?? Building2;
              const hasKids = !!node.children?.length;
              const open = expanded.has(node.id);
              const isSel = selectedId === node.id;
              const dim = !matches.get(node.id);
              return (
                <button
                  key={node.id}
                  type="button"
                  aria-expanded={hasKids ? open : undefined}
                  aria-pressed={isSel}
                  onClick={() => onNodeClick(node)}
                  style={{ left: x, top: y, width: NODE_W, height: NODE_H }}
                  className={cn(
                    "absolute flex items-center gap-2.5 rounded-lg border bg-[var(--surface)] px-2.5 text-left transition-all hover:border-[var(--accent)]",
                    isSel
                      ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/25"
                      : pathIds.has(node.id)
                        ? "border-[var(--accent)]/60"
                        : "border-[var(--border)]",
                    dim && "opacity-35",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-md",
                      node.certainty === "confirmed"
                        ? "bg-[var(--accent-soft)] text-[var(--accent-hover)]"
                        : "bg-[var(--warning-soft)] text-[var(--warning)]",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="line-clamp-2 flex-1 text-[12.5px] font-medium leading-tight text-[var(--foreground)]">
                    {t(node.title, locale)}
                  </span>
                  {hasKids && (
                    <span className="flex shrink-0 items-center gap-0.5 text-[11px] tabular-nums text-[var(--muted)]">
                      {node.children!.length}
                      <ChevronRight
                        className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-90")}
                      />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <aside className="rounded-lg border border-[var(--border)] bg-[var(--surface)] lg:h-[calc(100vh-170px)] lg:overflow-y-auto">
          <Detail
            node={selected}
            locale={locale}
            byId={byId}
            onSelect={reveal}
            onOpen={(route) => setRole(routeRole(route))}
          />
        </aside>
      </div>
    </div>
  );
}

function LocaleToggle({
  locale,
  onChange,
}: {
  locale: Locale;
  onChange: (l: Locale) => void;
}) {
  return (
    <div className="flex overflow-hidden rounded-md border border-[var(--border)] text-xs" role="group" aria-label="Language">
      {(["it", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={locale === l}
          onClick={() => onChange(l)}
          className={cn(
            "h-7 px-2.5 uppercase",
            locale === l
              ? "bg-[var(--foreground)] text-white"
              : "bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--surface-muted)]",
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

function Detail({
  node,
  locale,
  byId,
  onSelect,
  onOpen,
}: {
  node: ProcessNode;
  locale: Locale;
  byId: Map<string, ProcessNode>;
  onSelect: (id: string) => void;
  onOpen: (route: string) => void;
}) {
  const u = ui[locale];
  const Icon = icons[node.icon] ?? Building2;
  const confirmed = node.certainty === "confirmed";
  return (
    <div className="p-4">
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-md",
            confirmed
              ? "bg-[var(--accent-soft)] text-[var(--accent-hover)]"
              : "bg-[var(--warning-soft)] text-[var(--warning)]",
          )}
        >
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold leading-snug text-[var(--foreground)]">
            {t(node.title, locale)}
          </h2>
          <span
            className={cn(
              "mt-1 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px]",
              confirmed
                ? "bg-[var(--accent-soft)] text-[var(--accent-hover)]"
                : "bg-[var(--warning-soft)] text-[var(--warning)]",
            )}
          >
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                confirmed ? "bg-[var(--accent)]" : "bg-[var(--warning)]",
              )}
            />
            {confirmed ? u.confirmed : u.assumed}
          </span>
        </div>
      </div>

      <p className="mt-3 text-[13px] leading-relaxed text-[var(--foreground)]">
        {t(node.summary, locale)}
      </p>

      <Section label={u.today}>{t(node.today, locale)}</Section>
      <Section label={u.system}>{t(node.system, locale)}</Section>

      <div className="mt-4">
        <p className="text-[11px] uppercase tracking-wide text-[var(--muted)]">{u.actors}</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {node.actors.map((a) => (
            <span
              key={a}
              className="rounded-md bg-[var(--surface-muted)] px-2 py-1 text-xs text-[var(--foreground)]"
            >
              {t(actorLabels[a], locale)}
            </span>
          ))}
        </div>
      </div>

      {node.tools && (
        <div className="mt-4">
          <p className="text-[11px] uppercase tracking-wide text-[var(--muted)]">{u.tools}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {node.tools.map((tool) => (
              <span
                key={tool}
                className="rounded-md border border-[var(--border)] px-2 py-1 font-mono text-[11px] text-[var(--foreground)]"
              >
                {tool}
              </span>
            ))}
          </div>
        </div>
      )}

      {node.children && (
        <div className="mt-4">
          <p className="text-[11px] uppercase tracking-wide text-[var(--muted)]">{u.children}</p>
          <ul className="mt-1.5 space-y-1">
            {node.children.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => onSelect(c.id)}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 shrink-0 rounded-full",
                      c.certainty === "confirmed" ? "bg-[var(--accent)]" : "bg-[var(--warning)]",
                    )}
                  />
                  {t(c.title, locale)}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {node.links && node.links.length > 0 && (
        <div className="mt-4">
          <p className="text-[11px] uppercase tracking-wide text-[var(--muted)]">{u.related}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {node.links.map((id) => {
              const target = byId.get(id);
              if (!target) return null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelect(id)}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2 py-1 text-xs text-[var(--foreground)] hover:border-[var(--accent)] hover:bg-[var(--surface-muted)]"
                >
                  {t(target.title, locale)}
                  <ChevronRight className="h-3 w-3 text-[var(--muted)]" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {node.route && (
        <Button asChild variant="outline" size="sm" className="mt-5">
          <Link href={node.route} onClick={() => onOpen(node.route!)}>
            <ExternalLink className="h-3.5 w-3.5" />
            {u.open}
          </Link>
        </Button>
      )}
    </div>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mt-4">
      <p className="text-[11px] uppercase tracking-wide text-[var(--muted)]">{label}</p>
      <p className="mt-1 text-[13px] leading-relaxed text-[var(--foreground)]">{children}</p>
    </div>
  );
}
