import type { Locale, Task } from "@/lib/types";

/**
 * Where the work behind a task is done. A task keeps `relatedType` / `relatedId`; this maps
 * them to the page (and record) that holds the actions. Tasks with no related record
 * (manual, cleaning) have no destination and keep opening their status drawer.
 */
export type TaskDestination = { href: string; label: Record<Locale, string> };

export function taskDestination(task: Task): TaskDestination | null {
  const id = task.relatedId;
  if (!id) return null;
  const q = encodeURIComponent(id);
  switch (task.relatedType) {
    case "application":
      return {
        href: `/manage/applications?id=${q}`,
        label: { it: "Apri candidatura", en: "Open application" },
      };
    case "resident":
      return {
        href: `/manage/residents?id=${q}`,
        label: { it: "Apri residente", en: "Open resident" },
      };
    case "payment":
      return {
        href: `/manage/payments?payment=${q}`,
        label: { it: "Apri pagamento", en: "Open payment" },
      };
    case "contract":
      return {
        href: `/manage/contracts?contract=${q}`,
        label: { it: "Apri contratto", en: "Open contract" },
      };
    case "conversation":
      return {
        href: `/manage/inbox?conversation=${q}`,
        label: { it: "Apri conversazione", en: "Open conversation" },
      };
    case "maintenance":
      return {
        href: `/manage/operations?section=maintenance&request=${q}`,
        label: { it: "Apri richiesta", en: "Open request" },
      };
    default:
      return null;
  }
}
