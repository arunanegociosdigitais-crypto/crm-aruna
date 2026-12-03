/**
 * Integration recipes — this template is remixed by many teams, so we don't
 * pre-wire anyone's credentials. Instead, each card here gives the user a
 * copy-pasteable Lovable prompt + step-by-step setup guide they run in their
 * own remix.
 */

export type IntegrationCategory =
  | "crm"
  | "analytics"
  | "email"
  | "ads"
  | "comms"
  | "storage"
  | "events";

export type IntegrationRecipe = {
  id: string;
  name: string;
  category: IntegrationCategory;
  glyph: string;
  accent: string; // tailwind gradient, used for the tile
  oneLiner: string;
  valueProps: string[];
  prompt: string;
  steps: { title: string; body: string; link?: { label: string; href: string } }[];
  builds: string[];
  docsUrl?: string;
};

export const INTEGRATION_CATEGORIES: { id: IntegrationCategory; label: string }[] = [
  { id: "crm", label: "Gestão de clientes" },
  { id: "analytics", label: "Análises" },
  { id: "email", label: "E-mail" },
  { id: "ads", label: "Anúncios" },
  { id: "comms", label: "Comunicação" },
  { id: "storage", label: "Armazenamento" },
  { id: "events", label: "Eventos" },
];

export const INTEGRATION_RECIPES: IntegrationRecipe[] = [
  {
    id: "hubspot",
    name: "CRM (HubSpot)",
    category: "crm",
    glyph: "H",
    accent: "from-[#FF7A59] to-[#FF9C7A]",
    oneLiner: "Pull campaigns, push lists, deep-link to CRM assets.",
    valueProps: [
      "Per-workspace CampaignPerformance KPI cards",
      "Push imported lists to your CRM as static lists",
      "Deep-link buttons jump straight to the CRM UI",
    ],
    prompt: `Add a CRM integration (HubSpot) to my marketing app.

Use the Lovable HubSpot connector (gateway URL: https://connector-gateway.lovable.dev/hubspot).

Build:
1. A server function \`crm_fetch_campaigns\` that fetches all CRM campaigns + assets, caches the JSON in a new table \`workspace_external_refs(org_id, integration_id, ref_key, payload, fetched_at)\`, refreshing every 30 minutes.
2. A new <CampaignPerformance/> card on the workspace detail page that shows opens / clicks / conversions per asset with deep-links to the CRM.
3. On the List Cleaner (/tools/import), add a "Push to CRM as static list" button calling \`crm_create_list\`.

Follow the existing TanStack server-fn pattern in src/lib/*.functions.ts and protect every fn with requireSupabaseAuth.`,
    steps: [
      {
        title: "Conecte o HubSpot no Lovable",
        body: "Na cópia do projeto, abra Conectores → Adicionar → HubSpot. Entre com a conta proprietária do portal de marketing.",
        link: { label: "Lovable Connectors", href: "https://docs.lovable.dev/integrations" },
      },
      {
        title: "Confirme as permissões",
        body: "O Marketing Hub Pro ou Enterprise é necessário para campanhas. Conceda as permissões crm.objects.contacts.read, crm.lists.write, marketing-email e marketing.campaigns.read.",
      },
      {
        title: "Cole as instruções acima no Lovable",
        body: "Abra o chat, cole as instruções e revise a migração antes de aprovar a criação das funções e da interface.",
      },
      {
        title: "Verifique",
        body: "Abra um espaço de trabalho. O cartão de desempenho deverá carregar em cerca de 30 segundos.",
      },
    ],
    builds: [
      "Server fn: crm_fetch_campaigns",
      "Server fn: crm_create_list",
      "Component: <CampaignPerformance/>",
      "Table: workspace_external_refs",
    ],
    docsUrl: "https://developers.hubspot.com/docs/api/overview",
  },
  {
    id: "ga4",
    name: "Google Analytics 4",
    category: "analytics",
    glyph: "G",
    accent: "from-[#F9AB00] to-[#E37400]",
    oneLiner: "Pull pageviews + conversions per UTM tag.",
    valueProps: [
      "Auto-fill workspace_kpis from real GA4 traffic",
      "Per-UTM conversion attribution",
      '"Last synced" chip with manual refresh',
    ],
    prompt: `Add Google Analytics 4 sync to my Marketing Command Center.

Use a service-account JSON stored in a new secret GA4_SERVICE_ACCOUNT_JSON, plus GA4_PROPERTY_ID.

Build:
1. Server fn \`ga4_sync_workspace(workspace_id)\` that calls the GA4 Data API runReport endpoint, filtering by every saved UTM tag for this workspace, and upserts results into workspace_kpis (channel, sent=sessions, clicks=engagedSessions, conversions=conversions).
2. A "Sync from GA4" button on the workspace Results section, plus a daily cron at /api/public/cron/ga4-sync that loops active workspaces.
3. Show a "Last synced 4m ago" chip on the Results header.`,
    steps: [
      {
        title: "Crie uma conta de serviço GA4",
        body: "Google Cloud Console → IAM → Contas de serviço → Criar. Conceda acesso de visualização à propriedade GA4.",
        link: { label: "GA4 Data API quickstart", href: "https://developers.google.com/analytics/devguides/reporting/data/v1/quickstart-client-libraries" },
      },
      {
        title: "Adicione os segredos no Lovable",
        body: "Adicione GA4_SERVICE_ACCOUNT_JSON (cole o JSON) e GA4_PROPERTY_ID (ex.: 123456789).",
      },
      {
        title: "Cole as instruções acima no Lovable",
        body: "O Lovable cria a função de servidor, botão e rota agendada.",
      },
    ],
    builds: [
      "Server fn: ga4_sync_workspace",
      "Cron route: /api/public/cron/ga4-sync",
      "UI: Sync button + last-synced chip",
    ],
  },
  {
    id: "plausible",
    name: "Plausible",
    category: "analytics",
    glyph: "P",
    accent: "from-[#5850EC] to-[#7B7AFF]",
    oneLiner: "Lightweight, privacy-friendly traffic per UTM.",
    valueProps: ["Simpler than GA4 — single API key", "Per-UTM stats in workspace_kpis"],
    prompt: `Add Plausible Analytics sync. Store PLAUSIBLE_SITE_ID and PLAUSIBLE_API_KEY as secrets.

Build a server fn \`plausible_sync_workspace\` that calls https://plausible.io/api/v2/query with filters on each saved UTM tag and upserts into workspace_kpis. Add a "Sync from Plausible" button on Results.`,
    steps: [
      {
        title: "Crie uma chave API",
        body: "Plausible → Configurações da conta → Chaves API → Nova chave com acesso à Stats API.",
        link: { label: "Plausible Stats API", href: "https://plausible.io/docs/stats-api" },
      },
      { title: "Adicione os segredos", body: "Adicione PLAUSIBLE_SITE_ID e PLAUSIBLE_API_KEY nas configurações do Lovable." },
      { title: "Cole as instruções", body: "O Lovable cria a função de servidor e o botão de sincronização." },
    ],
    builds: ["Server fn: plausible_sync_workspace", "UI: Sync button on Results"],
  },
  {
    id: "slack",
    name: "Slack",
    category: "comms",
    glyph: "S",
    accent: "from-[#4A154B] to-[#ECB22E]",
    oneLiner: "Notify on status changes, approvals, A/B winners.",
    valueProps: [
      "No code — uses existing webhook system",
      "Per-workspace channel routing",
      "Handles status_changed, asset.approved, variant.winner_picked events",
    ],
    prompt: `I want Slack notifications for my Marketing Command Center.

Webhook URL is already supported via /connectors. Build:
1. A "Notify Slack" toggle on each workspace (stored in user_preferences key 'slack-channel:{workspace_id}').
2. A pre-built Slack message template per event type with workspace name, actor, and a deep-link.
3. A "Test message" button next to each Slack connector card.`,
    steps: [
      {
        title: "Crie um webhook de entrada no Slack",
        body: "https://api.slack.com/apps → Criar aplicativo → Incoming Webhooks → Adicionar → escolha o canal.",
        link: { label: "Slack Incoming Webhooks", href: "https://api.slack.com/messaging/webhooks" },
      },
      {
        title: "Cole a URL em Conectores",
        body: "Abra /connectors → Slack → cole a URL hooks.slack.com. Os eventos serão encaminhados.",
      },
    ],
    builds: ["Already wired via webhook_subscriptions — just paste a URL"],
  },
  {
    id: "mailchimp",
    name: "Mailchimp",
    category: "email",
    glyph: "M",
    accent: "from-[#FFE01B] to-[#FFB347]",
    oneLiner: "Push imported lists straight to a Mailchimp audience.",
    valueProps: ["One-click sync from List Cleaner", "Tag contacts by source attribution"],
    prompt: `Add Mailchimp push to my List Cleaner.

Store MAILCHIMP_API_KEY (the key already encodes the data center, e.g. xxx-us21).

Build a server fn \`mailchimp_push_list(list_id)\` that batches contacts (500/req) into POST /3.0/lists/{audience_id}, tagging each with the source_attribution. Add a "Push to Mailchimp" dropdown on the List Cleaner detail view.`,
    steps: [
      {
        title: "Crie uma chave API",
        body: "Mailchimp → Conta → Extras → Chaves API → Criar.",
        link: { label: "Mailchimp Marketing API", href: "https://mailchimp.com/developer/marketing/api/" },
      },
      { title: "Adicione o segredo", body: "Adicione MAILCHIMP_API_KEY nas configurações do Lovable." },
      { title: "Cole as instruções", body: "O Lovable adiciona o botão de envio e a função de servidor." },
    ],
    builds: ["Server fn: mailchimp_push_list", "UI: Push dropdown on List Cleaner"],
  },
  {
    id: "google-sheets",
    name: "Google Sheets",
    category: "storage",
    glyph: "S",
    accent: "from-[#0F9D58] to-[#34A853]",
    oneLiner: "Mirror workspaces + status to a Sheet for execs.",
    valueProps: ["No-code — Apps Script web app receives JSON", "Append-only audit trail"],
    prompt: `Wire workspace.status_changed events to a Google Sheet via the existing webhooks.

This is already supported — connect via /connectors → Google Sheets → paste the Apps Script Web App URL.`,
    steps: [
      {
        title: "Crie o Apps Script",
        body: "Em uma planilha, abra Extensões → Apps Script. Cole um manipulador doPost(e) que acrescente e.postData.contents à planilha ativa. Publique como aplicativo web, com execução como você e acesso conforme a integração.",
        link: { label: "Apps Script Web Apps", href: "https://developers.google.com/apps-script/guides/web" },
      },
      { title: "Conecte", body: "/connectors → Google Sheets → cole a URL script.google.com." },
    ],
    builds: ["Already wired via webhook_subscriptions"],
  },
  {
    id: "notion",
    name: "Notion",
    category: "storage",
    glyph: "N",
    accent: "from-[#FFFFFF] to-[#A0A0A0]",
    oneLiner: "Mirror brief + status to a Notion database.",
    valueProps: ["Bi-directional via Notion's API + your webhook receiver"],
    prompt: `Mirror workspace status changes to a Notion database.

Store NOTION_TOKEN (internal integration secret) and NOTION_DATABASE_ID.

Build a server fn \`notion_sync_workspace(workspace_id)\` that upserts a page in the database with properties: Name, Status, Goal, Owner, Channel. Trigger on every workspace update.`,
    steps: [
      {
        title: "Crie uma integração Notion",
        body: "https://www.notion.so/my-integrations → Nova integração → copie o segredo interno.",
        link: { label: "Notion API", href: "https://developers.notion.com/" },
      },
      {
        title: "Compartilhe o banco com a integração",
        body: "Abra o banco de destino → menu ⋯ → Adicionar conexões → selecione a integração. Copie o ID do banco na URL.",
      },
      { title: "Adicione os segredos e cole as instruções", body: "Adicione NOTION_TOKEN e NOTION_DATABASE_ID, depois execute as instruções." },
    ],
    builds: ["Server fn: notion_sync_workspace", "Trigger on workspace UPDATE"],
  },
  {
    id: "meta-ads",
    name: "Meta Ads",
    category: "ads",
    glyph: "f",
    accent: "from-[#0866FF] to-[#1877F2]",
    oneLiner: "Pull spend back into workspace budget actuals.",
    valueProps: ["Auto-update workspace_budget_lines.actual_cents nightly"],
    prompt: `Pull Meta Ads spend into workspace budgets nightly.

Store META_ACCESS_TOKEN (long-lived) and META_AD_ACCOUNT_ID.

Build:
1. Server fn \`meta_pull_spend\` calling /v20.0/{ad-account}/insights with date range = current month, grouped by campaign name.
2. Match Meta campaign name to workspace_budget_lines.label (fuzzy) and update actual_cents.
3. Cron at /api/public/cron/meta-spend running daily.`,
    steps: [
      {
        title: "Obtenha um token de longa duração",
        body: "developers.facebook.com → aplicativo → Ferramentas → Graph API Explorer → troque o token curto por um de 60 dias.",
        link: { label: "Marketing API", href: "https://developers.facebook.com/docs/marketing-apis" },
      },
      { title: "Adicione os segredos", body: "META_ACCESS_TOKEN, META_AD_ACCOUNT_ID (ex.: act_1234567890)." },
      { title: "Cole as instruções", body: "O Lovable adiciona a rotina agendada e a lógica de correspondência." },
    ],
    builds: ["Server fn: meta_pull_spend", "Cron: /api/public/cron/meta-spend"],
  },
  {
    id: "google-ads",
    name: "Google Ads",
    category: "ads",
    glyph: "G",
    accent: "from-[#4285F4] to-[#34A853]",
    oneLiner: "Pull spend + clicks per UTM into KPIs and budget actuals.",
    valueProps: ["Match by utm_campaign", "Updates both budget actuals and KPIs"],
    prompt: `Pull Google Ads spend into workspace budgets nightly.

Store GOOGLE_ADS_DEVELOPER_TOKEN, GOOGLE_ADS_CUSTOMER_ID, plus GOOGLE_ADS_REFRESH_TOKEN (OAuth).

Build a server fn \`google_ads_pull_spend\` querying the GAQL endpoint for campaign.name + metrics.cost_micros + metrics.clicks. Match campaign name to workspace_budget_lines.label and upsert actuals + workspace_kpis.`,
    steps: [
      {
        title: "Solicite acesso à API Google Ads",
        body: "ads.google.com → Ferramentas → Central de API → solicite um token de desenvolvedor (o acesso básico basta para uma conta).",
        link: { label: "Google Ads API", href: "https://developers.google.com/google-ads/api/docs/start" },
      },
      { title: "Adicione os segredos", body: "Token de desenvolvedor, ID do cliente e token de renovação OAuth." },
      { title: "Cole as instruções", body: "O Lovable configura a consulta GAQL e a rotina agendada." },
    ],
    builds: ["Server fn: google_ads_pull_spend", "Cron: /api/public/cron/google-ads-spend"],
  },
  {
    id: "segment",
    name: "Segment",
    category: "events",
    glyph: "S",
    accent: "from-[#52BD95] to-[#3A8C72]",
    oneLiner: "Stream events into the Funnel Dashboard.",
    valueProps: ["One write key fits all", "Auto-populates funnel_events"],
    prompt: `Add a Segment webhook receiver to populate funnel_events.

Build a server route at /api/public/segment/webhook that:
1. Verifies HMAC with SEGMENT_SHARED_SECRET.
2. Maps event names ("Lead Captured" → stage 'lead', "Demo Booked" → 'mql', "Opportunity Created" → 'sql', "Closed Won" → 'won') configurable via a small JSON in user_preferences key 'segment-stage-map'.
3. Inserts into funnel_events with source = event.context.campaign.source.`,
    steps: [
      {
        title: "Adicione um destino de webhook do Segment",
        body: "Segment → Destinos → Adicionar → Webhooks → URL: https://<seu-app>/api/public/segment/webhook → Segredo compartilhado.",
        link: { label: "Segment webhooks", href: "https://segment.com/docs/connections/destinations/catalog/webhooks/" },
      },
      { title: "Adicione o segredo SEGMENT_SHARED_SECRET", body: "Use o mesmo valor definido no Segment." },
      { title: "Cole as instruções", body: "O Lovable cria o receptor e a verificação da assinatura." },
    ],
    builds: ["Route: /api/public/segment/webhook", "Stage mapping in user_preferences"],
  },
  {
    id: "zapier",
    name: "Zapier / Make",
    category: "comms",
    glyph: "Z",
    accent: "from-[#FF4F00] to-[#FF8E2B]",
    oneLiner: "Generic webhook bridge to 6,000+ apps.",
    valueProps: ["Already supported via custom webhook in /connectors"],
    prompt: "Already supported — open /connectors → Custom webhook and paste your Zapier/Make trigger URL.",
    steps: [
      {
        title: "Crie um Zap ou cenário",
        body: "Gatilho: Webhooks → Catch Hook. Copie a URL.",
        link: { label: "Zapier Webhooks", href: "https://zapier.com/apps/webhook/integrations" },
      },
      { title: "Cole em Conectores", body: "/connectors → Webhook personalizado → cole a URL." },
    ],
    builds: ["Already wired"],
  },
];

export const RECIPES_BY_ID: Record<string, IntegrationRecipe> = Object.fromEntries(
  INTEGRATION_RECIPES.map((r) => [r.id, r]),
);
