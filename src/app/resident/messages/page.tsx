import { Suspense } from "react";
import { MessagesClient } from "./messages-client";

export default function MessagesPage() {
  return (
    <Suspense fallback={<div className="py-8 text-sm text-[var(--muted)]">Caricamento…</div>}>
      <MessagesClient />
    </Suspense>
  );
}
