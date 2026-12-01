import { describe, expect, it } from "vitest";
import { compareContacts } from "./contact-order";

const c = (id: string, status: string, lastActivity: string, waitingSince: string | null = null) => ({ id, waitingSince, lastActivity, sessions: [{ status }] });

describe("compareContacts", () => {
  it("puts requests (oldest first), then open, then closed (newest first)", () => {
    const list = [
      c("closedNew", "closed", "2026-11-30T12:00"),
      c("active", "active", "2026-11-30T10:00"),
      c("reqNew", "paused", "2026-11-30T11:00", "2026-11-30T11:00"),
      c("closedOld", "closed", "2026-11-30T08:00"),
      c("reqOld", "paused", "2026-11-30T09:00", "2026-11-30T09:00"),
    ];
    expect(list.sort((a, b) => compareContacts(a, b)).map((x) => x.id)).toEqual(["reqOld", "reqNew", "active", "closedNew", "closedOld"]);
  });
});
