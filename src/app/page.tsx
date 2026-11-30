"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Building2, Network, UserRound, Users } from "lucide-react";
import { PropertyPhoto } from "@/components/media/property-photo";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getPropertyMedia } from "@/lib/property-media";
import { cn } from "@/lib/utils";
import { useResidenceStore } from "@/store/use-residence-store";

const SHADOW = "[text-shadow:0_1px_8px_rgba(0,0,0,0.6)]";
const RING =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

const FRAME =
  "border border-white/80 text-white transition-colors hover:bg-white hover:text-black! focus-visible:bg-white focus-visible:text-black! focus-visible:outline-none";

export default function DemoEntryPage() {
  const locale = useResidenceStore((s) => s.locale);
  const property = useResidenceStore((s) => s.property);
  const setRole = useResidenceStore((s) => s.setRole);
  const t = getDictionary(locale);
  const [started, setStarted] = useState(false);
  const logo = getPropertyMedia("logo");
  const startRef = useRef<HTMLButtonElement>(null);
  const firstChannelRef = useRef<HTMLAnchorElement>(null);
  const changed = useRef(false);

  // The panel that just became hidden is inert, so hand focus to the one that appeared.
  useEffect(() => {
    if (!changed.current) {
      changed.current = true;
      return;
    }
    (started ? firstChannelRef.current : startRef.current)?.focus({ preventScroll: true });
  }, [started]);

  useEffect(() => {
    if (!started) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setStarted(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [started]);

  const channels = [
    { href: "/manage", role: "manager" as const, icon: Building2, label: t.demo.enterManage },
    { href: "/applicant", role: "applicant" as const, icon: UserRound, label: t.demo.enterApplicant },
    { href: "/resident", role: "resident" as const, icon: Users, label: t.demo.enterResident },
  ];
  const stats = [
    [property.apartments, t.common.apartments],
    [property.rooms, t.common.rooms],
    [property.beds, t.common.beds],
    [property.singleRooms, t.common.singles],
    [property.twinRooms, t.common.twins],
  ];

  // Every moving part uses transform/opacity only; the stage is a fixed-height canvas.
  // Going forward is slow and staggered; going back is quick and simultaneous.
  const curve = "ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";
  const ease = cn("transition-[transform,opacity]", curve, started ? "duration-[1300ms]" : "duration-500");
  const delay = (ms: number) => ({ transitionDelay: started ? `${ms}ms` : "0ms" });
  const item = cn(
      "transition-[transform,opacity]",
      curve,
      started ? "duration-[700ms]" : "duration-300",
      started ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0",
    );

  return (
    <div className="relative flex h-screen min-h-[560px] w-full flex-1 overflow-hidden bg-black text-white">
      <PropertyPhoto
        id="social-plaza"
        locale={locale}
        sizes="100vw"
        preload
        className="object-[center_55%]"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/75 via-black/70 to-black/85"
        aria-hidden
      />

      {/* Logo: centred on the start screen, shrinks and moves up after "Start". */}
      <button
        type="button"
        onClick={() => setStarted(false)}
        disabled={!started}
        aria-label={t.demo.backToStart}
        className={cn(
          "absolute left-1/2 top-[34%] z-10 block h-[5.5rem] w-[16rem] -translate-x-1/2 -translate-y-1/2 cursor-pointer disabled:cursor-default sm:h-[6.5rem] sm:w-[19rem]",
          RING,
          ease,
          started && "-translate-y-[calc(50%+25vh)] scale-[0.5] sm:scale-[0.45]",
        )}
      >
        <Image
          src={logo.src}
          alt={logo.alt[locale]}
          fill
          sizes="320px"
          preload
          className="object-contain brightness-0 invert"
        />
      </button>

      {/* Visible way back, also bound to Escape. */}
      <button
        type="button"
        onClick={() => setStarted(false)}
        inert={!started}
        className={cn(
          "absolute left-4 top-4 z-20 inline-flex items-center gap-2 px-2 py-2 text-sm font-medium text-white sm:left-8 sm:top-8",
          SHADOW,
          RING,
          ease,
          started ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        style={delay(800)}
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {t.demo.backToStart}
      </button>

      {/* Start screen: tagline, address line and the Start button. */}
      <div
        className={cn(
          "absolute inset-x-0 top-[47%] z-10 flex flex-col items-center px-6 text-center",
          ease,
          started && "pointer-events-none -translate-y-4 opacity-0 duration-500",
        )}
        inert={started}
      >
        <h1 className={cn("text-[clamp(1.05rem,2.6vw,1.75rem)] font-semibold tracking-tight", SHADOW)}>
          {t.demo.tagline}
        </h1>
        <p className={cn("mt-3 text-sm text-white", SHADOW)}>
          {property.name}
          <span> · {property.operator}</span>
        </p>
        <button
          ref={startRef}
          type="button"
          onClick={() => setStarted(true)}
          className={cn(FRAME, "mt-10 px-12 py-3 text-sm font-medium uppercase tracking-[0.22em]")}
        >
          {t.demo.start}
        </button>
      </div>

      {/* Channels and figures: float up from the lower part of the screen while the logo drives off to the top. */}
      <div
        className={cn(
          "absolute inset-x-4 top-[28%] z-10 mx-auto flex max-w-4xl flex-col items-center border border-white/10 bg-black/60 px-5 py-6 md:inset-x-6 md:top-[34%] md:px-10 md:py-8",
          ease,
          started ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-[45vh] opacity-0",
        )}
        style={delay(100)}
        inert={!started}
      >
        <p
          className={cn("text-xs font-medium uppercase tracking-[0.2em] text-white/90", SHADOW, item)}
          style={delay(650)}
        >
          {t.demo.channels}
        </p>
        <div className="mt-4 grid w-full gap-3 md:grid-cols-3">
          {channels.map(({ href, role, icon: Icon, label }, i) => (
            <div key={href} className={item} style={delay(450 + (channels.length - 1 - i) * 80)}>
              <Link
                href={href}
                ref={href === "/manage" ? firstChannelRef : undefined}
                onClick={() => setRole(role)}
                className={cn(FRAME, "flex items-center justify-center gap-3 px-5 py-4 text-sm font-medium")}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            </div>
          ))}
          <div className={cn("md:col-span-3", item)} style={delay(450)}>
            <Link
              href="/process-map"
              className={cn(FRAME, "flex items-center justify-center gap-3 px-5 py-3 text-sm font-medium")}
            >
              <Network className="h-4 w-4" />
              {locale === "it" ? "Mappa dei processi" : "Process map"}
            </Link>
          </div>
        </div>
        {/* Phone: 3 + 2 on a 6-column grid, the second row centred under the gaps. */}
        <dl className="mt-8 grid w-full grid-cols-6 gap-y-5 text-center md:mt-12 md:grid-cols-5">
          <div
            className={cn(
              "col-span-full h-px origin-left bg-white/30 transition-transform",
              curve,
              started ? "scale-x-100 duration-[1000ms]" : "scale-x-0 duration-300",
            )}
            style={delay(350)}
            aria-hidden
          />
          {stats.map(([value, label], i) => (
            <div
              key={String(label)}
              className={cn("col-span-2 pt-6 md:col-span-1", i === 3 && "col-start-2 md:col-start-auto", item)}
              style={delay(250 + i * 50)}
            >
              <dd className={cn("text-2xl font-semibold tabular-nums", SHADOW)}>{value}</dd>
              <dt className={cn("mt-1 text-xs uppercase tracking-wide text-white/90", SHADOW)}>{label}</dt>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
