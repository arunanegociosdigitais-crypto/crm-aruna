import { useEffect, useState } from "react";
import { Webhook, Copy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
const path="/api/public/aruna-whatsapp";
export function ArunaN8nWebhook({orgId}:{orgId:string|null}){
 const [origin,setOrigin]=useState(""),[configured,setConfigured]=useState<boolean|null>(null),[token,setToken]=useState(""),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 useEffect(()=>{setOrigin(window.location.origin)},[]);
 async function call(method:"GET"|"PUT"|"DELETE"){
  if(!orgId)return;
  setBusy(true);setNotice("");
  try{
   const {data:{session}}=await supabase.auth.getSession();if(!session)throw Error("Entre na sua conta.");
   const res=await fetch(path,{method,headers:{Authorization:"Bearer "+session.access_token,"X-Aruna-Org":orgId},cache:"no-store",signal:AbortSignal.timeout(12000)});
   const data=await res.json();if(!res.ok)throw Error(data.error||"Falha na integração.");
   if(method==="GET"){setConfigured(Boolean(data.configured));setNotice(data.configured?"Credencial cadastrada.":"Nenhuma credencial cadastrada.");}
   if(method==="PUT"){if(typeof data.token!=="string"||!data.token.startsWith("aruna_n8n_"))throw Error("Resposta inválida.");setToken(data.token);setConfigured(true);setNotice("Copie a chave agora. Ela não será exibida novamente após sair da página.");}
   if(method==="DELETE"){setToken("");setConfigured(false);setNotice("Credencial revogada.");}
  }catch(e){setNotice(e instanceof Error?e.message:"Falha na integração.");}finally{setBusy(false)}
 }
 async function copy(value:string){try{await navigator.clipboard.writeText(value);setNotice("Copiado.");}catch{setNotice("Selecione e copie o texto manualmente.");}}
 return <section id="n8n" className="scroll-mt-28 space-y-3 rounded-2xl border border-glass-border bg-glass/30 p-4 sm:p-5">
  <h2 className="flex items-center gap-2 font-display font-semibold"><Webhook size={20} className="text-primary"/> Webhook n8n</h2>
  <p className="text-sm text-muted-foreground">Receba eventos do n8n na Central com um nó HTTP Request (POST). A chave é exclusiva da organização.</p>
  <label className="block text-xs text-muted-foreground">URL do webhook<div className="mt-1 flex gap-2"><input readOnly value={origin?origin+path:path} className="min-w-0 flex-1 rounded-xl border border-glass-border bg-background/40 p-2 text-xs"/><button type="button" onClick={()=>void copy(origin+path)} disabled={!origin} aria-label="Copiar URL" className="rounded-xl border border-glass-border p-2"><Copy size={16}/></button></div></label>
  <p className="text-xs text-muted-foreground">Método: POST · Content-Type: application/json · Authorization: Bearer SUA_CHAVE</p>
  {!orgId?<p className="text-xs text-muted-foreground">Vincule a organização para gerar a chave.</p>:<div className="flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={()=>void call("GET")} className="rounded-xl border border-glass-border px-3 py-2 text-sm">Consultar credencial</button><button type="button" disabled={busy} onClick={()=>{if(window.confirm("Gerar uma nova chave? Qualquer chave anterior do n8n deixará de funcionar."))void call("PUT")}} className="rounded-xl bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-50">{configured?"Gerar nova chave":"Gerar chave n8n"}</button>{configured&&<button type="button" disabled={busy} onClick={()=>{if(window.confirm("Revogar a chave do n8n?"))void call("DELETE")}} className="rounded-xl border border-glass-border px-3 py-2 text-sm">Revogar chave</button>}</div>}
  {token&&<label className="block text-xs text-muted-foreground">Chave privada (exibida somente agora)<div className="mt-1 flex gap-2"><input readOnly value={token} className="min-w-0 flex-1 rounded-xl border border-glass-border bg-background/40 p-2 text-xs"/><button type="button" onClick={()=>void copy(token)} aria-label="Copiar chave" className="rounded-xl border border-glass-border p-2"><Copy size={16}/></button></div></label>}
  {notice&&<p role="status" className="text-xs text-muted-foreground">{notice}</p>}
 </section>;
}
