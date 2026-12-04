import { createFileRoute } from "@tanstack/react-router";
export const Route=createFileRoute("/api/webhooks/aruna-n8n")({server:{handlers:{POST:async({request})=>{
 if(!request.headers.get("x-aruna-token"))return Response.json({ok:false,error:"Não autorizado"},{status:401,headers:{"Cache-Control":"no-store"}});
 const {supabaseAdmin}=await import("@/integrations/supabase/client.server");
 const {ingestAruna}=await import("@/lib/aruna-n8n-webhook.server");
 return ingestAruna(request,supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient);
}}}});
