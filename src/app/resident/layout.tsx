"use client";

import { ResidentShell } from "@/components/resident/resident-shell";

export default function ResidentLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <ResidentShell>{children}</ResidentShell>;
}
