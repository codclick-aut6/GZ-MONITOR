export type OrderableContact = {
  waitingSince: string | null;
  lastActivity: string;
  sessions: ReadonlyArray<{ status: string }>;
};

/** 0 = asked for an attendant, 1 = active/paused, 2 = every session closed. */
function rank(c: OrderableContact) {
  if (c.waitingSince) return 0;
  return c.sessions.some((s) => s.status !== "closed") ? 1 : 2;
}

/** Sidebar order: attendant requests (oldest first), then open conversations, then closed ones (newest first). */
export function compareContacts(a: OrderableContact, b: OrderableContact, oldestFirst = false) {
  const diff = rank(a) - rank(b);
  if (diff) return diff;
  if (a.waitingSince && b.waitingSince) return a.waitingSince.localeCompare(b.waitingSince);
  return oldestFirst ? a.lastActivity.localeCompare(b.lastActivity) : b.lastActivity.localeCompare(a.lastActivity);
}
