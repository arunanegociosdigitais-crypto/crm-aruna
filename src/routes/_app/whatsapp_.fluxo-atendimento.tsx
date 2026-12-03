import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Bot, Clock, Image, Mic, MessageCircle, Workflow } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useOrgId } from "@/hooks/use-org";
import { PageHexBadge } from "@/components/app/PageHexBadge";
import { loadPreferences, contactGreeting } from "@/lib/aruna-attendance";
import { ArunaWhatsAppPairing } from "@/components/app/ArunaWhatsAppPairing";
export const Route=createFileRoute("/_app/whatsapp_/fluxo-atendimento")({component:Flow,head:()=>({meta:[{title:"FLUXO ATENDIMENTO | LOJAS ARUNA CENTRAL"}]})});
const db=supabase as unknown as SupabaseClient;
type Queue={conversation_id:string;contact_name:string|null;phone:string|null;last_message_at:string;ready_at:string;message_count:number;paused_until:string|null};
function Flow(){
 const orgId=useOrgId();const [now,setNow]=useState(Date.now);
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer)},[]);
 const q=useQuery({queryKey:["aruna-attendance",orgId],enabled:!!orgId,refetchInterval:5000,queryFn:async()=>{
 const [p,b]=await Promise.all([db.from("aruna_bot_training").select("preferences").eq("org_id",orgId!).maybeSingle(),db.from("aruna_attendance_queue").select("*").eq("org_id",orgId!).order("last_message_at",{ascending:false}).limit(100)]);
 if(p.error||b.error)throw Error("Falha ao consultar fluxo");return {preferences:loadPreferences(p.data?.preferences),rows:(b.data??[]) as Queue[]};}});
 const rows=q.data?.rows??[];const p=q.data?.preferences;
 return <section className="space-y-5"><header className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-4"><PageHexBadge hue={150} size={26} icon={<Workflow size={23}/>}/><div><p className="text-xs uppercase tracking-widest text-muted-foreground">WhatsApp / Automação</p><h1 className="font-display text-2xl font-semibold sm:text-3xl">FLUXO ATENDIMENTO</h1><p className="text-sm text-muted-foreground">Fila de mensagens e regras do treinamento.</p></div></div><Link to="/whatsapp/bot-treinamento" className="rounded-xl border border-glass-border bg-glass/40 px-4 py-2 text-sm">BOT TREINAMENTO</Link></header>
 <ArunaWhatsAppPairing/>
 <div className="grid gap-3 sm:grid-cols-3">{[{icon:MessageCircle,label:"WhatsApp",text:"Receber e registrar mensagens"},{icon:Clock,label:"Agrupamento",text:p? p.waitMinutes+" min após a última mensagem":"Carregando preferência"},{icon:Bot,label:"Treinamento",text:"Consultar instruções e preparar resposta"}].map(({icon:Icon,label,text})=><div key={label} className="rounded-2xl border border-glass-border bg-glass/40 p-4"><Icon className="text-primary" size={22}/><h2 className="mt-2 font-semibold">{label}</h2><p className="text-xs text-muted-foreground">{text}</p></div>)}</div>
 <div className="flex flex-wrap gap-3 rounded-2xl border border-glass-border bg-glass/30 p-4 text-sm"><MessageCircle size={18}/> Texto <Image size={18}/> Foto <Mic size={18}/> Áudio <span className="text-xs text-muted-foreground">Fila inicial; interpretação multimodal e envio automático ainda não ativados.</span></div>
 <div className="rounded-2xl border border-glass-border bg-glass/30 p-4"><h2 className="font-display font-semibold">Fila de atendimento</h2><p className="mb-3 text-xs text-muted-foreground">Mensagens agrupadas por conversa. Ainda não há executor de respostas.</p>{q.isError?<p role="alert" className="text-sm text-red-400">Não foi possível consultar a fila.</p>:q.isPending?<p className="text-sm text-muted-foreground">Carregando…</p>:!rows.length?<p className="py-6 text-center text-sm text-muted-foreground">Nenhuma conversa na fila.</p>:rows.map(r=>{const paused=r.paused_until&&Date.parse(r.paused_until)>now;const remaining=Math.max(0,Math.ceil((Date.parse(r.ready_at)-now)/1000));return <div key={r.conversation_id} className="mb-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-glass-border p-3"><div><p className="font-medium text-sm">{contactGreeting(r.contact_name,p?.callName??false)||r.phone||r.conversation_id}</p><p className="text-xs text-muted-foreground">{r.message_count} mensagem(ns) registrada(s)</p></div><span className="text-xs text-primary">{paused?"Atendimento humano":remaining?"Aguardando "+Math.floor(remaining/60)+"m "+remaining%60+"s":"Janela encerrada — aguardando executor"}</span></div>})}</div><Link to="/whatsapp" className="text-sm text-primary">Voltar ao WhatsApp</Link></section>
}
