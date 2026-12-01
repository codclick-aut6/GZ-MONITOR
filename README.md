# v.1.19.1 - CP-Aut9/interface-gallery-desk - 01/12/2026

- Evento ai_takeover enviado ao reativar a IA

- Agora, quando você clica em "Reativar IA", o n8n recebe o evento ai_takeover. Isso vale tanto para conversas assumidas por um atendente quanto para as pausadas por mensagem enviada pelo celular. O aviso só é enviado depois que a conversa já voltou para a IA no banco. Se o webhook falhar, a IA continua reativada e o painel mostra um alerta.

Payload:
{
  "event": "ai_takeover",
  "contact_phone": "...",
  "contact_name": "...",
  "session_id": "...",
  "previous_paused_reason": "human_takeover ou Mensagem enviada pelo celular",
  "previous_assigned_to": "id do atendente ou null",
  "attendant_id": "quem clicou",
  "name": "nome de quem clicou",
  "timestamp": "..."
}

