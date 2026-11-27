"use client";

import { useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Building2, ChevronDown, RotateCcw, UserRound, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { DemoRole } from "@/lib/types";
import { useResidenceStore } from "@/store/use-residence-store";
import { cn } from "@/lib/utils";

const roleRoutes: Record<DemoRole, string> = {
  manager: "/manage",
  applicant: "/applicant",
  resident: "/resident",
};

function useHasMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function DemoRoleSwitcher() {
  const router = useRouter();
  const pathname = usePathname();
  const mounted = useHasMounted();
  const [open, setOpen] = useState(false);

  const role = useResidenceStore((s) => s.role);
  const locale = useResidenceStore((s) => s.locale);
  const setRole = useResidenceStore((s) => s.setRole);
  const setLocale = useResidenceStore((s) => s.setLocale);
  const resetDemoData = useResidenceStore((s) => s.resetDemoData);
  const setActiveApplicantId = useResidenceStore((s) => s.setActiveApplicantId);
  const setActiveResidentId = useResidenceStore((s) => s.setActiveResidentId);
  const activeApplicantId = useResidenceStore((s) => s.activeApplicantId);
  const activeResidentId = useResidenceStore((s) => s.activeResidentId);
  const applicants = useResidenceStore((s) => s.applicants);
  const residents = useResidenceStore((s) => s.residents);

  const t = getDictionary(locale);
  const onResident = pathname.startsWith("/resident");

  if (!mounted) return null;

  function switchRole(next: DemoRole) {
    setRole(next);
    if (next === "applicant" && !activeApplicantId) {
      setActiveApplicantId(applicants[0]?.id ?? "apl-02");
    }
    const target = roleRoutes[next];
    if (!pathname.startsWith(target)) {
      router.push(target);
    }
  }

  function handleReset() {
    resetDemoData();
    toast.success(locale === "it" ? "Dati ripristinati" : "Data reset");
    router.push("/");
  }

  const roles: Array<{ id: DemoRole; label: string; icon: typeof Users }> = [
    { id: "manager", label: t.demo.roleManager, icon: Building2 },
    { id: "applicant", label: t.demo.roleApplicant, icon: UserRound },
    { id: "resident", label: t.demo.roleResident, icon: Users },
  ];

  return (
    <div
      className={cn(
        "pointer-events-none fixed right-3 z-50 w-[min(18rem,calc(100vw-1.5rem))]",
        onResident ? "bottom-20" : "bottom-3",
      )}
    >
      {open ? (
        <div className="pointer-events-auto mb-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2 shadow-sm">
          <div className="flex flex-wrap gap-1">
            {roles.map(({ id, label, icon: Icon }) => (
              <Button
                key={id}
                size="sm"
                variant={role === id ? "default" : "outline"}
                className="min-h-9"
                onClick={() => switchRole(id)}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </Button>
            ))}
          </div>
          <label className="mt-2 block space-y-1 text-[11px] text-[var(--muted)]">
            <span>{t.demo.pickApplicant}</span>
            <select
              className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 text-sm text-[var(--foreground)]"
              value={activeApplicantId}
              onChange={(e) => setActiveApplicantId(e.target.value)}
            >
              {applicants.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.firstName} {a.lastName}
                </option>
              ))}
            </select>
          </label>
          <label className="mt-2 block space-y-1 text-[11px] text-[var(--muted)]">
            <span>{t.demo.pickResident}</span>
            <select
              className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 text-sm text-[var(--foreground)]"
              value={activeResidentId}
              onChange={(e) => setActiveResidentId(e.target.value)}
            >
              {residents.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.firstName} {r.lastName}
                </option>
              ))}
            </select>
          </label>
          <div className="mt-2 flex flex-wrap gap-1">
            <Button
              size="sm"
              variant={locale === "it" ? "secondary" : "ghost"}
              onClick={() => setLocale("it")}
            >
              IT
            </Button>
            <Button
              size="sm"
              variant={locale === "en" ? "secondary" : "ghost"}
              onClick={() => setLocale("en")}
            >
              EN
            </Button>
            <Button size="sm" variant="outline" onClick={() => router.push("/")}>
              {t.demo.home}
            </Button>
            <Button size="sm" variant="outline" onClick={handleReset}>
              <RotateCcw className="h-3.5 w-3.5" />
              {t.demo.reset}
            </Button>
          </div>
        </div>
      ) : null}
      <div className="pointer-events-none flex justify-end">
        <Button
          size="sm"
          variant="outline"
          className="pointer-events-auto bg-[var(--surface)] shadow-sm"
          onClick={() => setOpen((v) => !v)}
        >
          {t.demo.switchRole}
          <ChevronDown className={cn("h-3.5 w-3.5", open && "rotate-180")} />
        </Button>
      </div>
    </div>
  );
}
