import { describe, expect, it, vi } from "vitest";
import { canReactivateAi, reactivateAiAndNotify } from "./session-reactivation";

describe("manual AI reactivation", () => {
  it("allows a paused conversation without an assignee, including phone pauses", () => {
    const session = { status: "paused" as const, assigned_to: null, paused_reason: "Mensagem enviada pelo celular" };
    expect(canReactivateAi(session, "current-attendant")).toBe(true);
  });

  it("allows a paused conversation assigned to the current attendant", () => {
    expect(canReactivateAi({ status: "paused", assigned_to: "current-attendant" }, "current-attendant")).toBe(true);
  });

  it("does not allow reactivating another attendant's conversation", () => {
    expect(canReactivateAi({ status: "paused", assigned_to: "other-attendant" }, "current-attendant")).toBe(false);
  });

  it.each(["active", "closed"] as const)("does not offer reactivation for a %s conversation", (status) => {
    expect(canReactivateAi({ status, assigned_to: null }, "current-attendant")).toBe(false);
  });

  it("requires a signed-in attendant and a selected session", () => {
    expect(canReactivateAi({ status: "paused", assigned_to: null }, null)).toBe(false);
    expect(canReactivateAi(null, "current-attendant")).toBe(false);
  });
});
describe("ai_takeover notification", () => {
  function fakeClient(result: { data: unknown; error: unknown }) {
    const calls: unknown[] = [];
    const chain: Record<string, unknown> = {};
    for (const m of ["eq", "is", "select"]) chain[m] = (...a: unknown[]) => { calls.push([m, ...a]); return chain; };
    chain["maybeSingle"] = async () => result;
    const client = { from: () => ({ update: (patch: unknown) => { calls.push(["update", patch]); return chain; } }) };
    return { client: client as never, calls };
  }
  const base = {
    id: "row-1", session_id: "conv-1", contact_phone: "5511000000000", contact_name: "Cliente",
    status: "paused", assigned_to: null, paused_reason: "Mensagem enviada pelo celular",
  } as never;

  it.each([
    ["phone pause", { assigned_to: null, paused_reason: "Mensagem enviada pelo celular" }],
    ["attendant takeover", { assigned_to: "me", paused_reason: "human_takeover" }],
  ])("sends ai_takeover after returning a %s to the AI", async (_label, extra) => {
    const { client, calls } = fakeClient({ data: { id: "row-1" }, error: null });
    const notify = vi.fn().mockResolvedValue(undefined);
    const session = { ...(base as object), ...extra } as never;
    const result = await reactivateAiAndNotify(client, session, "me", "Doug", "2026-12-01T04:00:00.000Z", notify);
    expect(result).toEqual({ reactivated: true, notificationError: null });
    expect(calls[0]).toEqual(["update", expect.objectContaining({ status: "active", assigned_to: null, paused_reason: null })]);
    expect(notify).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      event: "ai_takeover", session_id: "conv-1", name: "Doug", previous_paused_reason: extra.paused_reason,
    }));
  });

  it("does not notify when the conversation changed before saving", async () => {
    const { client } = fakeClient({ data: null, error: null });
    const notify = vi.fn();
    await expect(reactivateAiAndNotify(client, base, "me", "Doug", "t", notify)).rejects.toThrow();
    expect(notify).not.toHaveBeenCalled();
  });

  it("keeps the reactivation when the webhook fails", async () => {
    const { client } = fakeClient({ data: { id: "row-1" }, error: null });
    const result = await reactivateAiAndNotify(client, base, "me", "Doug", "t", vi.fn().mockRejectedValue(new Error("x")));
    expect(result.reactivated).toBe(true);
    expect(result.notificationError).toMatch(/n8n/);
  });
});
