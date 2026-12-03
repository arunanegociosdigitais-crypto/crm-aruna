import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useOrgId } from "@/hooks/use-org";
import { useServerFn } from "@tanstack/react-start";
import { instantiateTemplate } from "@/lib/templates.functions";
import { GlassPanel } from "@/components/ui-custom/GlassPanel";
import {
  IconTemplate,
  IconCampaign,
  IconAudience,
  IconImport,
  IconUtm,
  IconArrowRight,
} from "@/components/ui-custom/CustomIcon";
import { PageHexBadge } from "@/components/app/PageHexBadge";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/templates")({
  component: TemplatesPage,
});

type Template = {
  slug: string;
  name: string;
  description: string;
  channel: string;
  goal: string;
  Icon: typeof IconCampaign;
  tags: string[];
};

const TEMPLATES: Template[] = [
  {
    slug: "product-launch",
    name: "Lançamento de produto",
    description: "Lançamento de várias semanas com divulgação, estreia e acompanhamento. Inclui nomes, público, UTMs e checklist.",
    channel: "paid-social",
    goal: "Aumente os cadastros e pedidos de demonstração do novo produto.",
    Icon: IconCampaign,
    tags: ["launch", "paid-social", "email"],
  },
  {
    slug: "webinar",
    name: "Webinar",
    description: "Divulgação → inscrição → transmissão → gravação. Inclui importação de convidados e acompanhamento pós-evento.",
    channel: "email",
    goal: "Maximize as inscrições qualificadas e a participação no evento.",
    Icon: IconAudience,
    tags: ["event", "email", "linkedin"],
  },
  {
    slug: "newsletter",
    name: "Envio de newsletter",
    description: "Modelo de envio recorrente com filtros de público, UTMs e testes de assunto.",
    channel: "email",
    goal: "Aumente a taxa de abertura e de cliques no próximo envio.",
    Icon: IconImport,
    tags: ["recurring", "email"],
  },
  {
    slug: "paid-acquisition",
    name: "Aquisição paga",
    description: "Campanha paga contínua com rotação semanal de criativos, UTMs e orçamento por canal.",
    channel: "paid-search",
    goal: "Conquiste clientes com baixo CPA em pesquisa paga e redes sociais.",
    Icon: IconUtm,
    tags: ["paid-search", "paid-social", "always-on"],
  },
];

function TemplatesPage() {
  const orgId = useOrgId();
  const { user } = useAuth();
  const nav = useNavigate();
  const instantiate = useServerFn(instantiateTemplate);
  const [creating, setCreating] = useState<string | null>(null);

  const useTemplate = async (t: Template) => {
    if (!orgId || !user) return;
    setCreating(t.slug);
    try {
      const res = await instantiate({ data: { slug: t.slug } });
      toast.success(`${t.name} loaded — workspace, checklist, and KPI seeded`);
      nav({ to: "/campaigns/$id", params: { id: res.id } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível criar a campanha");
    } finally {
      setCreating(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-start gap-4">
        <PageHexBadge hue={88} size={26} icon={<IconTemplate size={22} />} aria-label="Modelos" />
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Modelos</div>
          <h1 className="mt-1 font-display text-4xl tracking-tight">Comece com um modelo</h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Skip the blank page. Each template creates a workspace with a goal, suggested channel, starter checklist, and KPI so you can dive straight in. Edit anything once you're inside.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {TEMPLATES.map((t) => (
          <GlassPanel key={t.slug} className="flex flex-col gap-4 p-5">
            <div className="flex items-start gap-3">
              <span className="inline-flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <t.Icon size={20} />
              </span>
              <div className="min-w-0">
                <div className="font-display text-lg">{t.name}</div>
                <div className="mt-1 text-xs text-muted-foreground">{t.description}</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {t.tags.map((tag) => (
                <span key={tag} className="rounded-full border border-glass-border bg-glass/40 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  {tag}
                </span>
              ))}
            </div>
            <button
              onClick={() => useTemplate(t)}
              disabled={creating === t.slug}
              className="mt-auto inline-flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {creating === t.slug ? "Criando…" : "Usar este modelo"}
              <IconArrowRight size={14} />
            </button>
          </GlassPanel>
        ))}
      </div>

      <GlassPanel className="p-5 text-xs text-muted-foreground">
        Each template creates a workspace with a goal, channel, starter checklist, and KPI so you can start editing immediately.{" "}
        <Link to="/campaigns" className="text-primary underline-offset-4 hover:underline">Ver campanhas →</Link>
      </GlassPanel>
    </div>
  );
}
