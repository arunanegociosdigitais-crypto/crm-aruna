import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useId, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, Bot, MessageCircle, RefreshCw, Search, ShoppingBag, TriangleAlert, Workflow, Users, ShoppingCart } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useOrgId } from "@/hooks/use-org";
import { useAuth } from "@/contexts/AuthContext";
import { eventKinds, labels, type ArunaEvent } from "@/lib/aruna-whatsapp";

export const Route = createFileRoute("/_app/whatsapp")({
  head: () => ({ meta: [{ title: "WhatsApp | LOJAS ARUNA CENTRAL" }] }),
  component: WhatsAppCentral,
});
const date = (v: string) => new Date(v).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
const title = (e: ArunaEvent) => labels[e.kind] ?? e.kind;
function WhatsAppCentral() {
  const orgId = useOrgId();
  const { user } = useAuth();
  const userId = user?.id;
  const queryClient = useQueryClient();
  const channelId = useId();
  const [liveScope, setLiveScope] = useState<string | null>(null);
  const scope = userId && orgId ? `${userId}:${orgId}` : null;
  const live = !!scope && liveScope === scope;

  useEffect(() => {
    if (!orgId || !userId || !scope) return;
    let active = true;
    const refresh = () => {
      if (active) void queryClient.invalidateQueries({ queryKey: ["aruna-whatsapp-events", userId, orgId] });
    };
    const channel = supabase.channel(`aruna-whatsapp:${scope}:${channelId}`)
      .on("postgres_changes", {
        event: "INSERT", schema: "public", table: "aruna_whatsapp_events", filter: `org_id=eq.${orgId}`,
      }, refresh)
      .subscribe((status) => {
        if (!active) return;
        setLiveScope(status === "SUBSCRIBED" ? scope : null);
        if (status === "SUBSCRIBED") refresh();
      });
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [orgId, userId, scope, channelId, queryClient]);
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState("all");
  const [contact, setContact] = useState<string | null>(null);
  const [limit, setLimit] = useState(100);
  const query = useQuery({
    queryKey: ["aruna-whatsapp-events", userId, orgId, limit],
    enabled: !!scope, refetchInterval: live ? 30000 : 5000, refetchOnWindowFocus: true,
    queryFn: async () => {
      const db = supabase as unknown as SupabaseClient;
      const { data, error } = await db.from("aruna_whatsapp_events").select("event_id,kind,occurred_at,received_at,conversation_id,contact_name,phone,text,execution_id,status,details").eq("org_id", orgId!).order("received_at", { ascending: false }).order("event_id", { ascending: false }).limit(limit);
      if (error) throw new Error(error.message);
      return (data ?? []) as ArunaEvent[];
    },
  });
  const rows = query.data ?? [];
  const contacts = useMemo(() => {
    const map = new Map<string, ArunaEvent>();
    for (const e of rows) { const id = e.conversation_id || e.phone; if (id && !map.has(id)) map.set(id, e); }
    return [...map.entries()];
  }, [rows]);
  const visible = rows.filter(e => {
    if (contact && (e.conversation_id || e.phone) !== contact) return false;
    if (kind !== "all" && e.kind !== kind) return false;
    const q = search.trim().toLowerCase();
    return !q || [e.contact_name, e.phone, e.text, e.execution_id, title(e), e.status, JSON.stringify(e.details)].some(v => v?.toLowerCase().includes(q));
  });
  const currentStage = contact
    ? rows.find(e => (e.conversation_id || e.phone) === contact && [
        "lead.qualified", "quote.ready", "payment.link_created", "order.paid",
        "appointment.scheduled", "support.opened", "cart.recovery",
      ].includes(e.kind))
    : undefined;
  const metrics = [
    { label: "Conversas", value: contacts.length, icon: Users },
    { label: "Mensagens", value: rows.filter(e => e.kind === "message.received" || e.kind === "message.sent").length, icon: MessageCircle },
    { label: "Atividades IA", value: rows.filter(e => e.kind.startsWith("ai.")).length, icon: Bot },
    { label: "Pedidos pagos", value: rows.filter(e => e.kind === "order.paid").length, icon: ShoppingBag },
    { label: "Recuperações", value: rows.filter(e => e.kind === "cart.recovery").length, icon: ShoppingCart },
    { label: "Erros", value: rows.filter(e => e.kind === "workflow.error").length, icon: TriangleAlert },
  ];
  return <section className="space-y-5">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div><div className="flex items-center gap-2 text-xs tracking-widest text-emerald-400"><MessageCircle size={18} /> LOJAS ARUNA CENTRAL</div><h1 className="mt-2 font-display text-3xl font-semibold">WhatsApp</h1><p className="mt-1 text-sm text-muted-foreground">Conversas, IA e automações do n8n em um só lugar.</p></div>
      <button onClick={() => void query.refetch()} disabled={!scope || query.isFetching} className="flex items-center gap-2 rounded-xl border border-glass-border bg-glass/50 px-4 py-2 text-sm disabled:opacity-50"><RefreshCw size={16} className={query.isFetching ? "animate-spin" : ""} /> Atualizar</button>
    </header>
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-glass-border bg-glass/30 p-3 text-xs text-muted-foreground"><Activity size={16} className={query.isError ? "text-red-400" : "text-emerald-400"} />{!scope ? "Carregando organização..." : query.isError ? "Banco indisponível ou acesso negado." : query.isPending ? "Consultando eventos..." : rows.length ? "Último evento: " + date(rows[0].received_at) : "Nenhum evento recebido. Configure o fluxo n8n."}<span className="ml-auto">{live && !query.isError ? "Ao vivo" : "Consulta automática a cada 5 s"}</span></div>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">{metrics.map(({ label, value, icon: Icon }) => <div key={label} className="rounded-2xl border border-glass-border bg-glass/40 p-4"><Icon size={20} className="text-emerald-400" /><div className="mt-3 text-2xl font-semibold">{query.isError || query.isPending ? "—" : value}</div><div className="text-xs text-muted-foreground">{label}</div></div>)}</div>
    <p className="text-xs text-muted-foreground">Indicadores dos {rows.length} eventos carregados, não do histórico inteiro.</p>
    <div className="grid min-w-0 gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="rounded-2xl border border-glass-border bg-glass/30 p-3"><h2 className="mb-3 flex items-center gap-2 px-2 font-semibold"><Users size={17} /> Conversas</h2><button className={"w-full rounded-lg px-3 py-2 text-left text-sm " + (!contact ? "bg-glass-strong" : "text-muted-foreground")} onClick={() => setContact(null)}>Todas as atividades</button><div className="max-h-[480px] overflow-y-auto">{contacts.map(([id,e]) => <button key={id} onClick={() => setContact(id)} className={"mt-1 w-full rounded-lg px-3 py-2 text-left text-sm " + (contact === id ? "bg-glass-strong" : "hover:bg-glass/60")}><div className="truncate font-medium">{e.contact_name || e.phone || id}</div><div className="truncate text-xs text-muted-foreground">{e.text || title(e)}</div></button>)}{!contacts.length && <p className="p-3 text-xs text-muted-foreground">Nenhuma conversa disponível.</p>}</div></aside>
      <div className="min-w-0 rounded-2xl border border-glass-border bg-glass/30 p-4">
        <div className="mb-4 flex flex-wrap items-center gap-2"><h2 className="flex-1 font-semibold">{contact ? "Histórico da conversa" : "Histórico de atividades"}</h2><label className="flex items-center gap-2 rounded-lg border border-glass-border px-3 py-2 text-sm"><Search size={15}/><input aria-label="Pesquisar atividades" className="w-36 bg-transparent outline-none" placeholder="Pesquisar..." value={search} onChange={e => setSearch(e.target.value)}/></label><select aria-label="Filtrar atividade" className="max-w-full rounded-lg border border-glass-border bg-background px-2 py-2 text-sm" value={kind} onChange={e => setKind(e.target.value)}><option value="all">Todos os tipos</option>{eventKinds.map(k => <option key={k} value={k}>{labels[k]}</option>)}</select></div>
        {currentStage && <p className="mb-3 text-xs text-muted-foreground">Última etapa registrada: <strong className="text-foreground">{title(currentStage)}</strong></p>}
        {query.isError && <p role="alert" className="rounded-xl border border-red-500/30 p-4 text-sm text-red-400">Falha ao carregar dados. Verifique a configuração da integração e as permissões.</p>}
        {!query.isError && !visible.length && <div className="py-16 text-center text-muted-foreground"><Workflow className="mx-auto mb-3" size={28}/><p className="text-sm">{query.isPending ? "Carregando..." : "Nenhuma atividade encontrada."}</p></div>}
        <div className="space-y-2">{visible.map(e => <article key={e.event_id} className="rounded-xl border border-glass-border bg-glass/30 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><span className={"text-sm font-semibold " + (e.kind === "workflow.error" ? "text-red-400" : "text-emerald-400")}>{title(e)}</span><time className="text-xs text-muted-foreground" dateTime={e.occurred_at}>{date(e.occurred_at)}</time></div><div className="mt-1 break-all text-xs text-muted-foreground">{[e.contact_name,e.phone,e.status,e.execution_id && "Execução " + e.execution_id].filter(Boolean).join(" · ")}</div>{e.text && <p className="mt-2 whitespace-pre-wrap break-words text-sm">{e.text}</p>}{Object.keys(e.details ?? {}).length > 0 && <details className="mt-2 text-xs text-muted-foreground"><summary className="cursor-pointer">Detalhes</summary><dl className="mt-2 space-y-1">{Object.entries(e.details).map(([k,v]) => <div key={k} className="break-all"><dt className="inline font-semibold">{k}: </dt><dd className="inline">{String(v ?? "—")}</dd></div>)}</dl></details>}</article>)}</div>
        {rows.length === limit && limit < 1000 && <button className="mt-4 rounded-lg border border-glass-border px-3 py-2 text-sm" onClick={() => setLimit(n => Math.min(1000,n+100))}>Carregar mais eventos</button>}
      </div>
    </div>
  </section>;
}
