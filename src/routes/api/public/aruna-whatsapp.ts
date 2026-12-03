import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { timingSafeEqual } from "node:crypto";
import { normalizeEvolution } from "@/lib/aruna-evolution-events";
import { eventSchema } from "@/lib/aruna-whatsapp";
export const Route = createFileRoute("/api/public/aruna-whatsapp")({
  server: { handlers: {
    POST: async ({ request }) => {
      const secret = process.env.ARUNA_WHATSAPP_WEBHOOK_SECRET;
      const orgId = process.env.ARUNA_WHATSAPP_ORG_ID;
      const url = process.env.SUPABASE_URL;
      const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (!secret || secret.length < 32 || !orgId || !url || !key)
        return Response.json({ ok: false, error: "Integração não configurada" }, { status: 503 });
      const a = Buffer.from(request.headers.get("authorization") ?? "");
      const b = Buffer.from("Bearer " + secret);
      if (a.length !== b.length || !timingSafeEqual(a, b))
        return Response.json({ ok: false, error: "Não autorizado" }, { status: 401 });
      let input: unknown;
      try {
        const reader = request.body?.getReader();
        if (!reader) return Response.json({ ok: false }, { status: 400 });
        const decoder = new TextDecoder();
        let raw = "", size = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > 65536) {
            await reader.cancel();
            return Response.json({ ok: false, error: "Evento muito grande" }, { status: 413 });
          }
          raw += decoder.decode(value, { stream: true });
        }
        input = JSON.parse(raw + decoder.decode());
      } catch {
        return Response.json({ ok: false, error: "JSON inválido" }, { status: 400 });
      }
      const instance = process.env.ARUNA_EVOLUTION_INSTANCE;
      const normalized = instance ? normalizeEvolution(input, instance) : input;
      if (normalized === null) return Response.json({ok:true,ignored:true});
      const parsed = eventSchema.safeParse(normalized);
      if (!parsed.success) return Response.json({ ok: false, error: "Evento inválido" }, { status: 422 });
      const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
      const { error } = await sb.from("aruna_whatsapp_events").upsert({ ...parsed.data, org_id: orgId }, { onConflict: "org_id,event_id", ignoreDuplicates: true });
      if (error) return Response.json({ ok: false, error: "Falha ao registrar evento" }, { status: 500 });
      return Response.json({ ok: true });
    },
  } },
});
