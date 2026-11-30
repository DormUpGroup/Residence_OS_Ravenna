import { useCallback, useMemo } from "react";
import { unreadTargetIds } from "@/lib/nav-unread";
import { useResidenceStore } from "@/store/use-residence-store";

/** Light-yellow marker for an item with unread news. */
export const NEW_ITEM_CLASS = "bg-amber-100 hover:bg-amber-200";

/**
 * Records of a menu category that carry unread news. `isNew(id)` drives the yellow highlight
 * and `seen(id)` clears it; the highlight stays until the item is clicked.
 */
export function useUnreadTargets(category: string, role: "manager" | "resident" = "manager") {
  const notifications = useResidenceStore((s) => s.notifications);
  const markRead = useResidenceStore((s) => s.markTargetNotificationsRead);
  const residentId = useResidenceStore((s) => s.activeResidentId);
  const ids = useMemo(
    () => unreadTargetIds(notifications, category, role, role === "resident" ? residentId : undefined),
    [notifications, category, role, residentId],
  );
  const isNew = useCallback((id: string) => ids.has(id), [ids]);
  const seen = useCallback((id: string) => markRead(category, id), [markRead, category]);
  return { isNew, seen };
}
