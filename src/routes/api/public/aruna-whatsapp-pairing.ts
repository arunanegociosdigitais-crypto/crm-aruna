import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import QRCode from "qrcode";
const schema=z.object({orgId:z.string().uuid(),mode:z.enum(["qr","number","status"]),number:z.string().max(15).optional()});
const response=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export const Route=createFileRoute("/api/public/aruna-whatsapp-pairing")({server:{handlers:{POST:async({request})=>{
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 const token=request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
 if(!url||!key||!token)return response({error:"Acesso não autorizado."},401);
 const sb=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await sb.auth.getUser(token);if(error||!user)return response({error:"Sessão inválida."},401);
 let input;try{const raw=await request.text();if(raw.length>2048)return response({error:"Solicitação muito grande."},413);input=schema.safeParse(JSON.parse(raw))}catch{return response({error:"Solicitação inválida."},400)}
 if(!input.success)return response({error:"Dados inválidos."},422);
 const {orgId,mode,number}=input.data;
 if(orgId!==process.env.ARUNA_WHATSAPP_ORG_ID)return response({error:"Instância ainda não vinculada à organização."},503);
 const {data:member}=await sb.from("org_members").select("role").eq("org_id",orgId).eq("user_id",user.id).in("role",["owner","admin"]).maybeSingle();if(!member)return response({error:"Somente administradores podem vincular o WhatsApp."},403);
 const base=process.env.ARUNA_EVOLUTION_URL,api=process.env.ARUNA_EVOLUTION_API_KEY,instance=process.env.ARUNA_EVOLUTION_INSTANCE;
 if(!base||!api||!instance)return response({error:"Evolution API ainda não configurada no servidor."},503);
 if(mode==="number"&&!/^\d{10,15}$/.test(number??""))return response({error:"Informe um número válido com DDI."},422);
 try{const target=new URL(base);if(target.protocol!=="https:")return response({error:"A Evolution precisa de um endereço HTTPS."},503);
 const path=mode==="status"?"connectionState":"connect";
 const endpoint=new URL(target.toString().replace(/\/$/,"")+"/instance/"+path+"/"+encodeURIComponent(instance));if(mode==="number")endpoint.searchParams.set("number",number!);
 const res=await fetch(endpoint,{headers:{apikey:api},redirect:"error",signal:AbortSignal.timeout(20000)});if(!res.ok)return response({error:"Evolution API indisponível ou instância não criada."},502);
 const payload=await res.json();const connected=(payload.instance?.state??payload.state)==="open";
 let qr="";if(mode==="qr"&&typeof payload.base64==="string"&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(payload.base64))qr=payload.base64;
 else if(mode==="qr"&&typeof payload.code==="string"&&payload.code.length<3000)qr=await QRCode.toDataURL(payload.code);
 return response({connected,qr,code:mode==="number"&&typeof payload.pairingCode==="string"?payload.pairingCode:""});
 }catch{return response({error:"Não foi possível acessar a Evolution API."},502)}
}}}});
