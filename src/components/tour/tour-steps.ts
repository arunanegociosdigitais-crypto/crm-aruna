export type TourStep = {
  id: string;
  route?: string;
  /** CSS selector of the element to spotlight + ring */
  target?: string;
  /**
   * Optional broader region selector to keep visible (un-dimmed) while the
   * narrow `target` gets the focus ring. Use to keep nav/sidebar context.
   */
  context?: string;
  eyebrow: string;
  title: string;
  body: string;
  /** Optional deep-link shown as "Open this →" inside the tooltip */
  openTo?: string;
  /** Preferred tooltip placement relative to target */
  placement?: "bottom" | "top" | "right" | "left" | "center";
  /** Force the sidebar's "Marketing tools" subtree open before resolving target */
  expandTools?: boolean;
};

const SIDEBAR = '[data-tour="sidebar"]';

export const TOUR_STEPS: TourStep[] = [
  {
    id: "welcome",
    route: "/dashboard",
    eyebrow: "Tour de 2 minutos",
    title: "Conheça todo o aplicativo.",
    body: "Vou mostrar cada item do menu e explicar quando utilizá-lo. Use ← → para navegar e Esc para pular.",
    placement: "center",
  },

  // ── Primary nav ───────────────────────────────────────────────
  {
    id: "nav-dashboard",
    route: "/dashboard",
    target: '[data-tour="nav-/dashboard"]',
    context: SIDEBAR,
    openTo: "/dashboard",
    eyebrow: "Esta semana",
    title: "Seu painel de acompanhamento.",
    body: "Campanhas ativas, evolução das metas MQL/SQO e próximas prioridades. Comece o dia por aqui.",
    placement: "right",
  },
  {
    id: "nav-campaigns",
    route: "/dashboard",
    target: '[data-tour="nav-/campaigns"]',
    context: SIDEBAR,
    openTo: "/campaigns",
    eyebrow: "Campanhas",
    title: "Todas as suas campanhas.",
    body: "Cada linha reúne briefing, materiais, checklist e resultados. Clique em Nova campanha para criar uma ou use a IA.",
    placement: "right",
  },
  {
    id: "nav-tools",
    route: "/dashboard",
    target: '[data-tour="nav-/tools"]',
    context: SIDEBAR,
    openTo: "/tools",
    eyebrow: "Ferramentas de marketing",
    title: "Três centrais de ferramentas.",
    body: "Campanha completa, Funil e Gerador de UTM. Abra o menu para conhecer cada uma.",
    placement: "right",
    expandTools: true,
  },

  // ── Tools submenu ─────────────────────────────────────────────
  {
    id: "tool-campaign",
    route: "/dashboard",
    target: '[data-tour="tool-campaign"]',
    context: SIDEBAR,
    openTo: "/tools?focus=campaign",
    eyebrow: "Ferramentas › Campanha completa",
    title: "Lance uma campanha do início ao fim.",
    body: "Crie materiais, importe listas e agende eventos em um só lugar.",
    placement: "right",
    expandTools: true,
  },
  {
    id: "tool-funnel",
    route: "/dashboard",
    target: '[data-tour="tool-funnel"]',
    context: SIDEBAR,
    openTo: "/funnel",
    eyebrow: "Ferramentas › Funil",
    title: "Defina metas e acompanhe resultados.",
    body: "MQL / SQO permite definir metas mensais por organização ou espaço. Acompanhe o desempenho semanalmente.",
    placement: "right",
    expandTools: true,
  },
  {
    id: "tool-utm",
    route: "/dashboard",
    target: '[data-tour="tool-utm"]',
    context: SIDEBAR,
    openTo: "/tools/utm",
    eyebrow: "Ferramentas › Gerador de UTM",
    title: "Links consistentes sempre.",
    body: "Gere nomes de campanhas, padronize a nomenclatura e consulte todos os links UTM criados pela equipe.",
    placement: "right",
    expandTools: true,
  },

  // ── Rest of primary nav ───────────────────────────────────────
  {
    id: "nav-calendar",
    route: "/dashboard",
    target: '[data-tour="nav-/calendar"]',
    context: SIDEBAR,
    openTo: "/calendar",
    eyebrow: "Calendário",
    title: "Todos os envios, eventos e lançamentos.",
    body: "Visualize os marcos de campanha no mês, por cores. Arraste para reagendar.",
    placement: "right",
  },
  {
    id: "nav-requests",
    route: "/dashboard",
    target: '[data-tour="nav-/requests"]',
    context: SIDEBAR,
    openTo: "/requests",
    eyebrow: "Solicitações",
    title: "Receba solicitações da empresa.",
    body: "Vendas, produtos e parceiros podem solicitar campanhas pelo link público. Avalie, converta ou recuse aqui.",
    placement: "right",
  },
  {
    id: "nav-templates",
    route: "/dashboard",
    target: '[data-tour="nav-/templates"]',
    context: SIDEBAR,
    openTo: "/templates",
    eyebrow: "Modelos",
    title: "Pontos de partida reutilizáveis.",
    body: "Modelos de briefing, layouts de e-mail e checklists. Reutilize o que já funcionou.",
    placement: "right",
  },

  // ── Footer nav ────────────────────────────────────────────────
  {
    id: "nav-settings",
    route: "/dashboard",
    target: '[data-tour="nav-settings"]',
    context: SIDEBAR,
    openTo: "/settings",
    eyebrow: "Configurações",
    title: "Organização, equipe e identidade.",
    body: "Convide colegas, defina funções, edite tipos de campanha e configure a marca.",
    placement: "right",
  },
  {
    id: "nav-integrations",
    route: "/dashboard",
    target: '[data-tour="nav-integrations"]',
    context: SIDEBAR,
    openTo: "/integrations",
    eyebrow: "Integrações",
    title: "Conecte suas ferramentas e webhooks.",
    body: "Conecte seu sistema de gestão e caixa de entrada para que o painel use dados reais, em vez de exemplos.",
    placement: "right",
  },

  // ── Top-right pill ────────────────────────────────────────────
  {
    id: "setup-pill",
    route: "/dashboard",
    target: '[data-tour="setup-pill"], [data-tour="onboarding-checklist"]',
    eyebrow: "Checklist de configuração",
    title: "Cinco etapas de 30 segundos.",
    body: "Acompanhe o checklist no canto superior direito. Você pode rever o tour quando quiser.",
    placement: "bottom",
  },

  // ── Outro ─────────────────────────────────────────────────────
  {
    id: "done",
    route: "/dashboard",
    eyebrow: "Tudo pronto",
    title: "Comece a trabalhar.",
    body: "Pressione ⌘K em qualquer tela para navegar entre ferramentas. Reveja o tour pelo checklist de configuração.",
    placement: "center",
  },
];

export const TOUR_PREF_KEY = "tour_v1";
