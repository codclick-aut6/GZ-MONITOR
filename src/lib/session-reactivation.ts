import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { WhatsappSession } from "./whatsapp-types";
import type { AiTakeoverPayload } from "./webhook";

export function canReactivateAi(
  session: Pick<WhatsappSession, "status" | "assigned_to"> | null | undefined,
  userId: string | null,
): boolean {
  return Boolean(
    userId && session?.status === "paused" &&
    (session.assigned_to === null || session.assigned_to === userId),
  );
}

/** Return the session to the AI, then emit ai_takeover; delivery failure must not undo the reactivation. */
export async function reactivateAiAndNotify(
  client: Pick<SupabaseClient<Database>, "from">,
  session: WhatsappSession,
  userId: string,
  attendantName: string | null,
  timestamp: string,
  notify: (payload: AiTakeoverPayload) => Promise<void>,
): Promise<{ reactivated: boolean; notificationError: string | null }> {
  if (!canReactivateAi(session, userId)) return { reactivated: false, notificationError: null };
  let query = client.from("whatsapp_sessions").update({
    assigned_to: null, status: "active", paused_reason: null, updated_at: timestamp,
  }).eq("id", session.id).eq("status", "paused");
  query = session.assigned_to ? query.eq("assigned_to", session.assigned_to) : query.is("assigned_to", null);
  const { data, error } = await query.select("id").maybeSingle();
  if (error) throw new Error("Não foi possível reativar a IA. Tente novamente.");
  if (!data) throw new Error("A conversa foi alterada por outra pessoa. Confira e tente novamente.");
  try {
    await notify({
      event: "ai_takeover",
      contact_phone: session.contact_phone,
      contact_name: session.contact_name,
      session_id: session.session_id,
      previous_paused_reason: session.paused_reason ?? null,
      previous_assigned_to: session.assigned_to,
      attendant_id: userId,
      name: attendantName,
      timestamp,
    });
    return { reactivated: true, notificationError: null };
  } catch {
    return {
      reactivated: true,
      notificationError: "IA reativada, mas não foi possível avisar o n8n. Verifique o webhook em Configurações.",
    };
  }
}
