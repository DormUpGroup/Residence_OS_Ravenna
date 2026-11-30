import type { NotificationItem } from "@/lib/types";

/**
 * Left-menu categories that show an "unread" counter. Every action that needs staff attention
 * raises a manager notification with an `href`; this maps that href to the menu item it belongs
 * to. Legacy fragment links (`/manage#maintenance`) are routed to the page that now owns them.
 */
const FRAGMENT_CATEGORY: Record<string, string> = {
  maintenance: "/manage/operations",
  residents: "/manage/residents",
  inbox: "/manage/inbox",
};

const CATEGORIES = [
  "/manage/inbox",
  "/manage/applications",
  "/manage/occupancy",
  "/manage/residents",
  "/manage/contracts",
  "/manage/payments",
  "/manage/operations",
  "/manage/announcements",
  "/manage/integrations",
] as const;

export function notificationCategory(href?: string): string | null {
  if (!href) return null;
  const [withQuery, hash] = href.split("#");
  const path = withQuery.split("?")[0];
  if (hash && FRAGMENT_CATEGORY[hash]) return FRAGMENT_CATEGORY[hash];
  return CATEGORIES.find((c) => path === c || path.startsWith(`${c}/`)) ?? null;
}

/** Unread manager notifications per menu category (the inbox is counted from conversations). */
export function unreadByCategory(notifications: NotificationItem[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const n of notifications) {
    if (n.read || (n.role !== "manager" && n.role !== "all")) continue;
    const category = notificationCategory(n.href);
    if (category && category !== "/manage/inbox") counts[category] = (counts[category] ?? 0) + 1;
  }
  return counts;
}

const TARGET_PARAMS = ["id", "payment", "contract", "conversation", "request"] as const;

/** Category plus the record a notification is about (read from the link's query string). */
export function notificationTarget(href?: string): { category: string; id: string } | null {
  const category = notificationCategory(href);
  if (!category || !href) return null;
  const query = href.split("#")[0].split("?")[1];
  if (!query) return null;
  const params = new URLSearchParams(query);
  for (const key of TARGET_PARAMS) {
    const id = params.get(key);
    if (id) return { category, id };
  }
  return null;
}

/** Documents (by id) with an unread manager notice, read from the link's `doc` parameter. */
export function unreadDocumentIds(notifications: NotificationItem[]): Set<string> {
  const ids = new Set<string>();
  for (const n of notifications) {
    if (n.read || (n.role !== "manager" && n.role !== "all") || !n.href) continue;
    const doc = new URLSearchParams(n.href.split("#")[0].split("?")[1] ?? "").get("doc");
    if (doc) ids.add(doc);
  }
  return ids;
}

/** Ids of records in `category` that have an unread manager notification. */
export function unreadTargetIds(notifications: NotificationItem[], category: string): Set<string> {
  const ids = new Set<string>();
  for (const n of notifications) {
    if (n.read || (n.role !== "manager" && n.role !== "all")) continue;
    const target = notificationTarget(n.href);
    if (target?.category === category) ids.add(target.id);
  }
  return ids;
}
