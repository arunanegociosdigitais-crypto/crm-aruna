import {createFileRoute} from "@tanstack/react-router";
import {z} from "zod";
const schema=z.object({action:z.enum(["create","manual","assign","complete","incident"]),id:z.string().uuid().nullable().optional(),data:z.object({reference:z.string().max(200).optional(),product:z.string().max(2000).optional(),title:z.string().max(500).optional(),worker:z.string().uuid().optional(),result:z.string().max(4000).optional(),pix:z.string().max(2000).optional(),purchase:z.string().max(200).optional()}).strict()}).strict();
export const Route=createFileRoute("/api/public/aruna-logistics")({server:{handlers:{POST:async({request})=>{
const token=request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];if(!token)return Response.json({error:"Não autorizado"},{status:401});
const {supabaseAdmin}=await import("@/integrations/supabase/client.server");const db=supabaseAdmin as unknown as import("@supabase/supabase-js").SupabaseClient;
const {data:{user},error}=await db.auth.getUser(token);if(error||!user)return Response.json({error:"Sessão inválida"},{status:401});
let p;try{const raw=await request.text();if(raw.length>12000)throw Error();p=schema.parse(JSON.parse(raw));}catch{return Response.json({error:"Dados inválidos"},{status:422});}
if((p.action==="create"&&(!p.data.reference?.trim()||!p.data.product?.trim()))||(p.action==="manual"&&!p.data.title?.trim())||(p.action==="assign"&&!p.data.worker)||(["complete","incident"].includes(p.action)&&(!p.id||!p.data.result?.trim())))return Response.json({error:"Preencha os dados obrigatórios"},{status:422});
const {data,error:e}=await db.rpc("aruna_logistics_action",{p_actor:user.id,p_action:p.action,p_id:p.id??null,p_data:p.data});return e?Response.json({error:e.message},{status:400}):Response.json(data);
}}}});
