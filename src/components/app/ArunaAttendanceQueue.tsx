import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useOrgId } from "@/hooks/use-org";
import { loadPreferences, contactGreeting } from "@/lib/aruna-attendance";
const db=supabase as unknown as SupabaseClient;
type Queue={conversation_id:string;contact_name:string|null;phone:string|null;last_message_at:string;ready_at:string;message_count:number;paused_until:string|null};
export function ArunaAttendanceQueue(){
 const orgId=useOrgId();const [now,setNow]=useState(Date.now);
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer)},[]);
 const q=useQuery({queryKey:["aruna-attendance",orgId],enabled:!!orgId,refetchInterval:5000,queryFn:async()=>{
 const [p,b]=await Promise.all([db.from("aruna_bot_training").select("preferences").eq("org_id",orgId!).maybeSingle(),db.from("aruna_attendance_queue").select("*").eq("org_id",orgId!).order("last_message_at",{ascending:false}).limit(100)]);
 if(p.error||b.error)throw Error("Falha ao consultar fluxo");return {preferences:loadPreferences(p.data?.preferences),rows:(b.data??[]) as Queue[]};}});
 const rows=q.data?.rows??[];const p=q.data?.preferences;
 return <div className="rounded-2xl border border-glass-border bg-glass/30 p-4"><h2 className="font-display font-semibold">Fila de atendimento</h2><p className="mb-3 text-xs text-muted-foreground">Mensagens agrupadas por conversa. Ainda não há executor de respostas.</p>{q.isError?<p role="alert" className="text-sm text-red-400">Não foi possível consultar a fila.</p>:q.isPending?<p className="text-sm text-muted-foreground">Carregando…</p>:!rows.length?<p className="py-6 text-center text-sm text-muted-foreground">Nenhuma conversa na fila.</p>:rows.map(r=>{const paused=r.paused_until&&Date.parse(r.paused_until)>now;const remaining=Math.max(0,Math.ceil((Date.parse(r.ready_at)-now)/1000));return <div key={r.conversation_id} className="mb-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-glass-border p-3"><div><p className="font-medium text-sm">{contactGreeting(r.contact_name,p?.callName??false)||r.phone||r.conversation_id}</p><p className="text-xs text-muted-foreground">{r.message_count} mensagem(ns) registrada(s)</p></div><span className="text-xs text-primary">{paused?"Atendimento humano":remaining?"Aguardando "+Math.floor(remaining/60)+"m "+remaining%60+"s":"Janela encerrada — aguardando executor"}</span></div>})}</div>;
}
