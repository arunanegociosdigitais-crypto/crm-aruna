# LOJAS ARUNA CENTRAL: n8n
1. Execute aruna-whatsapp-schema.sql somente no banco Aruna. Não altere tabelas existentes.
2. Aplique aruna-n8n-credentials.sql. Em BOT TREINAMENTO > Webhook n8n, gere a chave exclusiva da organização. O segredo é exibido uma única vez e somente seu SHA-256 é armazenado. A autenticação por variáveis de ambiente existente permanece compatível para integrações legadas. Não inclua segredos no Git.
3. Em cada etapa a monitorar no n8n, adicione HTTP Request POST para /api/public/aruna-whatsapp, com credencial Header Auth Authorization: Bearer <segredo> e Content-Type: application/json.
4. Envie eventos normalizados, não o payload bruto da Evolution API.

Exemplo de corpo:
```json
{"event_id":"instance:msg:unique-id:received","kind":"message.received","occurred_at":"2026-12-02T20:00:00-03:00","conversation_id":"instance:contact-id","contact_name":"Cliente de teste","text":"Gostaria de consultar uma capa de chave.","execution_id":"execution-id","status":"received","details":{}}
```
Use o mesmo conversation_id em cada etapa da conversa, IDs estáveis por evento (retentativas são deduplicadas), e data ISO com fuso. Tipos: message.received, message.sent, message.status, ai.response, ai.transcription, ai.image_analysis, shopify.search, supplier.search, product.sent, cart.recovery, order.created, order.paid, workflow.started, workflow.completed, workflow.error, handoff, connection.status, other. Details aceita valores escalares. Não envie credenciais, dados financeiros sensíveis ou raciocínio interno da IA. Mídia original necessita armazenamento privado adicional; a Central registra transcrições e análises em texto. Configure retentativas e caminho de erro no n8n sem impedir o atendimento principal. HTTP 200 indica registro, 401 autorização inválida, 422 formato inválido, 503 configuração ausente, 500 falha no banco.
A interface consulta a cada 5 segundos; indicadores calculados sobre os eventos carregados (até 1000). Não dispara mensagens nem executa automações.
Valide com envio de teste, reenvio do mesmo ID, acesso negado sem segredo e isolamento entre organizações.
