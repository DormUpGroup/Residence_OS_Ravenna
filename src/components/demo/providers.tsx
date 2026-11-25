"use client";

import { Toaster } from "sonner";
import { DemoRoleSwitcher } from "@/components/demo/role-switcher";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <DemoRoleSwitcher />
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
