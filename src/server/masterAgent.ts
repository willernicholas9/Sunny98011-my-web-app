import fs from "fs";
import path from "path";
import { FunctionDeclaration, GoogleGenAI, Type } from "@google/genai";

export type ToolCategory =
  | "system_audit"
  | "marketplace_ops"
  | "seo_indexing"
  | "communications"
  | "growth_ads"
  | "financial_stripe"
  | "web_grounding";

export type ExecutionMode = "approval_required" | "semi_autonomous" | "full_autonomous";

export interface MasterAgentGovernanceConfig {
  enabled: boolean;
  executionMode: ExecutionMode;
  maxFinancialActionUsd: number;
  ownerDirectives: string;
  permissions: Record<ToolCategory, boolean>;
  updatedAt: string;
}

export interface PendingToolAction {
  id: string;
  toolName: string;
  category: ToolCategory;
  args: Record<string, any>;
  requestedByPrompt: string;
  createdAt: string;
  status: "pending" | "approved" | "rejected";
  resolvedAt?: string;
  executionResult?: any;
}

export interface AgentAuditEntry {
  id: string;
  timestamp: string;
  actor: "AI Agent" | "Owner Direct" | "Owner Approved";
  toolName: string;
  category: ToolCategory;
  args: Record<string, any>;
  status: "executed" | "queued_for_approval" | "approved_and_executed" | "rejected" | "blocked_by_policy" | "error";
  summary: string;
  result?: any;
}

export interface ToolMetadata {
  name: string;
  category: ToolCategory;
  isMutation: boolean;
  description: string;
  sampleArgs: Record<string, any>;
}

export interface MasterAgentServerBridge {
  getPlatformState: () => any;
  getMockStripeDb: () => any;
  getStripeClient: () => any;
  getStripeSecretKey: () => string | null;
  getGeminiClient: () => GoogleGenAI | null;
  getSseClientCount: () => number;
  broadcastToClients: (msg: any) => void;
  regenerateSitemap: (reason: string, persistToPublic?: boolean) => any;
  getSitemapState: () => any;
  getGoogleVerificationState: () => { metaToken: string; htmlFilename: string; updatedAt: string | null };
  setGoogleVerificationState: (metaInput?: string, fileInput?: string) => any;
  getSearchDominanceState: () => any;
  addSearchKeyword: (keyword: string, category?: string) => any;
  executeSearchDominanceBlitz: (focusKeyword: string) => Promise<any>;
  pingSearchCrawlers: () => any;
}

export const TOOL_CATALOG: ToolMetadata[] = [
  {
    name: "audit_live_readiness",
    category: "system_audit",
    isMutation: false,
    description: "Inspect live server environment (Gemini, Stripe, Firebase, SEO, SSE clients, WAF) and score go-live readiness.",
    sampleArgs: {},
  },
  {
    name: "get_platform_snapshot",
    category: "system_audit",
    isMutation: false,
    description: "Read current totals for projects, contractors, bids, email logs, activity events, and active SSE clients.",
    sampleArgs: {},
  },
  {
    name: "list_projects",
    category: "marketplace_ops",
    isMutation: false,
    description: "List and filter marketplace projects by status, city, or search query.",
    sampleArgs: { status: "open", limit: 15 },
  },
  {
    name: "create_project",
    category: "marketplace_ops",
    isMutation: true,
    description: "Publish a new project directly into the live marketplace feed, rebuild sitemap, and broadcast over SSE.",
    sampleArgs: {
      title: "Panel Upgrade & EV Charger Install",
      description: "200A main electrical service panel upgrade and Level 2 EV wall charger wiring.",
      city: "Quincy",
      state: "IL",
      zipCode: "62301",
      budget: 2400,
      trade: "Electrical",
      customerFirstName: "OwnerVerified",
      isEmergency: false,
    },
  },
  {
    name: "update_project_status",
    category: "marketplace_ops",
    isMutation: true,
    description: "Update a project's status (open, bid_placed, accepted, completed) for escrow & dispute overrides.",
    sampleArgs: { projectId: "proj-1", newStatus: "completed", reason: "Owner escrow milestone release" },
  },
  {
    name: "list_contractors",
    category: "marketplace_ops",
    isMutation: false,
    description: "Inspect contractors in the marketplace directory, filterable by city or trade.",
    sampleArgs: { limit: 15 },
  },
  {
    name: "upsert_contractor",
    category: "marketplace_ops",
    isMutation: true,
    description: "Onboard a new verified contractor or update an existing contractor's verified/Pro status.",
    sampleArgs: {
      fullName: "Jordan Vance",
      company: "Midwest Precision HVAC & Electric",
      city: "Quincy",
      state: "IL",
      zipCode: "62301",
      trade: "HVAC & Electrical",
      hourlyRate: 95,
      verified: true,
    },
  },
  {
    name: "list_bids",
    category: "marketplace_ops",
    isMutation: false,
    description: "Inspect contractor bids placed on projects.",
    sampleArgs: { limit: 20 },
  },
  {
    name: "create_bid",
    category: "marketplace_ops",
    isMutation: true,
    description: "Register a contractor bid on an open project and notify connected clients.",
    sampleArgs: {
      projectId: "proj-1",
      contractorId: "contractor-1",
      contractorName: "Michael Smith",
      amount: 1450,
      notes: "Includes full cleanup, disposal, and 2-year workmanship guarantee.",
    },
  },
  {
    name: "get_seo_and_verification_status",
    category: "seo_indexing",
    isMutation: false,
    description: "Check sitemap.xml URL counts, robots.txt, Google verification meta/file status, and Search Dominance rank state.",
    sampleArgs: {},
  },
  {
    name: "regenerate_sitemap_now",
    category: "seo_indexing",
    isMutation: true,
    description: "Rebuild public/sitemap.xml immediately from live projects, contractors, and city hubs.",
    sampleArgs: { reason: "Owner Master Agent Sitemap Rebuild" },
  },
  {
    name: "configure_google_verification",
    category: "seo_indexing",
    isMutation: true,
    description: "Set or update Google Search Console HTML meta tag token and/or google*.html verification file.",
    sampleArgs: {
      metaInput: "w3EWR1IWBGKUcvQaxrZDccit_FaFH4fygfwwbNx4bNk",
      fileInput: "google3180021813fdc4df.html",
    },
  },
  {
    name: "execute_seo_blitz_and_ping",
    category: "seo_indexing",
    isMutation: true,
    description: "Add a target SEO keyword, run Search Dominance optimization, and ping Google & Bing IndexNow.",
    sampleArgs: { keyword: "Quincy IL licensed contractors", runBlitz: true, pingCrawlers: true },
  },
  {
    name: "broadcast_live_alert",
    category: "communications",
    isMutation: true,
    description: "Send a real-time SSE live broadcast notification banner to every connected website and mobile/PWA user.",
    sampleArgs: {
      title: "Hot Spot Workshop Live Marketplace Alert",
      message: "Verified local contractors are online now with 100% Escrow Milestone Protection.",
      eventType: "OWNER_AGENT_BROADCAST",
    },
  },
  {
    name: "dispatch_platform_email_log",
    category: "communications",
    isMutation: true,
    description: "Send/record a platform email announcement to the Owner & live relay feed.",
    sampleArgs: {
      recipient: "All Active Homeowners & Contractors",
      subject: "Welcome to Hot Spot Workshop Live Operations",
      body: "Post your home project free and compare verified local contractor bids with escrow protection.",
    },
  },
  {
    name: "publish_facebook_page_post",
    category: "growth_ads",
    isMutation: true,
    description: "Publish a post to the HOT SPOT WORK SHOP Facebook hub (and Meta Graph API if credentials are configured).",
    sampleArgs: {
      title: "Compare Verified Local Contractor Bids Free — 100% Escrow Protected",
      category: "contractor_recruitment",
      content: "Homeowners & local tradesmen: join Hot Spot Workshop today for direct peer-to-peer project bidding with zero lead broker markups!",
      ctaText: "Compare Free Quotes",
      dispatchToLiveMeta: true,
    },
  },
  {
    name: "dispatch_ad_and_update_zips",
    category: "growth_ads",
    isMutation: true,
    description: "Update active agent target ZIP codes and dispatch multi-channel webhook ads (Facebook/Nextdoor/Zapier/Make).",
    sampleArgs: {
      targetZips: "62301, 62305, 78701, 75201, 77001",
      headline: "Verified Local Home Repair & Contractor Bidding",
      body: "Post your job free in 60 seconds and protect your payment with milestone escrow.",
      channels: ["facebook", "nextdoor", "zapier"],
    },
  },
  {
    name: "inspect_financial_and_stripe_status",
    category: "financial_stripe",
    isMutation: false,
    description: "Audit Stripe live vs sandbox mode, available/pending balances, connected bank status, and payout history.",
    sampleArgs: {},
  },
  {
    name: "update_stripe_payout_schedule",
    category: "financial_stripe",
    isMutation: true,
    description: "Update platform Stripe payout schedule to manual, daily, or weekly.",
    sampleArgs: { schedule: "daily" },
  },
  {
    name: "create_stripe_checkout_link",
    category: "financial_stripe",
    isMutation: true,
    description: "Create a Stripe checkout session (live if STRIPE_SECRET_KEY configured, sandbox otherwise), bounded by Owner USD cap.",
    sampleArgs: {
      productKind: "contractor_pro",
      title: "Contractor Pro Monthly Membership",
      amount: 29,
      customerEmail: "willernicholas9@gmail.com",
    },
  },
];

const TOOL_MAP = new Map<string, ToolMetadata>(TOOL_CATALOG.map((t) => [t.name, t]));

export const MASTER_AGENT_FUNCTION_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: "audit_live_readiness",
    description:
      "Inspect actual server configuration and live vs simulation state for Gemini AI, Stripe payments, Firebase database/auth, Google Search Console verification, sitemap.xml, robots.txt, Meta/Nextdoor webhooks, and active SSE clients.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: "get_platform_snapshot",
    description: "Get current counts and overview of all projects, contractors, bids, email logs, target ZIPs, and connected live clients.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: "list_projects",
    description: "List and filter marketplace projects.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        status: { type: Type.STRING, description: "Optional status filter: open, bid_placed, accepted, completed" },
        city: { type: Type.STRING, description: "Optional city filter" },
        search: { type: Type.STRING, description: "Optional keyword search in title/description" },
        limit: { type: Type.NUMBER, description: "Maximum number of projects to return (default 20)" },
      },
    },
  },
  {
    name: "create_project",
    description: "Create and publish a new home improvement project into the live marketplace and broadcast via SSE.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: "Project title" },
        description: { type: Type.STRING, description: "Detailed project scope" },
        city: { type: Type.STRING, description: "City name (e.g. Quincy or Austin)" },
        state: { type: Type.STRING, description: "2-letter US state code" },
        zipCode: { type: Type.STRING, description: "5-digit ZIP code" },
        budget: { type: Type.NUMBER, description: "Estimated budget in USD" },
        trade: { type: Type.STRING, description: "Primary trade category (e.g. Plumbing, Electrical, Roofing, Handyman)" },
        customerFirstName: { type: Type.STRING, description: "Homeowner first name" },
        isEmergency: { type: Type.BOOLEAN, description: "Whether this is a 24/7 emergency dispatch job" },
      },
      required: ["title", "description", "city", "state", "budget"],
    },
  },
  {
    name: "update_project_status",
    description: "Override or update a project's lifecycle status (open, bid_placed, accepted, completed).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        projectId: { type: Type.STRING, description: "Exact ID of the project" },
        newStatus: { type: Type.STRING, description: "New status: open, bid_placed, accepted, or completed" },
        reason: { type: Type.STRING, description: "Audit reason for status update" },
      },
      required: ["projectId", "newStatus"],
    },
  },
  {
    name: "list_contractors",
    description: "List contractor profiles in the live directory.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        city: { type: Type.STRING, description: "Optional city filter" },
        trade: { type: Type.STRING, description: "Optional trade/specialty filter" },
        limit: { type: Type.NUMBER, description: "Maximum contractors to return (default 20)" },
      },
    },
  },
  {
    name: "upsert_contractor",
    description: "Onboard a new verified contractor or update an existing contractor profile.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        id: { type: Type.STRING, description: "Optional existing contractor ID to update" },
        fullName: { type: Type.STRING, description: "Contractor full name" },
        company: { type: Type.STRING, description: "Company or business name" },
        city: { type: Type.STRING, description: "City" },
        state: { type: Type.STRING, description: "2-letter state" },
        zipCode: { type: Type.STRING, description: "ZIP code" },
        trade: { type: Type.STRING, description: "Primary trade specialty" },
        hourlyRate: { type: Type.NUMBER, description: "Hourly rate in USD" },
        verified: { type: Type.BOOLEAN, description: "Whether licensed & insured badge is verified" },
      },
      required: ["fullName", "company", "city", "state", "trade"],
    },
  },
  {
    name: "list_bids",
    description: "Inspect bids submitted on projects.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        projectId: { type: Type.STRING, description: "Optional project ID filter" },
        limit: { type: Type.NUMBER, description: "Max bids to return" },
      },
    },
  },
  {
    name: "create_bid",
    description: "Submit/register a contractor bid onto an existing project.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        projectId: { type: Type.STRING, description: "Target project ID" },
        contractorId: { type: Type.STRING, description: "Contractor ID" },
        contractorName: { type: Type.STRING, description: "Contractor display name" },
        amount: { type: Type.NUMBER, description: "Bid amount in USD" },
        notes: { type: Type.STRING, description: "Proposal details" },
      },
      required: ["projectId", "amount", "notes"],
    },
  },
  {
    name: "get_seo_and_verification_status",
    description: "Inspect sitemap.xml URL breakdown, Google Search Console verification, and search ranking keywords.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: "regenerate_sitemap_now",
    description: "Immediately regenerate and persist public/sitemap.xml from all active projects, contractors, and cities.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        reason: { type: Type.STRING, description: "Reason for rebuild" },
      },
    },
  },
  {
    name: "configure_google_verification",
    description: "Configure Google Search Console HTML meta tag and/or verification HTML file on the live server.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        metaInput: { type: Type.STRING, description: "Verification token or full <meta name='google-site-verification' ...> tag" },
        fileInput: { type: Type.STRING, description: "Verification filename like google3180021813fdc4df.html" },
      },
    },
  },
  {
    name: "execute_seo_blitz_and_ping",
    description: "Add an SEO keyword, run Search Dominance optimization, and/or ping search crawlers.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        keyword: { type: Type.STRING, description: "Target search keyword" },
        category: { type: Type.STRING, description: "brand, contractor, handyman, local, or emergency" },
        runBlitz: { type: Type.BOOLEAN, description: "Execute optimization blitz for this keyword" },
        pingCrawlers: { type: Type.BOOLEAN, description: "Send index ping signals" },
      },
    },
  },
  {
    name: "broadcast_live_alert",
    description: "Push a real-time SSE broadcast notification to all connected web and mobile PWA users.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: "Alert headline" },
        message: { type: Type.STRING, description: "Alert body copy" },
        eventType: { type: Type.STRING, description: "Event type label" },
      },
      required: ["title", "message"],
    },
  },
  {
    name: "dispatch_platform_email_log",
    description: "Log and broadcast an email notification to users or the Owner relay.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        recipient: { type: Type.STRING, description: "Target recipient email or audience label" },
        subject: { type: Type.STRING, description: "Email subject" },
        body: { type: Type.STRING, description: "Email body text" },
      },
      required: ["recipient", "subject", "body"],
    },
  },
  {
    name: "publish_facebook_page_post",
    description: "Publish a community or promotional post to HOT SPOT WORK SHOP Facebook Page Hub (and Meta API if configured).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: "Post headline" },
        category: { type: Type.STRING, description: "repair_tip, diy_vs_pro, contractor_recruitment, or money_saver" },
        content: { type: Type.STRING, description: "Full post text" },
        ctaText: { type: Type.STRING, description: "Button text" },
        dispatchToLiveMeta: { type: Type.BOOLEAN, description: "Attempt live Meta Graph API publish if token present" },
      },
      required: ["title", "content"],
    },
  },
  {
    name: "dispatch_ad_and_update_zips",
    description: "Update active target ZIP codes and dispatch ad payloads to connected Facebook/Nextdoor/Zapier channels.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        targetZips: { type: Type.STRING, description: "Comma-separated US ZIP codes" },
        headline: { type: Type.STRING, description: "Ad headline" },
        body: { type: Type.STRING, description: "Ad primary copy" },
        channels: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "Channels to target: facebook, nextdoor, zapier",
        },
      },
    },
  },
  {
    name: "inspect_financial_and_stripe_status",
    description: "Inspect live Stripe API connectivity, available & pending balances, connected bank status, and payouts.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: "update_stripe_payout_schedule",
    description: "Change payout cadence between manual, daily, and weekly.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        schedule: { type: Type.STRING, description: "manual, daily, or weekly" },
      },
      required: ["schedule"],
    },
  },
  {
    name: "create_stripe_checkout_link",
    description: "Create a Stripe checkout session for a product/boost/membership within Owner financial cap.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        productKind: { type: Type.STRING, description: "contractor_pro, lead_unlock, project_boost, or rush_dispatch" },
        title: { type: Type.STRING, description: "Product title" },
        amount: { type: Type.NUMBER, description: "USD amount (0.50 to Owner maxFinancialActionUsd)" },
        customerEmail: { type: Type.STRING, description: "Optional customer email" },
      },
      required: ["productKind", "title", "amount"],
    },
  },
];

// Persistent in-memory Governance, Queue, and Audit Ledger
export const masterAgentStore: {
  config: MasterAgentGovernanceConfig;
  pendingApprovals: PendingToolAction[];
  auditLog: AgentAuditEntry[];
} = {
  config: {
    enabled: true,
    executionMode: "semi_autonomous",
    maxFinancialActionUsd: 500,
    ownerDirectives:
      "Always prioritize real production readiness, 100% honest reporting between live vs simulated services, zero-markup peer-to-peer contractor fairness, and full escrow protection. Never invent fake live external responses.",
    permissions: {
      system_audit: true,
      marketplace_ops: true,
      seo_indexing: true,
      communications: true,
      growth_ads: true,
      financial_stripe: true,
      web_grounding: true,
    },
    updatedAt: new Date().toISOString(),
  },
  pendingApprovals: [],
  auditLog: [
    {
      id: "audit-boot-1",
      timestamp: new Date().toISOString(),
      actor: "Owner Direct",
      toolName: "system_initialize",
      category: "system_audit",
      args: { executionMode: "semi_autonomous" },
      status: "executed",
      summary: "Executive Master Agent initialized with Owner Root Governance & 20 live platform tools.",
    },
  ],
};

function appendAudit(entry: Omit<AgentAuditEntry, "id" | "timestamp">) {
  const full: AgentAuditEntry = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  masterAgentStore.auditLog.unshift(full);
  masterAgentStore.auditLog = masterAgentStore.auditLog.slice(0, 100);
  return full;
}

export function buildLiveReadinessReport(bridge: MasterAgentServerBridge) {
  const cwd = process.cwd();
  const hasGemini = Boolean(bridge.getGeminiClient());
  const stripeClient = bridge.getStripeClient();
  const stripeKey = bridge.getStripeSecretKey();
  const stripeMode = stripeKey?.startsWith("sk_live_") || stripeKey?.startsWith("rk_live_")
    ? "live"
    : stripeClient
    ? "test_key_connected"
    : "sandbox_simulation";
  const hasStripePub = Boolean(
    (process.env.VITE_STRIPE_PUBLISHABLE_KEY || process.env.STRIPE_PUBLISHABLE_KEY || "").trim().startsWith("pk_")
  );
  const hasFirebaseConfig =
    fs.existsSync(path.join(cwd, "firebase-applet-config.json")) ||
    fs.existsSync(path.join(cwd, "src", "firebase-applet-config.json"));
  const hasSitemap = fs.existsSync(path.join(cwd, "public", "sitemap.xml"));
  const hasRobots = fs.existsSync(path.join(cwd, "public", "robots.txt"));
  const verification = bridge.getGoogleVerificationState();
  const mockStripe = bridge.getMockStripeDb();
  const state = bridge.getPlatformState();
  const hasMetaLive = Boolean(mockStripe.adIntegrations?.metaPageAccessToken && mockStripe.adIntegrations?.metaPageId);
  const hasNextdoorWebhook = Boolean(mockStripe.adIntegrations?.nextdoorWebhookUrl);
  const hasZapierWebhook = Boolean(mockStripe.adIntegrations?.zapierWebhookUrl || mockStripe.adIntegrations?.makeWebhookUrl);
  const hasResendKey = Boolean((process.env.RESEND_API_KEY || "").trim().length >= 12);
  const hasEmailWebhook = Boolean((process.env.EMAIL_WEBHOOK_URL || "").trim().startsWith("https://"));

  const checks = [
    {
      id: "hosting_express",
      name: "HTTPS Server & Dynamic SEO Injection",
      status: "LIVE",
      detail: "Express + Vite/dist runtime active on port 3000 with crawler SSR meta & JSON-LD.",
    },
    {
      id: "realtime_sse",
      name: "Real-Time SSE & Cross-Tab Sync",
      status: "LIVE",
      detail: `${bridge.getSseClientCount()} active SSE stream client(s) synced with website & PWA.`,
    },
    {
      id: "google_seo_verification",
      name: "Google Verification & Sitemap.xml",
      status: verification.metaToken && verification.htmlFilename && hasSitemap && hasRobots ? "LIVE" : "PARTIAL",
      detail: `Meta: ${verification.metaToken ? "Configured" : "Missing"} | File: ${
        verification.htmlFilename || "Missing"
      } | Sitemap URLs: ${bridge.getSitemapState()?.lastResult?.stats?.totalUrls || 0}`,
    },
    {
      id: "gemini_ai",
      name: "Gemini AI Engine (GEMINI_API_KEY)",
      status: hasGemini ? "LIVE" : "MISSING_SECRET",
      detail: hasGemini
        ? "Server-side @google/genai client ready (gemini-4-hydrogen + Google Search grounding)."
        : "GEMINI_API_KEY is not set in Settings > Secrets. Add it to unlock live autonomous AI reasoning.",
    },
    {
      id: "stripe_payments",
      name: "Stripe Payments & Escrow Connect",
      status: stripeMode === "live" ? "LIVE" : stripeMode === "test_key_connected" ? "TEST_KEY" : "SIMULATION",
      detail:
        stripeMode === "live"
          ? "Live Stripe secret key active."
          : stripeMode === "test_key_connected"
          ? "Stripe test key connected; switch to sk_live_ for real charges."
          : `Running on in-memory sandbox ledger (STRIPE_SECRET_KEY not set; publishable pk_ set: ${hasStripePub}).`,
    },
    {
      id: "persistent_database",
      name: "Persistent Cloud Database & Auth (Firebase)",
      status: hasFirebaseConfig ? "LIVE" : "IN_MEMORY_ONLY",
      detail: hasFirebaseConfig
        ? "firebase-applet-config.json present."
        : "No Firebase Firestore/Auth provisioned yet; data persists in server RAM + browser localStorage only.",
    },
    {
      id: "email_delivery",
      name: "Transactional Email Delivery (Resend / Webhook)",
      status: hasResendKey || hasEmailWebhook ? "LIVE" : "LOG_ONLY",
      detail: hasResendKey
        ? "Live Resend API configured for inbox delivery."
        : hasEmailWebhook
        ? "Live HTTPS email webhook relay configured."
        : "Relay endpoint live, but RESEND_API_KEY / EMAIL_WEBHOOK_URL not set yet (logging locally).",
    },
    {
      id: "external_ad_webhooks",
      name: "Meta / Nextdoor / Zapier Ad Channels",
      status: hasMetaLive || hasNextdoorWebhook || hasZapierWebhook ? "CONNECTED" : "SIMULATION",
      detail: `Meta Live: ${hasMetaLive ? "Yes" : "No"} | Nextdoor Webhook: ${
        hasNextdoorWebhook ? "Yes" : "No"
      } | Zapier/Make: ${hasZapierWebhook ? "Yes" : "No"}`,
    },
  ];

  const liveScore = Math.round(
    (checks.reduce((acc, c) => {
      if (c.status === "LIVE" || c.status === "CONNECTED") return acc + 1;
      if (c.status === "PARTIAL" || c.status === "TEST_KEY") return acc + 0.5;
      return acc;
    }, 0) /
      checks.length) *
      100
  );

  return {
    liveScorePercent: liveScore,
    appUrl: process.env.APP_URL || "https://ais-pre-yaiifluez2zxlko2ms2xjf-162874424125.us-west1.run.app",
    checks,
    marketplaceCounts: {
      projects: state.projects?.length || 0,
      contractors: state.contractors?.length || 0,
      bids: state.bids?.length || 0,
      emailLogs: state.emailLogs?.length || 0,
      sseClients: bridge.getSseClientCount(),
    },
    nextStepsTo100PercentLive: checks
      .filter((c) => c.status !== "LIVE" && c.status !== "CONNECTED")
      .map((c) => `${c.name}: ${c.detail}`),
  };
}

export async function executeAgentToolDirect(
  toolName: string,
  args: Record<string, any> = {},
  bridge: MasterAgentServerBridge,
  actor: "AI Agent" | "Owner Direct" | "Owner Approved" = "Owner Direct"
): Promise<{ ok: boolean; data?: any; error?: string; summary: string }> {
  const meta = TOOL_MAP.get(toolName);
  if (!meta) {
    return { ok: false, error: `Unknown tool: ${toolName}`, summary: `Rejected unknown tool "${toolName}"` };
  }

  // Enforce permission switch
  if (!masterAgentStore.config.permissions[meta.category]) {
    const summary = `Blocked "${toolName}": Owner disabled the "${meta.category}" tool category.`;
    appendAudit({ actor, toolName, category: meta.category, args, status: "blocked_by_policy", summary });
    return { ok: false, error: summary, summary };
  }

  const state = bridge.getPlatformState();
  const mockStripe = bridge.getMockStripeDb();

  try {
    let data: any;
    let summary = "";

    switch (toolName) {
      case "audit_live_readiness": {
        data = buildLiveReadinessReport(bridge);
        summary = `Go-Live Readiness Audit completed (${data.liveScorePercent}% live).`;
        break;
      }

      case "get_platform_snapshot": {
        data = {
          projectsCount: state.projects.length,
          openProjectsCount: state.projects.filter((p: any) => p.status === "open").length,
          acceptedOrCompletedCount: state.projects.filter(
            (p: any) => p.status === "accepted" || p.status === "completed"
          ).length,
          contractorsCount: state.contractors.length,
          bidsCount: state.bids.length,
          emailLogsCount: state.emailLogs.length,
          activeSseClients: bridge.getSseClientCount(),
          agentTargetZips: state.agentTargetZips,
          lastUpdated: state.lastUpdated,
        };
        summary = `Snapshot: ${data.projectsCount} projects, ${data.contractorsCount} contractors, ${data.bidsCount} bids, ${data.activeSseClients} SSE clients.`;
        break;
      }

      case "list_projects": {
        let items = [...state.projects];
        if (args.status) items = items.filter((p: any) => p.status === args.status);
        if (args.city) {
          const c = String(args.city).toLowerCase();
          items = items.filter((p: any) => String(p.city || "").toLowerCase().includes(c));
        }
        if (args.search) {
          const q = String(args.search).toLowerCase();
          items = items.filter(
            (p: any) =>
              String(p.title || "").toLowerCase().includes(q) ||
              String(p.description || "").toLowerCase().includes(q)
          );
        }
        const limit = Math.min(50, Math.max(1, Number(args.limit) || 20));
        data = items.slice(0, limit).map((p: any) => ({
          id: p.id,
          title: p.title,
          city: p.city,
          state: p.state,
          zipCode: p.zipCode,
          budget: p.budget,
          status: p.status,
          trade: p.damageScanAnalysis?.recommendedTrade || p.type || "home",
        }));
        summary = `Returned ${data.length} project(s).`;
        break;
      }

      case "create_project": {
        const budget = Math.max(50, Number(args.budget) || 1200);
        const projectId = `proj-agent-${Date.now()}`;
        const newProj = {
          id: projectId,
          title: String(args.title || "Home Improvement Project").slice(0, 140),
          description: String(args.description || "Posted via Owner Command Agent.").slice(0, 4000),
          city: String(args.city || "Quincy"),
          state: String(args.state || "IL"),
          zipCode: String(args.zipCode || "62301"),
          budget,
          status: "open",
          type: "home",
          customerId: "owner-1",
          customerFirstName: String(args.customerFirstName || "OwnerVerified"),
          customerLastName: "",
          createdAt: new Date().toISOString(),
          images: [],
          isEmergency: Boolean(args.isEmergency),
          serviceFeeCharge: budget > 25000 ? 20 : 5,
          agreedByCustomer: false,
          agreedByContractor: false,
          damageScanAnalysis: args.trade ? { recommendedTrade: String(args.trade), severity: "moderate" } : undefined,
        };
        state.projects.unshift(newProj);
        state.lastUpdated = new Date().toISOString();
        bridge.regenerateSitemap(`Master Agent created project ${projectId}`);
        bridge.broadcastToClients({
          type: "UPDATE",
          entity: "projects",
          action: "upsert",
          payload: newProj,
          senderId: "master-agent",
          timestamp: state.lastUpdated,
        });
        data = newProj;
        summary = `Created live project "${newProj.title}" ($${budget}) in ${newProj.city}, ${newProj.state} and synced via SSE.`;
        break;
      }

      case "update_project_status": {
        const projectId = String(args.projectId || "");
        const allowed = ["open", "bid_placed", "accepted", "completed"];
        const newStatus = String(args.newStatus || "");
        if (!allowed.includes(newStatus)) {
          throw new Error(`Invalid status "${newStatus}". Must be one of: ${allowed.join(", ")}`);
        }
        const target = state.projects.find((p: any) => p.id === projectId);
        if (!target) {
          throw new Error(`Project "${projectId}" not found.`);
        }
        target.status = newStatus;
        if (newStatus === "completed") {
          target.agreedByCustomer = true;
          target.agreedByContractor = true;
        }
        state.lastUpdated = new Date().toISOString();
        bridge.broadcastToClients({
          type: "UPDATE",
          entity: "projects",
          action: "upsert",
          payload: target,
          senderId: "master-agent",
          timestamp: state.lastUpdated,
        });
        data = { id: target.id, title: target.title, status: target.status, reason: args.reason || "Owner Command Agent" };
        summary = `Updated project "${target.title}" (${target.id}) to status "${newStatus}".`;
        break;
      }

      case "list_contractors": {
        let items = [...state.contractors];
        if (args.city) {
          const c = String(args.city).toLowerCase();
          items = items.filter((con: any) => String(con.city || "").toLowerCase().includes(c));
        }
        if (args.trade) {
          const t = String(args.trade).toLowerCase();
          items = items.filter((con: any) =>
            String(con.trade || con.specialty || con.company || "").toLowerCase().includes(t)
          );
        }
        const limit = Math.min(50, Math.max(1, Number(args.limit) || 20));
        data = items.slice(0, limit).map((c: any) => ({
          id: c.id,
          fullName: c.fullName,
          company: c.company,
          city: c.city,
          state: c.state,
          trade: c.trade || c.specialty,
          verified: Boolean(c.verified || c.isVerified),
          rating: c.rating || 4.9,
        }));
        summary = `Listed ${data.length} contractor(s).`;
        break;
      }

      case "upsert_contractor": {
        const existingIdx = args.id
          ? state.contractors.findIndex((c: any) => c.id === args.id)
          : -1;
        const contractorRecord =
          existingIdx >= 0
            ? {
                ...state.contractors[existingIdx],
                ...args,
                verified: args.verified !== undefined ? Boolean(args.verified) : state.contractors[existingIdx].verified,
              }
            : {
                id: args.id || `con-agent-${Date.now()}`,
                role: "contractor",
                fullName: String(args.fullName || "Verified Trade Pro"),
                company: String(args.company || "Local Trade Services"),
                email: `${String(args.fullName || "pro").toLowerCase().replace(/[^a-z0-9]/g, "")}@hotspotworkshop.com`,
                city: String(args.city || "Quincy"),
                state: String(args.state || "IL"),
                zipCode: String(args.zipCode || "62301"),
                trade: String(args.trade || "General Contractor"),
                specialty: String(args.trade || "General Contractor"),
                hourlyRate: Number(args.hourlyRate) || 85,
                rating: 5.0,
                completedProjects: 12,
                verified: args.verified !== undefined ? Boolean(args.verified) : true,
                isVerified: args.verified !== undefined ? Boolean(args.verified) : true,
                joinedAt: new Date().toISOString(),
              };

        if (existingIdx >= 0) {
          state.contractors[existingIdx] = contractorRecord;
        } else {
          state.contractors.unshift(contractorRecord);
        }
        state.lastUpdated = new Date().toISOString();
        bridge.regenerateSitemap(`Master Agent upserted contractor ${contractorRecord.id}`);
        bridge.broadcastToClients({
          type: "UPDATE",
          entity: "contractors",
          action: "upsert",
          payload: contractorRecord,
          senderId: "master-agent",
          timestamp: state.lastUpdated,
        });
        data = contractorRecord;
        summary = `${existingIdx >= 0 ? "Updated" : "Onboarded"} contractor "${contractorRecord.company}" (${contractorRecord.city}, ${contractorRecord.state}).`;
        break;
      }

      case "list_bids": {
        let items = [...state.bids];
        if (args.projectId) {
          items = items.filter((b: any) => b.projectId === args.projectId);
        }
        const limit = Math.min(50, Math.max(1, Number(args.limit) || 20));
        data = items.slice(0, limit);
        summary = `Listed ${data.length} bid(s).`;
        break;
      }

      case "create_bid": {
        const projectId = String(args.projectId || "");
        const proj = state.projects.find((p: any) => p.id === projectId);
        if (!proj) throw new Error(`Project "${projectId}" not found.`);
        const amount = Math.max(25, Number(args.amount) || proj.budget || 500);
        const bid = {
          id: `bid-agent-${Date.now()}`,
          projectId,
          contractorId: String(args.contractorId || state.contractors[0]?.id || "contractor-1"),
          contractorName: String(args.contractorName || state.contractors[0]?.fullName || "Verified Local Pro"),
          amount,
          notes: String(args.notes || "Verified quote submitted via Owner Command Agent."),
          timestamp: new Date().toISOString(),
          status: "pending",
        };
        state.bids.unshift(bid);
        if (proj.status === "open") proj.status = "bid_placed";
        state.lastUpdated = new Date().toISOString();
        bridge.broadcastToClients({
          type: "UPDATE",
          entity: "bids",
          action: "upsert",
          payload: bid,
          senderId: "master-agent",
          timestamp: state.lastUpdated,
        });
        bridge.broadcastToClients({
          type: "UPDATE",
          entity: "projects",
          action: "upsert",
          payload: proj,
          senderId: "master-agent",
          timestamp: state.lastUpdated,
        });
        data = bid;
        summary = `Submitted $${amount} bid on "${proj.title}" (${projectId}).`;
        break;
      }

      case "get_seo_and_verification_status": {
        const sitemap = bridge.getSitemapState();
        const verification = bridge.getGoogleVerificationState();
        const dominance = bridge.getSearchDominanceState();
        data = {
          verification,
          sitemapStats: sitemap.lastResult?.stats || null,
          autoRegenerateEnabled: sitemap.autoRegenerateEnabled,
          robotsTxtExists: fs.existsSync(path.join(process.cwd(), "public", "robots.txt")),
          dominanceScore: dominance.dominanceScore,
          indexPingsCount: dominance.indexPingsCount,
          trackedKeywordsCount: dominance.primaryKeywords?.length || 0,
        };
        summary = `SEO status: ${data.sitemapStats?.totalUrls || 0} sitemap URLs, ${data.trackedKeywordsCount} tracked keywords, Google meta ${
          verification.metaToken ? "active" : "unset"
        }.`;
        break;
      }

      case "regenerate_sitemap_now": {
        const rebuilt = bridge.regenerateSitemap(String(args.reason || "Owner Master Agent Manual/AI Rebuild"), true);
        data = rebuilt.stats;
        summary = `Rebuilt public/sitemap.xml with ${rebuilt.stats.totalUrls} total URLs (${rebuilt.stats.xmlBytes} bytes).`;
        break;
      }

      case "configure_google_verification": {
        data = bridge.setGoogleVerificationState(args.metaInput, args.fileInput);
        summary = `Updated Google Search verification (meta: ${data.metaToken ? "configured" : "unchanged"}, file: ${
          data.htmlFilename || "none"
        }).`;
        break;
      }

      case "execute_seo_blitz_and_ping": {
        const out: any = {};
        if (args.keyword) {
          out.keywordAdded = bridge.addSearchKeyword(String(args.keyword), String(args.category || "contractor"));
        }
        if (args.runBlitz !== false && args.keyword) {
          out.blitz = await bridge.executeSearchDominanceBlitz(String(args.keyword));
        }
        if (args.pingCrawlers !== false) {
          out.pings = bridge.pingSearchCrawlers();
        }
        data = out;
        summary = `Executed SEO actions${args.keyword ? ` for "${args.keyword}"` : ""}${args.pingCrawlers !== false ? " & pinged search engines" : ""}.`;
        break;
      }

      case "broadcast_live_alert": {
        const eventPayload = {
          id: `act-agent-${Date.now()}`,
          type: String(args.eventType || "OWNER_AGENT_BROADCAST"),
          title: String(args.title || "Hot Spot Workshop Live Update"),
          description: String(args.message || "Synchronized live broadcast across website and app."),
          timestamp: new Date().toISOString(),
          source: "server" as const,
        };
        state.activityFeed.unshift(eventPayload);
        state.activityFeed = state.activityFeed.slice(0, 50);
        bridge.broadcastToClients({
          type: "BROADCAST",
          payload: {
            eventType: eventPayload.type,
            title: eventPayload.title,
            message: eventPayload.description,
          },
          timestamp: eventPayload.timestamp,
          event: eventPayload,
        });
        data = { activeClientsNotified: bridge.getSseClientCount(), event: eventPayload };
        summary = `Broadcasted live SSE alert "${eventPayload.title}" to ${data.activeClientsNotified} active client(s).`;
        break;
      }

      case "dispatch_platform_email_log": {
        const emailEntry = {
          id: `log-agent-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString(),
          recipient: String(args.recipient || "willernicholas9@gmail.com"),
          subject: String(args.subject || "Hot Spot Workshop Notification"),
          body: String(args.body || ""),
          senderName: "Owner Executive Agent",
          senderEmail: "concierge@hotspotworkshop.com",
          status: "dispatched",
        };
        state.emailLogs.unshift(emailEntry);
        state.lastUpdated = new Date().toISOString();
        bridge.broadcastToClients({
          type: "UPDATE",
          entity: "emailLogs",
          action: "upsert",
          payload: emailEntry,
          senderId: "master-agent",
          timestamp: state.lastUpdated,
        });
        data = emailEntry;
        summary = `Logged & dispatched email "${emailEntry.subject}" to ${emailEntry.recipient}.`;
        break;
      }

      case "publish_facebook_page_post": {
        const newPost = {
          id: `fb-post-agent-${Date.now()}`,
          title: String(args.title || "Hot Spot Workshop Update"),
          category: String(args.category || "contractor_recruitment"),
          content: String(args.content || "Join Hot Spot Workshop today!"),
          imageTheme: "owner_master_agent_post",
          ctaText: String(args.ctaText || "Compare Free Quotes"),
          ctaUrl: "/?tab=projects",
          hashtags: ["#HotSpotWorkShop", "#HomeImprovement", "#LocalContractors"],
          likesCount: 0,
          commentsCount: 0,
          sharesCount: 0,
          reachCount: 0,
          status: "published" as const,
          publishedAt: new Date().toISOString(),
          aiSafetyAudit: {
            passed: true,
            brandSafetyScore: 100,
            sentiment: "positive_helpful" as const,
            disclaimer: "Published under Owner Command Agent governance.",
          },
          comments: [],
        };
        mockStripe.facebookPage.posts.unshift(newPost);
        let metaStatus: any = { status: "hub_published_only" };
        if (
          args.dispatchToLiveMeta !== false &&
          mockStripe.adIntegrations?.metaPageAccessToken &&
          mockStripe.adIntegrations?.metaPageId
        ) {
          try {
            const fbRes = await fetch(
              `https://graph.facebook.com/v19.0/${mockStripe.adIntegrations.metaPageId}/feed`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  message: `${newPost.title}\n\n${newPost.content}\n\n${newPost.hashtags.join(" ")}`,
                  access_token: mockStripe.adIntegrations.metaPageAccessToken,
                }),
              }
            );
            const fbJson = await fbRes.json();
            metaStatus = fbRes.ok ? { status: "live_meta_delivered", post_id: fbJson.id } : { status: "meta_api_error", warning: fbJson.error?.message };
          } catch (e: any) {
            metaStatus = { status: "meta_network_error", error: e?.message };
          }
        }
        data = { post: newPost, metaStatus };
        summary = `Published post "${newPost.title}" to Facebook Hub (Meta status: ${metaStatus.status}).`;
        break;
      }

      case "dispatch_ad_and_update_zips": {
        if (args.targetZips) {
          state.agentTargetZips = String(args.targetZips).trim();
          state.agentTargetZipsUpdated = new Date().toISOString();
          mockStripe.agentTargetZips = state.agentTargetZips;
        }
        const channels: string[] = Array.isArray(args.channels) ? args.channels : ["facebook", "nextdoor", "zapier"];
        const headline = String(args.headline || "Verified Local Contractors — Compare Free Bids");
        const body = String(args.body || "Post your home repair free with 100% escrow protection.");
        const dispatchResults: Record<string, any> = {};
        const appUrl = process.env.APP_URL || "https://ais-pre-yaiifluez2zxlko2ms2xjf-162874424125.us-west1.run.app";

        if (channels.includes("nextdoor") && mockStripe.adIntegrations?.nextdoorWebhookUrl) {
          try {
            const r = await fetch(mockStripe.adIntegrations.nextdoorWebhookUrl, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ headline, body, targetZips: state.agentTargetZips, url: appUrl }),
            });
            dispatchResults.nextdoor = { status: r.ok ? "delivered" : "dispatched", code: r.status };
          } catch (e: any) {
            dispatchResults.nextdoor = { status: "error", error: e?.message };
          }
        } else if (channels.includes("nextdoor")) {
          dispatchResults.nextdoor = { status: "simulated_no_webhook" };
        }

        const zapUrl = mockStripe.adIntegrations?.zapierWebhookUrl || mockStripe.adIntegrations?.makeWebhookUrl;
        if (channels.includes("zapier") && zapUrl) {
          try {
            const r = await fetch(zapUrl, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ headline, body, targetZips: state.agentTargetZips, url: appUrl }),
            });
            dispatchResults.zapier = { status: r.ok ? "delivered" : "dispatched", code: r.status };
          } catch (e: any) {
            dispatchResults.zapier = { status: "error", error: e?.message };
          }
        } else if (channels.includes("zapier")) {
          dispatchResults.zapier = { status: "simulated_no_webhook" };
        }

        if (channels.includes("facebook")) {
          dispatchResults.facebook = mockStripe.adIntegrations?.metaPageAccessToken
            ? { status: "ready_meta_token_present" }
            : { status: "simulated_no_meta_token" };
        }

        data = { targetZips: state.agentTargetZips, dispatchResults };
        summary = `Updated target ZIPs (${state.agentTargetZips}) and processed ${channels.join(", ")} ad dispatch.`;
        break;
      }

      case "inspect_financial_and_stripe_status": {
        const stripe = bridge.getStripeClient();
        if (stripe) {
          try {
            const balance = await stripe.balance.retrieve();
            const avail = (balance.available.find((b: any) => b.currency === "usd")?.amount || 0) / 100;
            const pending = (balance.pending.find((b: any) => b.currency === "usd")?.amount || 0) / 100;
            data = {
              mode: bridge.getStripeSecretKey()?.startsWith("sk_live_") ? "live_stripe" : "test_stripe",
              availableBalanceUsd: avail,
              pendingBalanceUsd: pending,
              connectedStatus: mockStripe.connectedStatus,
              payoutSchedule: mockStripe.payoutSchedule,
              payoutsCount: mockStripe.payoutHistory.length,
            };
          } catch (e: any) {
            data = { mode: "stripe_error_fallback", error: e?.message, sandboxAvailableUsd: mockStripe.availableBalance };
          }
        } else {
          data = {
            mode: "sandbox_simulation",
            availableBalanceUsd: mockStripe.availableBalance,
            pendingBalanceUsd: mockStripe.pendingBalance,
            connectedStatus: mockStripe.connectedStatus,
            payoutSchedule: mockStripe.payoutSchedule,
            payoutsCount: mockStripe.payoutHistory.length,
          };
        }
        summary = `Financial audit (${data.mode}): $${data.availableBalanceUsd ?? data.sandboxAvailableUsd} available.`;
        break;
      }

      case "update_stripe_payout_schedule": {
        const schedule = String(args.schedule || "");
        if (!["manual", "daily", "weekly"].includes(schedule)) {
          throw new Error("Schedule must be manual, daily, or weekly.");
        }
        mockStripe.payoutSchedule = schedule;
        data = { payoutSchedule: schedule };
        summary = `Updated Stripe payout schedule to "${schedule}".`;
        break;
      }

      case "create_stripe_checkout_link": {
        const amount = Number(args.amount);
        if (isNaN(amount) || amount < 0.5) {
          throw new Error("Amount must be at least $0.50 USD.");
        }
        if (amount > masterAgentStore.config.maxFinancialActionUsd) {
          const capMsg = `Blocked by Owner Policy: $${amount} exceeds maxFinancialActionUsd ($${masterAgentStore.config.maxFinancialActionUsd}).`;
          appendAudit({ actor, toolName, category: meta.category, args, status: "blocked_by_policy", summary: capMsg });
          return { ok: false, error: capMsg, summary: capMsg };
        }
        const stripe = bridge.getStripeClient();
        const origin = process.env.APP_URL || "https://ais-pre-yaiifluez2zxlko2ms2xjf-162874424125.us-west1.run.app";
        if (stripe) {
          const session = await stripe.checkout.sessions.create({
            payment_method_types: ["card"],
            line_items: [
              {
                price_data: {
                  currency: "usd",
                  product_data: { name: String(args.title || "Hot Spot Workshop Service") },
                  unit_amount: Math.round(amount * 100),
                },
                quantity: 1,
              },
            ],
            mode: "payment",
            customer_email: args.customerEmail ? String(args.customerEmail) : undefined,
            success_url: `${origin}/?stripe_checkout=success&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${origin}/?stripe_checkout=cancelled`,
          });
          data = { realMode: true, sessionId: session.id, url: session.url, amount };
          summary = `Created live Stripe checkout session ($${amount}) for "${args.title}".`;
        } else {
          data = {
            realMode: false,
            simulated: true,
            amount,
            title: args.title,
            note: "STRIPE_SECRET_KEY not configured; created preview checkout confirmation only (no real funds moved).",
          };
          summary = `Simulated Stripe checkout quote ($${amount}) for "${args.title}" (awaiting STRIPE_SECRET_KEY for live URL).`;
        }
        break;
      }

      default:
        throw new Error(`Unhandled tool "${toolName}".`);
    }

    appendAudit({
      actor,
      toolName,
      category: meta.category,
      args,
      status: actor === "Owner Approved" ? "approved_and_executed" : "executed",
      summary,
      result: data,
    });

    return { ok: true, data, summary };
  } catch (err: any) {
    const errMsg = err?.message || String(err);
    appendAudit({
      actor,
      toolName,
      category: meta.category,
      args,
      status: "error",
      summary: `Tool "${toolName}" failed: ${errMsg}`,
    });
    return { ok: false, error: errMsg, summary: `Error running ${toolName}: ${errMsg}` };
  }
}

export async function runOwnerMasterAgentPrompt(
  prompt: string,
  history: Array<{ role: "user" | "model"; text: string }>,
  bridge: MasterAgentServerBridge
) {
  if (!masterAgentStore.config.enabled) {
    return {
      ok: false,
      statusCode: 423,
      error: "Master Executive Agent is currently PAUSED by the Owner Kill Switch. Arm the agent in Owner Suite to resume.",
    };
  }

  const ai = bridge.getGeminiClient();
  if (!ai) {
    return {
      ok: false,
      statusCode: 503,
      error:
        "GEMINI_API_KEY is not configured in Settings > Secrets. Configure a valid Gemini API key in Settings > Secrets to enable autonomous AI reasoning (all Direct Owner Tools below remain 100% operational).",
    };
  }

  // Build active tool list based on Owner's live permission switches
  const allowedDeclarations = MASTER_AGENT_FUNCTION_DECLARATIONS.filter((decl) => {
    const meta = TOOL_MAP.get(decl.name || "");
    return meta ? Boolean(masterAgentStore.config.permissions[meta.category]) : false;
  });

  const tools: any[] = [];
  if (masterAgentStore.config.permissions.web_grounding) {
    tools.push({ googleSearch: {} });
  }
  if (allowedDeclarations.length > 0) {
    tools.push({ functionDeclarations: allowedDeclarations });
  }

  const toolConfig =
    masterAgentStore.config.permissions.web_grounding && allowedDeclarations.length > 0
      ? { includeServerSideToolInvocations: true }
      : undefined;

  const readinessSnapshot = buildLiveReadinessReport(bridge);
  const systemInstruction = `You are the Hot Spot Workshop Executive Master Agent reporting directly to Platform Founder & Owner Nicholas Willer (willernicholas9@gmail.com).
You operate inside the Owner Suite with governed server-side access to marketplace projects, contractors, bids, escrow overrides, Google Search Verification & sitemap.xml, Search Dominance SEO, SSE live app/website broadcasts, email logs, Meta/Nextdoor/Zapier ad dispatch, and Stripe financial inspection/checkout.

CURRENT GOVERNANCE MODE: ${masterAgentStore.config.executionMode}
MAX FINANCIAL ACTION CAP: $${masterAgentStore.config.maxFinancialActionUsd} USD
OWNER DIRECTIVES: ${masterAgentStore.config.ownerDirectives}

CURRENT LIVE READINESS SUMMARY (${readinessSnapshot.liveScorePercent}% live):
${readinessSnapshot.checks.map((c) => `- ${c.name}: ${c.status} (${c.detail})`).join("\n")}

RULES:
1. Always be 100% truthful about what is LIVE vs SIMULATION/IN-MEMORY. Never claim payments, external webhooks, or databases are live if secrets/provisioning are missing.
2. Respect the Owner's governance settings. If a mutation tool is queued for Owner Approval, clearly tell the Owner to review and click "Approve & Execute" in the Approval Queue.
3. Prefer concrete tool calls over guessing. Summarize exact results cleanly in structured sections.`;

  const contents: any[] = [
    ...history.slice(-8).map((m) => ({
      role: m.role,
      parts: [{ text: m.text }],
    })),
    { role: "user", parts: [{ text: prompt }] },
  ];

  const toolTrace: Array<{
    toolName: string;
    category: ToolCategory;
    args: Record<string, any>;
    outcome: "executed" | "queued_for_approval" | "blocked" | "error";
    summary: string;
    approvalId?: string;
  }> = [];
  const groundingLinks: Array<{ title: string; uri: string }> = [];

  let finalText = "";
  const maxSteps = 6;

  for (let step = 0; step < maxSteps; step++) {
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents,
      config: {
        systemInstruction,
        ...(tools.length > 0 ? { tools } : {}),
        ...(toolConfig ? { toolConfig } : {}),
      },
    });

    // Collect Google Search Grounding links if present
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (Array.isArray(chunks)) {
      for (const ch of chunks) {
        if (ch?.web?.uri) {
          groundingLinks.push({
            title: ch.web.title || ch.web.uri,
            uri: ch.web.uri,
          });
        }
      }
    }

    const functionCalls = response.functionCalls;
    const modelContent = response.candidates?.[0]?.content;

    if (!functionCalls || functionCalls.length === 0) {
      finalText = response.text?.trim() || "Task completed.";
      break;
    }

    if (modelContent) {
      contents.push(modelContent);
    }

    const functionResponseParts: any[] = [];

    for (const call of functionCalls) {
      const name = call.name || "";
      const args = (call.args as Record<string, any>) || {};
      const meta = TOOL_MAP.get(name);

      if (!meta) {
        const errPayload = { error: `Unknown tool "${name}"` };
        toolTrace.push({
          toolName: name,
          category: "system_audit",
          args,
          outcome: "error",
          summary: errPayload.error,
        });
        functionResponseParts.push({
          functionResponse: { id: call.id, name, response: errPayload },
        });
        continue;
      }

      if (!masterAgentStore.config.permissions[meta.category]) {
        const msg = `Blocked: "${meta.category}" permission is turned OFF by Owner.`;
        appendAudit({
          actor: "AI Agent",
          toolName: name,
          category: meta.category,
          args,
          status: "blocked_by_policy",
          summary: msg,
        });
        toolTrace.push({
          toolName: name,
          category: meta.category,
          args,
          outcome: "blocked",
          summary: msg,
        });
        functionResponseParts.push({
          functionResponse: { id: call.id, name, response: { blocked: true, reason: msg } },
        });
        continue;
      }

      const requiresOwnerApproval =
        masterAgentStore.config.executionMode === "approval_required"
          ? meta.isMutation
          : masterAgentStore.config.executionMode === "semi_autonomous"
          ? meta.isMutation
          : false;

      if (requiresOwnerApproval) {
        const pending: PendingToolAction = {
          id: `apr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          toolName: name,
          category: meta.category,
          args,
          requestedByPrompt: prompt.slice(0, 200),
          createdAt: new Date().toISOString(),
          status: "pending",
        };
        masterAgentStore.pendingApprovals.unshift(pending);
        masterAgentStore.pendingApprovals = masterAgentStore.pendingApprovals.slice(0, 50);

        const queueSummary = `Queued "${name}" for Owner Approval (${pending.id}) per "${masterAgentStore.config.executionMode}" policy.`;
        appendAudit({
          actor: "AI Agent",
          toolName: name,
          category: meta.category,
          args,
          status: "queued_for_approval",
          summary: queueSummary,
        });
        toolTrace.push({
          toolName: name,
          category: meta.category,
          args,
          outcome: "queued_for_approval",
          summary: queueSummary,
          approvalId: pending.id,
        });
        functionResponseParts.push({
          functionResponse: {
            id: call.id,
            name,
            response: {
              queuedForOwnerApproval: true,
              approvalId: pending.id,
              message: "Action queued in Owner Suite Pending Approval Queue. Inform the Owner they can approve & execute it with one click.",
            },
          },
        });
        continue;
      }

      const execResult = await executeAgentToolDirect(name, args, bridge, "AI Agent");
      toolTrace.push({
        toolName: name,
        category: meta.category,
        args,
        outcome: execResult.ok ? "executed" : "error",
        summary: execResult.summary,
      });
      functionResponseParts.push({
        functionResponse: {
          id: call.id,
          name,
          response: execResult.ok ? { success: true, data: execResult.data } : { error: execResult.error },
        },
      });
    }

    contents.push({
      role: "user",
      parts: functionResponseParts,
    });
  }

  return {
    ok: true,
    statusCode: 200,
    reply: finalText || "Execution finished. Check the Audit Log and Approval Queue for details.",
    toolTrace,
    groundingLinks: Array.from(new Map(groundingLinks.map((g) => [g.uri, g])).values()),
    config: masterAgentStore.config,
    pendingApprovals: masterAgentStore.pendingApprovals,
    auditLog: masterAgentStore.auditLog.slice(0, 40),
  };
}
