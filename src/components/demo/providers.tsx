"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Toaster } from "sonner";
import { DemoRoleSwitcher } from "@/components/demo/role-switcher";
import { useResidenceStore } from "@/store/use-residence-store";

function subscribeHydration(onChange: () => void) {
  return useResidenceStore.persist.onFinishHydration(onChange);
}

const getHydrated = () => useResidenceStore.persist.hasHydrated();
const getServerHydrated = () => false;

export function AppProviders({ children }: { children: React.ReactNode }) {
  // Persisted state loads after the first paint; hide the page until it has, so the
  // seed data (default language, default persona) never flashes before the saved state.
  const hydrated = useSyncExternalStore(subscribeHydration, getHydrated, getServerHydrated);
  // Time-based admin tasks (overdue rent, upcoming check-in/out) appear once state is loaded.
  useEffect(() => {
    if (!hydrated) return;
    // Reminders and overdue flips first, so the overdue-rent task sees the updated statuses.
    useResidenceStore.getState().syncPaymentReminders();
    useResidenceStore.getState().syncScheduledTasks();
  }, [hydrated]);
  // Wait two frames after hydration so pages have re-rendered with the saved state.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!hydrated) return;
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setSettled(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [hydrated]);
  return (
    <>
      <div className="contents" style={{ visibility: settled ? "visible" : "hidden" }}>
        {children}
        <DemoRoleSwitcher />
      </div>
      <Toaster
        position="top-center"
        richColors
        closeButton
        toastOptions={{
          className: "text-sm",
        }}
      />
    </>
  );
}
