import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, Bot, CheckCircle2, FileText, MessageSquare, Save, ShieldCheck, Sparkles } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useOrgId } from "@/hooks/use-org";
import { useAuth } from "@/contexts/AuthContext";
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
  const orgId = useOrgId();
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ["aruna-bot-training", orgId, user?.id],
    enabled: Boolean(orgId && user?.id),
    staleTime: 30000,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const [owner, admin] = await Promise.all([
        db.rpc("has_org_role", { _org_id: orgId, _role: "owner" }),
        db.rpc("has_org_role", { _org_id: orgId, _role: "admin" }),
      ]);
      if (owner.error || admin.error) throw new Error("Não foi possível verificar as permissões.");
      if (!owner.data && !admin.data) return { allowed: false, training: null };
      const { data, error } = await db.from("aruna_bot_training")
        .select("instructions,knowledge,rules,examples,updated_at,preferences").eq("org_id", orgId!).maybeSingle();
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
    {!orgId || query.isPending ? <div className="rounded-2xl border border-glass-border bg-glass/30 p-6 text-sm text-muted-foreground">Carregando organização e treinamento…</div>
      : query.isError ? <div role="alert" className="rounded-2xl border border-glass-border bg-glass/30 p-6 text-sm"><p>Não foi possível carregar o treinamento.</p><button type="button" onClick={() => void query.refetch()} className="mt-3 text-primary">Tentar novamente</button></div>
      : query.data?.allowed ? <TrainingEditor key={orgId + ":" + user?.id} orgId={orgId} userId={user!.id} initial={query.data.training}/>
      : <div className="rounded-2xl border border-glass-border bg-glass/30 p-6 text-sm text-muted-foreground">A edição do treinamento é restrita aos administradores e proprietários da organização.</div>}
  </section>;
}

function TrainingEditor({ orgId, userId, initial }: { orgId: string; userId: string; initial: StoredTraining | null }) {
  const [draft, setDraft] = useState<Training>(() => initial ? { instructions: initial.instructions, knowledge: initial.knowledge, rules: initial.rules, examples: initial.examples } : { ...blank });
  const [saved, setSaved] = useState<Training>(draft);
  const [newInformation, setNewInformation] = useState("");
  const [preferences, setPreferences] = useState(() => loadPreferences(initial?.preferences));
  const [savedPreferences, setSavedPreferences] = useState(preferences);
  const [updatedAt, setUpdatedAt] = useState(initial?.updated_at ?? null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const client = useQueryClient();
  const dirty = sections.some(s => draft[s.key] !== saved[s.key]) || JSON.stringify(preferences) !== JSON.stringify(savedPreferences);
  const filled = sections.filter(s => draft[s.key].trim().length > 0).length;
  async function save() {
    if (!dirty || busy) return;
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
  return <>
    <ArunaWhatsAppPairing/>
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
    <section className="space-y-3 rounded-2xl border border-glass-border bg-glass/30 p-4 sm:p-5"><h2 className="flex items-center gap-2 font-display font-semibold"><Sparkles size={20} className="text-primary"/> Treinar IA</h2><p className="text-sm text-muted-foreground">Adicione novas informações sem substituir a base existente. Salve o treinamento para aplicar ao banco de conhecimento.</p><textarea aria-label="Escreva nova informação" value={newInformation} onChange={e=>setNewInformation(e.target.value)} maxLength={30000} rows={4} placeholder="Escreva nova informação sobre produtos, atendimento, frete..." className="w-full rounded-xl border border-glass-border bg-background/40 p-3 text-sm outline-none focus:border-primary/60"/><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{(50000-draft.knowledge.length).toLocaleString("pt-BR")} caracteres disponíveis na base</span><button type="button" disabled={!newInformation.trim()||draft.knowledge.length+newInformation.trim().length+2>50000} onClick={()=>{setDraft(prev=>({...prev,knowledge:[prev.knowledge,newInformation.trim()].filter(Boolean).join("\n\n")}));setNewInformation("");setNotice(null)}} className="rounded-xl bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-50">+ Adicionar informação</button></div></section>
    <div className="grid gap-4 lg:grid-cols-2">
      {sections.map(({key,label,subtitle,placeholder,icon:Icon}) => <div key={key} className="min-w-0 space-y-3 rounded-2xl border border-glass-border bg-glass/30 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="rounded-xl border border-glass-border bg-glass/50 p-2.5 text-primary"><Icon size={20}/></div>
          <div><label htmlFor={"training-"+key} className="font-display text-base font-medium">{label}</label><p className="text-xs text-muted-foreground">{subtitle}</p></div>
        </div>
        <textarea id={"training-"+key} value={draft[key]} onChange={e => {setDraft(prev => ({ ...prev, [key]: e.target.value })); setNotice(null);}} maxLength={50000} placeholder={placeholder} rows={8} className="w-full resize-y rounded-xl border border-glass-border bg-background/40 p-3 text-sm leading-relaxed outline-none focus:border-primary/60"/>
        <p className="text-right text-xs text-muted-foreground">{draft[key].length.toLocaleString("pt-BR")} / 50.000 caracteres</p>
      </div>)}
    </div>
    <ArunaSiteLearning orgId={orgId} website={preferences.website} scope={preferences.websiteScope} onWebsite={website=>setPreferences(p=>({...p,website}))} onScope={websiteScope=>setPreferences(p=>({...p,websiteScope}))} onAdd={content=>{if(draft.knowledge.length+content.length+2>50000)return false;setDraft(prev=>({...prev,knowledge:[prev.knowledge,content].filter(Boolean).join("\n\n")}));return true;}}/>
    <ArunaTrainingFiles orgId={orgId}/>
    <ArunaBotPreferences value={preferences} onChange={setPreferences}/>
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-glass-border bg-glass/40 p-4">
      <p className="max-w-xl text-xs text-muted-foreground">O conteúdo é salvo na Central. Nenhuma mensagem é enviada e o bot não é ativado por esta tela.</p>
      <button type="button" disabled={!dirty || busy} onClick={() => void save()} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:opacity-50"><Save size={16}/>{busy ? "Salvando…" : "Salvar treinamento"}</button>
      {notice && <p role={failed ? "alert" : "status"} className={"w-full text-sm " + (failed ? "text-red-400" : "text-emerald-400")}>{notice}</p>}
    </div>
    <ArunaAttendanceQueue/>
  </>;
}
