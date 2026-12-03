import { useState } from "react";
import { QrCode, Smartphone, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useOrgId } from "@/hooks/use-org";
export function ArunaWhatsAppPairing(){
 const orgId=useOrgId();const [number,setNumber]=useState("");const [busy,setBusy]=useState(false);const [notice,setNotice]=useState("");const [qr,setQr]=useState("");const [code,setCode]=useState("");
 async function request(mode:"qr"|"number"|"status"){
  setBusy(true);setNotice("");if(mode!=="status"){setQr("");setCode("");}
  try{const {data:{session}}=await supabase.auth.getSession();if(!session||!orgId)throw Error("Entre na sua organização.");
  const res=await fetch("/api/public/aruna-whatsapp-pairing",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},body:JSON.stringify({orgId,mode,number:number.replace(/\D/g,"")})});
  const data=await res.json();if(!res.ok)throw Error(data.error||"Falha na conexão");
  if(mode==="status"){if(data.connected){setQr("");setCode("");}setNotice(data.connected?"WhatsApp conectado.":"WhatsApp não conectado.");}
  else{setQr(data.qr||"");setCode(data.code||"");setNotice(data.connected?"WhatsApp conectado.":data.qr||data.code?"Abra Aparelhos conectados no WhatsApp e siga as instruções.":"Código ainda não disponível. Tente novamente.");}
  }catch(e){setNotice(e instanceof Error?e.message:"Falha na conexão");}finally{setBusy(false)}
 }
 return <section className="space-y-3 rounded-2xl border border-glass-border bg-glass/30 p-4 sm:p-5"><h2 className="flex items-center gap-2 font-display font-semibold"><Smartphone size={20} className="text-primary"/> Vincular WhatsApp</h2><div className="grid gap-3 sm:grid-cols-2"><div className="space-y-2 rounded-xl border border-glass-border p-3"><label className="block text-sm">Número com DDI<input className="mt-1 w-full rounded-lg border border-glass-border bg-background/40 p-2" type="tel" placeholder="+55 (31) 99999-9999" value={number} onChange={e=>setNumber(e.target.value)}/></label><button disabled={busy||!orgId||number.replace(/\D/g,"").length<10} onClick={()=>void request("number")} className="rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-50">Obter código</button></div><div className="space-y-2 rounded-xl border border-glass-border p-3"><QrCode size={25} className="text-primary"/><p className="text-sm">Conectar com QR Code</p><button disabled={busy||!orgId} onClick={()=>void request("qr")} className="rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground disabled:opacity-50">Gerar QR Code</button></div></div>{qr&&<img src={qr} alt="QR Code de vinculação do WhatsApp" className="mx-auto w-48 rounded-xl bg-white p-2"/>}{code&&<p className="text-center text-xl font-semibold tracking-widest">{code}</p>}<button disabled={busy||!orgId} onClick={()=>void request("status")} className="flex items-center gap-2 text-sm text-primary"><RefreshCw size={15}/> Consultar conexão</button>{notice&&<p role="status" className="text-sm text-muted-foreground">{notice}</p>}</section>;
}
