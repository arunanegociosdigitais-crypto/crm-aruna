import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { timingSafeEqual, createHash, randomBytes } from "node:crypto";
import { normalizeEvolution } from "@/lib/aruna-evolution-events";
import { eventSchema } from "@/lib/aruna-whatsapp";
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const digest=(s:string)=>createHash("sha256").update(s).digest("hex");
function serverClient(){
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 return url&&key?createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}}):null;
}
async function adminOrg(request:Request){
 const sb=serverClient();
 const token=request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
 const orgId=request.headers.get("x-aruna-org");
 if(!sb||!token||!orgId||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orgId))return null;
 const {data:{user},error}=await sb.auth.getUser(token);
 if(error||!user)return null;
 const {data:member,error:membershipError}=await sb.from("org_members").select("role").eq("org_id",orgId).eq("user_id",user.id).in("role",["owner","admin"]).maybeSingle();
 return !membershipError&&member?{sb,orgId,userId:user.id}:null;
}
export const Route = createFileRoute("/api/public/aruna-whatsapp")({
  server: { handlers: {
    GET: async ({request})=>{
      const ctx=await adminOrg(request);if(!ctx)return reply({error:"Acesso restrito a administradores"},403);
      const {data,error}=await ctx.sb.from("aruna_n8n_credentials").select("created_at").eq("org_id",ctx.orgId).maybeSingle();
      if(error)return reply({error:"Não foi possível consultar credencial"},503);
      return reply({configured:!!data,createdAt:data?.created_at??null});
    },
    PUT: async ({request})=>{
      const ctx=await adminOrg(request);if(!ctx)return reply({error:"Acesso restrito a administradores"},403);
      const token="aruna_n8n_"+randomBytes(32).toString("hex");
      const {error}=await ctx.sb.from("aruna_n8n_credentials").upsert({org_id:ctx.orgId,token_hash:digest(token),created_by:ctx.userId,created_at:new Date().toISOString()},{onConflict:"org_id"});
      if(error)return reply({error:"Não foi possível gerar credencial"},503);
      return reply({token});
    },
    DELETE: async ({request})=>{
      const ctx=await adminOrg(request);if(!ctx)return reply({error:"Acesso restrito a administradores"},403);
      const {error}=await ctx.sb.from("aruna_n8n_credentials").delete().eq("org_id",ctx.orgId);
      if(error)return reply({error:"Não foi possível revogar credencial"},503);
      return reply({ok:true});
    },
    POST: async ({ request }) => {
      const sb=serverClient();
      if(!sb)return reply({ok:false,error:"Integração indisponível"},503);
      const token=request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1]??"";
      let orgId:string|undefined;
      if(/^aruna_n8n_[a-f0-9]{64}$/.test(token)){
        const {data,error}=await sb.from("aruna_n8n_credentials").select("org_id").eq("token_hash",digest(token)).maybeSingle();
        if(error)return reply({ok:false,error:"Integração n8n indisponível"},503);
        if(!data)return reply({ok:false,error:"Não autorizado"},401);
        orgId=data.org_id;
      }else{
        const secret=process.env.ARUNA_WHATSAPP_WEBHOOK_SECRET;
        const legacyOrg=process.env.ARUNA_WHATSAPP_ORG_ID;
        if(!secret||secret.length<32||!legacyOrg)return reply({ok:false,error:"Não autorizado"},401);
        const a=Buffer.from(token),b=Buffer.from(secret);
        if(a.length!==b.length||!timingSafeEqual(a,b))return reply({ok:false,error:"Não autorizado"},401);
        orgId=legacyOrg;
      }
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
      const { error } = await sb.from("aruna_whatsapp_events").upsert({ ...parsed.data, org_id: orgId }, { onConflict: "org_id,event_id", ignoreDuplicates: true });
      if (error) return Response.json({ ok: false, error: "Falha ao registrar evento" }, { status: 500 });
      return Response.json({ ok: true });
    },
  } },
});
