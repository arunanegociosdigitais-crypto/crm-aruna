import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
const id=z.string().regex(/^[A-Za-z][A-Za-z0-9_.:-]{0,127}$/);
const code=z.string().regex(/^[a-z][a-z0-9_.-]{0,63}$/);
export const payloadSchema=z.object({event_id:id,event_type:code,lead_id:id,occurred_at:z.string().datetime({offset:true}),stage:code,stage_version:z.number().int().min(0).max(Number.MAX_SAFE_INTEGER)}).strict();
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function ingestAruna(request:Request,db:SupabaseClient){
 const token=request.headers.get("x-aruna-token");
 if(!token||!(/^[a-f0-9]{64}$/).test(token))return reply({ok:false,error:"Não autorizado"},401);
 const hash=createHash("sha256").update(token).digest("hex");
 const {data:credential,error:authError}=await db.from("aruna_workflow_connection").select("owner_id").eq("token_hash",hash).maybeSingle();
 if(authError)return reply({ok:false,error:"Serviço indisponível"},503);
 if(!credential)return reply({ok:false,error:"Não autorizado"},401);
 let raw="";
 try{const reader=request.body?.getReader();if(!reader)return reply({ok:false,error:"Corpo ausente"},400);let size=0;const decoder=new TextDecoder();while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>8192){await reader.cancel();return reply({ok:false,error:"Evento muito grande"},413);}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}catch{return reply({ok:false,error:"Falha ao ler evento"},400);}
 let input:unknown;try{input=JSON.parse(raw)}catch{return reply({ok:false,error:"JSON inválido"},400)}
 const parsed=payloadSchema.safeParse(input);if(!parsed.success)return reply({ok:false,error:"Evento inválido: somente os seis campos do contrato são permitidos"},422);
 const p=parsed.data;const {data,error}=await db.rpc("aruna_ingest_workflow_event",{p_token_hash:hash,p_event_id:p.event_id,p_event_type:p.event_type,p_lead_id:p.lead_id,p_occurred_at:p.occurred_at,p_stage:p.stage,p_stage_version:p.stage_version});
 if(error)return reply({ok:false,error:"Falha ao registrar evento"},500);
 return reply(data,data?.status??200);
}
