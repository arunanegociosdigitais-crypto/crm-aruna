import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import { z } from "zod";
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export const Route=createFileRoute("/api/public/aruna-training-organization")({server:{handlers:{POST:async({request})=>{
 const token=request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1],url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!token||!url||!key)return reply({error:"Sessão ou servidor indisponível."},401);
 const sb=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error:authError}=await sb.auth.getUser(token);if(authError||!user)return reply({error:"Sessão inválida."},401);
 let create=false;try{const raw=await request.text();if(raw.length>1024)throw Error();create=z.object({create:z.boolean()}).parse(JSON.parse(raw)).create;}catch{return reply({error:"Solicitação inválida."},400)}
 const [profile,members]=await Promise.all([sb.from("profiles").select("default_org_id").eq("id",user.id).maybeSingle(),sb.from("org_members").select("org_id,role").eq("user_id",user.id)]);
 if(profile.error||members.error)return reply({error:"Falha ao consultar organização."},503);
 const permitted=(members.data??[]).filter(m=>m.role==="owner"||m.role==="admin");
 const current=permitted.find(m=>m.org_id===profile.data?.default_org_id);
 let orgId=current?.org_id??(permitted.length===1?permitted[0].org_id:null);
 if(!orgId){
  if((members.data??[]).length||profile.data?.default_org_id)return reply({error:"A conta já possui vínculo. Não será criada outra organização; solicite acesso administrativo."},409);
  if(!create)return reply({error:"Nenhuma organização existente foi encontrada. Utilize Preparar organização Aruna."},404);
  // Deterministic per-user UUID prevents duplicate organizations on concurrent retries.
  const h=createHash("sha256").update("aruna-training-org:"+user.id).digest("hex");
  const id=h.slice(0,8)+"-"+h.slice(8,12)+"-4"+h.slice(13,16)+"-8"+h.slice(17,20)+"-"+h.slice(20,32);
  const slug="aruna-"+user.id;
  const inserted=await sb.from("organizations").upsert({id,name:"LOJAS ARUNA CENTRAL",slug,industry:"E-commerce"},{onConflict:"id",ignoreDuplicates:true});
  if(inserted.error)return reply({error:"Não foi possível preparar a organização."},503);
  const existing=await sb.from("organizations").select("id,slug").eq("id",id).maybeSingle();
  if(existing.error||existing.data?.slug!==slug)return reply({error:"Conflito ao preparar organização."},409);
  const other=await sb.from("org_members").select("user_id,role").eq("org_id",id);
  if(other.error||(other.data??[]).some(m=>m.user_id!==user.id))return reply({error:"Organização já vinculada a outra conta."},409);
  if(!(other.data??[]).some(m=>m.user_id===user.id&&m.role==="owner")){
    const m=await sb.from("org_members").insert({org_id:id,user_id:user.id,role:"owner"});if(m.error){const check=await sb.from("org_members").select("role").eq("org_id",id).eq("user_id",user.id).maybeSingle();if(check.data?.role!=="owner")return reply({error:"Não foi possível criar o vínculo. Tente recuperar novamente."},503);}
  }
  orgId=id;
 }
 const updated=await sb.from("profiles").upsert({id:user.id,default_org_id:orgId},{onConflict:"id"});
 if(updated.error)return reply({error:"Não foi possível atualizar o perfil."},503);
 return reply({ok:true,orgId});
}}}});
