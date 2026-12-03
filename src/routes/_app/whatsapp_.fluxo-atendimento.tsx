import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, Bot, Clock, Image, Mic, MessageCircle, ShieldCheck, UserRound, Workflow, BookOpen, Send, History, GitBranch } from "lucide-react";
import { PageHexBadge } from "@/components/app/PageHexBadge";
export const Route=createFileRoute("/_app/whatsapp_/fluxo-atendimento")({component:Flow,head:()=>({meta:[{title:"FLUXO ATENDIMENTO | LOJAS ARUNA CENTRAL"}]})});
const node="flex min-w-0 flex-col items-center gap-2 rounded-2xl border border-glass-border bg-glass/40 p-4 text-center";
function Step({icon:Icon,title,desc}:{icon:typeof Bot;title:string;desc:string}){return <div className={node}><div className="rounded-xl border border-glass-border bg-glass/50 p-2.5 text-primary"><Icon size={22}/></div><h2 className="text-sm font-semibold">{title}</h2><p className="text-xs text-muted-foreground">{desc}</p></div>}
function Arrow(){return <div aria-hidden="true" className="flex flex-col items-center text-primary/70"><div className="h-4 w-px bg-glass-border"/><ArrowDown size={18}/></div>}
function Flow(){return <section className="space-y-5"><header className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-4"><PageHexBadge hue={150} size={26} icon={<Workflow size={23}/>}/><div><p className="text-xs uppercase tracking-widest text-muted-foreground">WhatsApp / Mapa</p><h1 className="font-display text-2xl font-semibold sm:text-3xl">FLUXO ATENDIMENTO</h1><p className="text-sm text-muted-foreground">Mapa visual da lógica de atendimento.</p></div></div><Link to="/whatsapp/bot-treinamento" className="rounded-xl border border-glass-border bg-glass/40 px-4 py-2 text-sm">BOT TREINAMENTO</Link></header>
 <div className="rounded-3xl border border-glass-border bg-glass/20 p-4 sm:p-8"><div className="mx-auto max-w-3xl space-y-1">
 <Step icon={MessageCircle} title="01 · WhatsApp" desc="Receber mensagem e identificar a conversa e o contato."/><Arrow/>
 <div className="grid grid-cols-1 gap-2 sm:grid-cols-3"><Step icon={MessageCircle} title="Texto" desc="Ler mensagem"/><Step icon={Image} title="Foto" desc="Interpretar imagem"/><Step icon={Mic} title="Áudio" desc="Transcrever e compreender"/></div><Arrow/>
 <Step icon={Clock} title="02 · Agrupar mensagens" desc="Esperar o intervalo configurado no treinamento; reiniciar a contagem a cada nova mensagem."/><Arrow/>
 <Step icon={ShieldCheck} title="03 · Verificar regras" desc="Horários, contatos excluídos e intervenção humana."/><Arrow/>
 <Step icon={BookOpen} title="04 · Consultar BOT TREINAMENTO" desc="Identidade, conhecimento, regras, exemplos e memória do atendimento. Usar apenas o nome real do contato quando disponível."/><Arrow/>
 <Step icon={Bot} title="05 · Preparar resposta" desc="Interpretar o conjunto de mensagens e elaborar uma única resposta."/><Arrow/>
 <Step icon={GitBranch} title="06 · Decisão" desc="Há informação suficiente para responder com segurança?"/><Arrow/>
 <div className="grid gap-3 sm:grid-cols-2"><div><p className="mb-2 text-center text-xs font-medium text-emerald-400">SIM</p><Step icon={Send} title="Responder pelo WhatsApp" desc="Enviar a resposta conjunta."/></div><div><p className="mb-2 text-center text-xs font-medium text-amber-400">NÃO</p><Step icon={UserRound} title="Passar para uma pessoa" desc="Pausar somente a conversa e solicitar atendimento humano."/></div></div><Arrow/>
 <Step icon={History} title="07 · Registrar histórico" desc="Registrar mensagens e resultados no WhatsApp da Central."/>
 </div><p className="mt-6 text-center text-xs text-muted-foreground">Mapa da lógica planejada. O processamento de mídia e envio dependem do executor e da conexão real. Configure tudo no BOT TREINAMENTO.</p></div>
 </section>}
