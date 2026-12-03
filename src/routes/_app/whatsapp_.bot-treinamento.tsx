import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, Bot, CheckCircle2, FileText, MessageSquare, Save, ShieldCheck, Sparkles } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { ArunaN8nWebhook } from "@/components/app/ArunaN8nWebhook";
import { ArunaWhatsAppPairing } from "@/components/app/ArunaWhatsAppPairing";
import { ArunaAttendanceQueue } from "@/components/app/ArunaAttendanceQueue";
import { ArunaTrainingFiles } from "@/components/app/ArunaTrainingFiles";
import { ArunaSiteLearning } from "@/components/app/ArunaSiteLearning";
import { ArunaBotPreferences } from "@/components/app/ArunaBotPreferences";
import { loadPreferences, type Preferences } from "@/lib/aruna-attendance";
import { PageHexBadge } from "@/components/app/PageHexBadge";

export const Route = createFileRoute("/_app/whatsapp_/bot-treinamento")({
  head: () => ({ meta: [{ title: "BOT TREINAMENTO | LOJAS ARUNA CENTRAL" }] }),
  component: BotTrainingPage,
});

const db = supabase as unknown as SupabaseClient;
const sections = [
  { key: "instructions", label: "Instruções do bot", subtitle: "Identidade, função e forma de atender.", placeholder: "Escreva as instruções que a inteligência artificial deverá seguir…", icon: Sparkles },
  { key: "knowledge", label: "Base de conhecimento", subtitle: "Informações da loja, produtos e perguntas frequentes.", placeholder: "Cadastre as informações que o bot deverá consultar…", icon: BookOpen },
  { key: "rules", label: "Regras de atendimento", subtitle: "Políticas, limites e situações de atendimento humano.", placeholder: "Defina o que o bot pode ou não fazer…", icon: ShieldCheck },
  { key: "examples", label: "Exemplos de conversas", subtitle: "Perguntas e respostas para orientar o atendimento.", placeholder: "Adicione exemplos de atendimentos e respostas esperadas…", icon: MessageSquare },
] as const;
type Field = typeof sections[number]["key"];
type Training = Record<Field, string>;
type StoredTraining = Training & { updated_at: string; preferences: Preferences | null };
const blank: Training = { instructions: "", knowledge: "", rules: "", examples: "" };

function BotTrainingPage() {
  const { user, session } = useAuth();
  const [recovering,setRecovering]=useState(false);
  const [recoveryError,setRecoveryError]=useState("");
  const organization=useQuery({queryKey:["aruna-training-org",user?.id],enabled:!!user?.id,retry:false,refetchOnWindowFocus:false,queryFn:async()=>{
    const profile=await db.from("profiles").select("default_org_id").eq("id",user!.id).maybeSingle().abortSignal(AbortSignal.timeout(8000));
    if(profile.error)throw Error("Não foi possível consultar o perfil.");
    const members=await db.from("org_members").select("org_id,role").eq("user_id",user!.id).abortSignal(AbortSignal.timeout(8000));
    if(members.error)throw Error("Não foi possível consultar a organização.");
    const allowed=(members.data??[]).filter(m=>m.role==="owner"||m.role==="admin");
    const selected=allowed.find(m=>m.org_id===profile.data?.default_org_id)??(allowed.length===1?allowed[0]:null);
    return {orgId:(selected?.org_id as string | undefined) ?? null,hasMembership:(members.data??[]).length>0};
  }});
  const orgId=organization.data?.orgId??null;
  async function recover(create:boolean){
    if(!session||recovering)return;
    setRecovering(true);setRecoveryError("");
    try{
      const res=await fetch("/api/public/aruna-training-organization",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},body:JSON.stringify({create}),signal:AbortSignal.timeout(20000)});
      const data=await res.json();if(!res.ok)throw Error(data.error||"Não foi possível recuperar a organização.");
      // Refresh the shared organization cache as well as this page. No draft can be saved before the link is recovered.
      window.location.reload();
    }catch(e){setRecoveryError(e instanceof Error?e.message:"Falha ao recuperar organização.");}finally{setRecovering(false)}
  }
  const query = useQuery({
    queryKey: ["aruna-bot-training", orgId, user?.id],
    enabled: Boolean(orgId && user?.id),
    staleTime: 30000,
    retry:false,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const [owner, admin] = await Promise.all([
        db.rpc("has_org_role", { _org_id: orgId, _role: "owner" }).abortSignal(AbortSignal.timeout(8000)),
        db.rpc("has_org_role", { _org_id: orgId, _role: "admin" }).abortSignal(AbortSignal.timeout(8000)),
      ]);
      if (owner.error || admin.error) throw new Error("Não foi possível verificar as permissões.");
      if (!owner.data && !admin.data) return { allowed: false, training: null };
      const { data, error } = await db.from("aruna_bot_training")
        .select("instructions,knowledge,rules,examples,updated_at,preferences").eq("org_id", orgId!).maybeSingle().abortSignal(AbortSignal.timeout(8000));
      if (error) throw new Error("Não foi possível carregar o treinamento.");
      return { allowed: true, training: data as StoredTraining | null };
    },
  });
  return <section className="space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-4">
        <PageHexBadge hue={150} size={26} icon={<Bot size={23}/>} aria-label="Bot treinamento"/>
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">WhatsApp / Treinamento</p>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">BOT TREINAMENTO</h1>
          <p className="mt-1 text-sm text-muted-foreground">Organize o conhecimento e as instruções do seu assistente.</p>
        </div>
      </div>
      <Link to="/whatsapp" className="inline-flex items-center gap-2 rounded-xl border border-glass-border bg-glass/40 px-3 py-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft size={16}/> WhatsApp</Link>
    </header>
    {organization.isPending && user ? <p className="text-sm text-muted-foreground">Verificando organização…</p> : null}
    {!orgId && !organization.isPending && <div role="status" className="space-y-3 rounded-2xl border border-glass-border bg-glass/40 p-4"><p className="text-sm">Nenhuma organização administrável foi localizada para esta conta. Os campos abaixo estão visíveis em modo de consulta; recupere ou prepare o vínculo para editar e salvar.</p><div className="flex flex-wrap gap-2"><button type="button" disabled={recovering} onClick={()=>void recover(false)} className="rounded-xl border border-glass-border px-3 py-2 text-sm">Recuperar vínculo</button>{organization.data?.hasMembership===false&&<button type="button" disabled={recovering} onClick={()=>{if(window.confirm("Criar uma organização exclusiva para esta conta da Aruna?"))void recover(true)}} className="rounded-xl bg-primary px-3 py-2 text-sm text-primary-foreground">Preparar organização Aruna</button>}<button type="button" onClick={()=>void organization.refetch()} className="text-sm text-primary">Tentar novamente</button></div>{recoveryError&&<p role="alert" className="text-xs text-red-400">{recoveryError}</p>}</div>}
    {orgId && query.isPending ? <p className="text-sm text-muted-foreground">Carregando dados salvos do treinamento…</p> : null}
    {orgId && query.isError ? <div role="alert" className="rounded-2xl border border-glass-border bg-glass/30 p-4 text-sm">Não foi possível carregar o treinamento salvo. O editor está em prévia para evitar sobrescrever dados. <button type="button" onClick={()=>void query.refetch()} className="text-primary">Tentar novamente</button></div>:null}
    {orgId && query.data && !query.data.allowed && <p role="alert" className="text-sm text-red-400">Esta conta não tem permissão administrativa para editar o treinamento.</p>}
    <TrainingEditor key={(orgId??"preview")+":"+(query.data?.allowed?"ready":"preview")+":"+user?.id} orgId={query.data?.allowed?orgId:null} userId={user?.id??""} initial={query.data?.allowed?query.data.training:null}/>
  </section>;
}

function TrainingEditor({ orgId, userId, initial }: { orgId: string | null; userId: string; initial: StoredTraining | null }) {
  const [draft, setDraft] = useState<Training>(() => initial ? { instructions: initial.instructions, knowledge: initial.knowledge, rules: initial.rules, examples: initial.examples } : { ...blank });
  const [saved, setSaved] = useState<Training>(draft);
  const [newInformation, setNewInformation] = useState("");
  const [preferences, setPreferences] = useState(() => loadPreferences(initial?.preferences));
  const [savedPreferences, setSavedPreferences] = useState(preferences);
  const [updatedAt, setUpdatedAt] = useState(initial?.updated_at ?? null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(()=>{const id=window.location.hash.slice(1);if(id){const el=document.getElementById(id);el?.scrollIntoView({block:"start"});}},[]);
  const client = useQueryClient();
  const dirty = sections.some(s => draft[s.key] !== saved[s.key]) || JSON.stringify(preferences) !== JSON.stringify(savedPreferences);
  const filled = sections.filter(s => draft[s.key].trim().length > 0).length;
  async function save() {
    if (!orgId || !dirty || busy) return;
    setBusy(true); setNotice(null); setFailed(false);
    const snapshot = { ...draft }; const prefs = structuredClone(preferences);
    try {
      const { data, error } = await db.from("aruna_bot_training").upsert({ org_id: orgId, ...snapshot, preferences: prefs, updated_at: new Date().toISOString() }, { onConflict: "org_id" })
        .select("instructions,knowledge,rules,examples,updated_at,preferences").single();
      if (error || !data) throw new Error("save");
      const row = data as StoredTraining;
      setSaved(snapshot); setSavedPreferences(prefs); setUpdatedAt(row.updated_at);
      client.setQueryData(["aruna-bot-training", orgId, userId], { allowed: true, training: row });
      setNotice("Treinamento salvo com sucesso.");
    } catch { setFailed(true); setNotice("Não foi possível salvar. Suas alterações continuam nesta tela."); }
    finally { setBusy(false); }
  }
  return <fieldset disabled={!orgId} className="min-w-0 space-y-6">
    <div id="conexao" className="scroll-mt-28"><ArunaWhatsAppPairing orgId={orgId}/></div>
    <ArunaN8nWebhook orgId={orgId}/>
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-glass-border bg-glass/40 p-4"><p className="text-sm text-muted-foreground">Configure o assistente aqui. O mapa de fluxo apenas apresenta a lógica.</p><Link to="/whatsapp/fluxo-atendimento" className="rounded-xl border border-glass-border px-3 py-2 text-sm text-primary">Ver mapa de atendimento</Link></div>
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-2xl border border-glass-border bg-glass/40 p-5">
        <div className="flex items-center gap-2 text-sm text-muted-foreground"><FileText size={17} className="text-primary"/> Seções preenchidas</div>
        <div className="mt-2 font-display text-3xl">{filled}<span className="text-base text-muted-foreground"> / 4</span></div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-glass-strong"><div className="h-full rounded-full bg-primary transition-all" style={{ width: (filled / 4 * 100) + "%" }}/></div>
      </div>
      <div className="rounded-2xl border border-glass-border bg-glass/40 p-5">
        <div className="flex items-center gap-2 text-sm text-muted-foreground"><CheckCircle2 size={17} className="text-primary"/> Última atualização</div>
        <div className="mt-2 text-sm font-medium">{updatedAt ? new Date(updatedAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "Ainda não salvo"}</div>
        <p className="mt-2 text-xs text-muted-foreground">{dirty ? "Existem alterações não salvas." : "Base de treinamento da organização."}</p>
      </div>
    </div>
    <section id="aprendizado" className="scroll-mt-28 space-y-3 rounded-2xl border border-glass-border bg-glass/30 p-4 sm:p-5"><h2 className="flex items-center gap-2 font-display font-semibold"><Sparkles size={20} className="text-primary"/> Treinar IA</h2><p className="text-sm text-muted-foreground">Adicione novas informações sem substituir a base existente. Salve o treinamento para aplicar ao banco de conhecimento.</p><textarea aria-label="Escreva nova informação" value={newInformation} onChange={e=>setNewInformation(e.target.value)} maxLength={30000} rows={4} placeholder="Escreva nova informação sobre produtos, atendimento, frete..." className="w-full rounded-xl border border-glass-border bg-background/40 p-3 text-sm outline-none focus:border-primary/60"/><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{(50000-draft.knowledge.length).toLocaleString("pt-BR")} caracteres disponíveis na base</span><button type="button" disabled={!newInformation.trim()||draft.knowledge.length+newInformation.trim().length+2>50000} onClick={()=>{setDraft(prev=>({...prev,knowledge:[prev.knowledge,newInformation.trim()].filter(Boolean).join("\n\n")}));setNewInformation("");setNotice(null)}} className="rounded-xl bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-50">+ Adicionar informação</button></div></section>
    <div className="grid gap-4 lg:grid-cols-2">
      {sections.map(({key,label,subtitle,placeholder,icon:Icon}) => <div id={"secao-"+key} key={key} className="scroll-mt-28 min-w-0 space-y-3 rounded-2xl border border-glass-border bg-glass/30 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="rounded-xl border border-glass-border bg-glass/50 p-2.5 text-primary"><Icon size={20}/></div>
          <div><label htmlFor={"training-"+key} className="font-display text-base font-medium">{label}</label><p className="text-xs text-muted-foreground">{subtitle}</p></div>
        </div>
        <textarea id={"training-"+key} value={draft[key]} onChange={e => {setDraft(prev => ({ ...prev, [key]: e.target.value })); setNotice(null);}} maxLength={50000} placeholder={placeholder} rows={8} className="w-full resize-y rounded-xl border border-glass-border bg-background/40 p-3 text-sm leading-relaxed outline-none focus:border-primary/60"/>
        <p className="text-right text-xs text-muted-foreground">{draft[key].length.toLocaleString("pt-BR")} / 50.000 caracteres</p>
      </div>)}
    </div>
    <div id="site" className="scroll-mt-28">{orgId ? <ArunaSiteLearning orgId={orgId} website={preferences.website} scope={preferences.websiteScope} onWebsite={website=>setPreferences(p=>({...p,website}))} onScope={websiteScope=>setPreferences(p=>({...p,websiteScope}))} onAdd={content=>{if(draft.knowledge.length+content.length+2>50000)return false;setDraft(prev=>({...prev,knowledge:[prev.knowledge,content].filter(Boolean).join("\n\n")}));return true;}}/> : <div className="rounded-2xl border border-glass-border bg-glass/30 p-4"><h2 className="font-semibold">Aprender do site</h2><p className="text-xs text-muted-foreground">Vincule a organização para iniciar a leitura.</p></div>}</div>
    <div id="arquivos" className="scroll-mt-28">{orgId?<ArunaTrainingFiles orgId={orgId}/>:<div className="rounded-2xl border border-glass-border bg-glass/30 p-4"><h2 className="font-semibold">Arquivos</h2><p className="text-xs text-muted-foreground">Vincule a organização para enviar arquivos.</p></div>}</div>
    <ArunaBotPreferences value={preferences} onChange={setPreferences}/>
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-glass-border bg-glass/40 p-4">
      <p className="max-w-xl text-xs text-muted-foreground">O conteúdo é salvo na Central. Nenhuma mensagem é enviada e o bot não é ativado por esta tela.</p>
      <button type="button" disabled={!orgId || !dirty || busy} onClick={() => void save()} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-50"><Save size={16}/>{busy ? "Salvando…" : "Salvar treinamento"}</button>
      {notice && <p role={failed ? "alert" : "status"} className={"w-full text-sm " + (failed ? "text-red-400" : "text-emerald-400")}>{notice}</p>}
    </div>
    <div id="fila" className="scroll-mt-28">{orgId?<ArunaAttendanceQueue orgId={orgId}/>:<div className="rounded-2xl border border-glass-border bg-glass/30 p-4"><h2 className="font-semibold">Fila de atendimento</h2><p className="text-xs text-muted-foreground">Vincule a organização para consultar mensagens.</p></div>}</div>
  </fieldset>;
}
