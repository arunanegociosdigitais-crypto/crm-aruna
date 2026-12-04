import { useEffect,useState } from "react";
import { useQuery,useQueryClient } from "@tanstack/react-query";
import { Activity, Clock, GitBranch, History, Radio } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
const db=supabase as unknown as SupabaseClient;
const dt=(v:string)=>new Date(v).toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo"});
const labels:Record<string,string>={pending:"Pendente",qualified:"Qualificado",disqualified:"Não qualificado",lead:"Novo contato",mql:"MQL",sql:"SQL",opp:"Oportunidade",won:"Ganho",qualifying:"Em qualificação",heartbeat:"Sinal do servidor"};
const label=(v:string)=>labels[v]??v;
type Event={event_id:string;event_type:string;lead_id:string;occurred_at:string;received_at:string;stage:string;stage_version:number;applied:boolean};
type Lead={lead_id:string;stage:string;stage_version:number;qualification:string;last_event_id:string;last_event_type:string;received_at:string;occurred_at:string};
const signalTypes=["heartbeat","workflow.heartbeat","connection.heartbeat","signal"];
export function ArunaN8nLivePanel(){
 const {user}=useAuth();const uid=user?.id;const qc=useQueryClient();const [now,setNow]=useState(Date.now);const [selected,setSelected]=useState("");
 const key=["aruna-workflow-live",uid];
 const query=useQuery({queryKey:key,enabled:!!uid,refetchInterval:5000,refetchOnWindowFocus:true,queryFn:async()=>{
  const [events,leads]=await Promise.all([db.from("aruna_workflow_events").select("event_id,event_type,lead_id,occurred_at,received_at,stage,stage_version,applied").eq("owner_id",uid!).order("received_at",{ascending:false}).limit(100),db.from("aruna_workflow_leads").select("lead_id,stage,stage_version,qualification,last_event_id,last_event_type,received_at,occurred_at").eq("owner_id",uid!).order("received_at",{ascending:false}).limit(100)]);
  if(events.error||leads.error)throw Error("Falha ao consultar eventos.");return {events:(events.data??[]) as Event[],leads:(leads.data??[]) as Lead[]};
 }});
 useEffect(()=>{const t=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(t)},[]);
 useEffect(()=>{if(!uid)return;const refresh=()=>void qc.invalidateQueries({queryKey:["aruna-workflow-live",uid]});
 const ch=db.channel("aruna-workflow:"+uid).on("postgres_changes",{event:"*",schema:"public",table:"aruna_workflow_events",filter:"owner_id=eq."+uid},refresh).on("postgres_changes",{event:"*",schema:"public",table:"aruna_workflow_leads",filter:"owner_id=eq."+uid},refresh).subscribe(status=>{if(status==="SUBSCRIBED")refresh();});return()=>{void db.removeChannel(ch)};},[uid,qc]);
 const events=query.data?.events??[],leads=query.data?.leads??[],latest=events[0];
 const recent=!!latest&&now-Date.parse(latest.received_at)<=180000;
 const lead=leads.find(l=>l.lead_id===selected)??leads[0];
 return <section className="space-y-4 rounded-2xl border border-glass-border bg-glass/30 p-4 sm:p-5" id="n8n-live">
 <header className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="flex items-center gap-2 font-display text-lg font-semibold"><Radio size={20} className="text-primary"/> Servidor n8n · Atendimento</h2><p className="text-xs text-muted-foreground">Monitoramento de eventos do workflow do celular. Sem conversas ou dados pessoais.</p></div><span className={"rounded-full border border-glass-border px-3 py-1 text-xs "+(query.isError?"text-amber-400":recent?"text-emerald-400":"text-amber-400")}>{query.isError?"Consulta indisponível":query.isPending?"Consultando":recent?"Sinal recente":"Sem sinal recente"}</span></header>
 <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[{i:Activity,t:"Último sinal recebido",v:latest?dt(latest.received_at):"Nenhum sinal"},{i:GitBranch,t:"Etapa do funil",v:lead?label(lead.stage):"—"},{i:Clock,t:"Resultado da qualificação",v:lead?label(lead.qualification):"—"},{i:History,t:"Último evento",v:latest?latest.event_type:"—"}].map(({i:Icon,t,v})=><div key={t} className="min-w-0 rounded-xl border border-glass-border bg-glass/40 p-3"><Icon size={16} className="text-primary"/><p className="mt-2 text-xs text-muted-foreground">{t}</p><p className="break-words text-sm font-semibold">{v}</p></div>)}</div>
 <p className="text-xs text-muted-foreground">Sem sinal novo por mais de 3 minutos: sem sinal recente. Isso não significa que o atendimento foi desligado.</p>
 {query.isError&&<p role="alert" className="text-sm text-amber-400">Não foi possível consultar o servidor. A consulta será repetida automaticamente.</p>}
 {leads.length>0&&<label className="block text-sm">Lead monitorado<select className="ml-2 max-w-full rounded-lg border border-glass-border bg-background px-2 py-1" value={lead?.lead_id??""} onChange={e=>setSelected(e.target.value)}>{leads.map(l=><option key={l.lead_id} value={l.lead_id}>{l.lead_id}</option>)}</select><span className="ml-2 text-xs text-muted-foreground">Versão {lead?.stage_version}</span></label>}
 <h3 className="text-sm font-semibold">Histórico de eventos (100 mais recentes)</h3><div className="max-h-80 space-y-2 overflow-auto">{events.map(e=><article key={e.event_id} className="rounded-xl border border-glass-border p-3 text-xs"><div className="flex flex-wrap justify-between gap-2"><strong>{e.event_type}</strong><time>{dt(e.received_at)}</time></div><p className="mt-1 break-all text-muted-foreground">{e.lead_id} · {e.event_id} · {label(e.stage)} · v{e.stage_version}</p><p className="text-muted-foreground">{signalTypes.includes(e.event_type)?"Sinal recebido":e.applied?"Etapa/qualificação aplicada":"Registrado sem alterar etapa mais nova"} · Ocorrido: {dt(e.occurred_at)}</p></article>)}{!events.length&&!query.isPending&&<p className="text-xs text-muted-foreground">Nenhum evento recebido.</p>}</div>
 </section>;
}
