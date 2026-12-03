# Lojas Aruna Central: eventos do n8n
A Central acompanha o atendimento; não dispara mensagens, não agenda, não cobra e não faz pedidos. O n8n publica resultados efetivamente confirmados, não inferências internas da IA.

1. Confirme o banco da Lojas Aruna Central e aplique [a configuração da tabela](./aruna-whatsapp-schema.sql) somente nele. O painel lê eventos de sua organização; a política permite apenas proprietário e administrador. O SQL habilita a publicação da tabela quando o Realtime estiver disponível.
2. No servidor da Central, configure `ARUNA_WHATSAPP_ORG_ID` com o UUID da organização conferida e `ARUNA_WHATSAPP_WEBHOOK_SECRET` com um segredo aleatório de pelo menos 32 caracteres. `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` também precisam estar configurados exclusivamente no servidor. Nunca use prefixo `VITE_` ou grave segredos no Git.
3. No n8n, envie POST ao endereço HTTPS aprovado da Central, em `/api/public/aruna-whatsapp`, via credencial do tipo Header Auth: `Authorization: Bearer <segredo>`. Use JSON. Desacople erros da Central de respostas ao cliente; uma falha de monitoramento não deve travar o WhatsApp.
4. Teste no ambiente autorizado apenas com evento sintético. Confirme que o mesmo ID repetido vira um único registro, que 401 vem com credencial errada e 422 com formato inválido, que a interface recebe um evento sem recarregar a página, e que sessão anônima, membro comum e outra organização não têm acesso. Não habilite envio real antes dessas verificações. Não use preview compartilhado para dados de clientes.

```json
{"event_id":"piloto:teste:001:qualified","kind":"lead.qualified","occurred_at":"2026-12-03T09:00:00-03:00","conversation_id":"piloto:conversa:001","execution_id":"piloto-001","status":"confirmado","details":{"produto":"Capa de teste","origem":"WhatsApp"}}
```

O identificador da conversa deve ser estável e opaco, de preferência derivado por HMAC do contato canônico com segredo separado; não use o número no identificador. Na primeira fase omita `text`, `phone` e `contact_name` e envie somente etapas/resultados com campos permitidos. Não envie payload bruto, áudio, foto, transcrição bruta, documento, CPF, endereço, link/QR de pagamento, credenciais ou raciocínio interno. IDs de eventos devem ser diferentes por ação e estáveis em tentativas repetidas.

Etapas: `lead.qualified`, `quote.ready`, `payment.link_created`, `appointment.scheduled`, `support.opened`, `cart.recovery`, `order.created` e `order.paid`. Emita `order.paid` só após confirmar valor, moeda e identificador do pedido no provedor de pagamento; não a partir de print. Os tipos anteriores continuam aceitos: `message.received`, `message.sent`, `message.status`, `ai.response`, `ai.transcription`, `ai.image_analysis`, `shopify.search`, `supplier.search`, `product.sent`, `workflow.started`, `workflow.completed`, `workflow.error`, `handoff`, `connection.status`, `other`. A página usa atualização em tempo real quando conectada e consulta a cada 5 s como alternativa.

HTTP 200 aceita o evento (inclusive reenvio idêntico), 401 significa autorização rejeitada, 422 formato inválido, 503 configuração ausente e 500 falha no banco. Os totais são dos eventos carregados, não do histórico inteiro.
