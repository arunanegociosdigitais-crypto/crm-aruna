import { z } from "zod";
export const labels = {
  "message.received": "Mensagem recebida", "message.sent": "Mensagem enviada",
  "message.status": "Status da mensagem", "ai.response": "Resposta da IA",
  "ai.transcription": "Transcrição de áudio", "ai.image_analysis": "Análise de imagem",
  "shopify.search": "Consulta à Shopify", "supplier.search": "Consulta ao fornecedor",
  "product.sent": "Produto enviado", "cart.recovery": "Recuperação de carrinho",
  "lead.qualified": "Contato qualificado", "quote.ready": "Cotação confirmada",
  "payment.link_created": "Link de pagamento gerado",
  "appointment.scheduled": "Horário agendado", "support.opened": "Suporte iniciado",
  "order.created": "Pedido registrado", "order.paid": "Pedido pago",
  "workflow.started": "Execução iniciada", "workflow.completed": "Execução concluída",
  "workflow.error": "Erro na automação", "handoff": "Atendimento humano",
  "connection.status": "Conexão WhatsApp", "other": "Outro evento",
} as const;
export type EventKind = keyof typeof labels;
export const eventKinds = Object.keys(labels) as EventKind[];
export const eventSchema = z.object({
  event_id: z.string().trim().min(1).max(200),
  kind: z.custom<EventKind>(v => typeof v === "string" && Object.prototype.hasOwnProperty.call(labels, v)),
  occurred_at: z.string().datetime({ offset: true }),
  conversation_id: z.string().max(200).nullish(),
  contact_name: z.string().max(200).nullish(),
  phone: z.string().max(80).nullish(),
  text: z.string().max(16000).nullish(),
  execution_id: z.string().max(200).nullish(),
  status: z.string().max(100).nullish(),
  details: z.record(z.string().max(80), z.union([z.string().max(4000), z.number().finite(), z.boolean(), z.null()])).default({}),
}).strict();
export type ArunaEvent = z.infer<typeof eventSchema> & { received_at: string };
