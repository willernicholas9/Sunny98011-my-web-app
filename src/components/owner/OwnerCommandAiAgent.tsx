import React, { useState, useEffect, useCallback } from "react";
import {
  Bot,
  ShieldCheck,
  ShieldAlert,
  Power,
  Lock,
  Unlock,
  Zap,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Send,
  RefreshCw,
  Sliders,
  Terminal,
  Activity,
  Check,
  X,
  ExternalLink,
  Play,
  Sparkles,
  Globe,
  Wrench,
  Clock,
  ChevronDown,
  ChevronRight,
  ListChecks,
  CreditCard,
  Mail,
  Search,
  Megaphone,
  Smartphone,
  Shield,
  KeyRound,
  ArrowUpRight,
} from "lucide-react";
import { auth } from "../../firebase";
import { VoiceInputButton } from "../VoiceInputButton";

type ToolCategory =
  | "system_audit"
  | "marketplace_ops"
  | "seo_indexing"
  | "communications"
  | "growth_ads"
  | "financial_stripe"
  | "web_grounding";

type ExecutionMode = "approval_required" | "semi_autonomous" | "full_autonomous";

interface GovernanceConfig {
  enabled: boolean;
  executionMode: ExecutionMode;
  maxFinancialActionUsd: number;
  ownerDirectives: string;
  permissions: Record<ToolCategory, boolean>;
  updatedAt: string;
}

interface PendingToolAction {
  id: string;
  toolName: string;
  category: ToolCategory;
  args: Record<string, any>;
  requestedByPrompt: string;
  createdAt: string;
  status: "pending" | "approved" | "rejected";
  resolvedAt?: string;
}

interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  toolName: string;
  category: ToolCategory;
  args: Record<string, any>;
  status: string;
  summary: string;
  result?: any;
}

interface ToolMetadata {
  name: string;
  category: ToolCategory;
  isMutation: boolean;
  description: string;
  sampleArgs: Record<string, any>;
}

interface ReadinessReport {
  liveScorePercent: number;
  appUrl: string;
  checks: Array<{
    id: string;
    name: string;
    status: string;
    detail: string;
  }>;
  marketplaceCounts: {
    projects: number;
    contractors: number;
    bids: number;
    emailLogs: number;
    sseClients: number;
  };
  nextStepsTo100PercentLive: string[];
}

interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: string;
  error?: boolean;
  toolTrace?: Array<{
    toolName: string;
    category: ToolCategory;
    args: Record<string, any>;
    outcome: string;
    summary: string;
    approvalId?: string;
  }>;
  groundingLinks?: Array<{ title: string; uri: string }>;
}

const CATEGORY_LABELS: Record<ToolCategory, { label: string; desc: string }> = {
  system_audit: {
    label: "System Audit & Telemetry",
    desc: "Inspect live readiness, secrets status, SSE clients & marketplace counts",
  },
  marketplace_ops: {
    label: "Marketplace Projects, Bids & Contractors",
    desc: "Create/edit projects, verify/onboard contractors, submit bids & escrow overrides",
  },
  seo_indexing: {
    label: "SEO, Google Verification & Sitemap",
    desc: "Rebuild sitemap.xml, update Google <meta>/html verification, keywords & crawler pings",
  },
  communications: {
    label: "Live App Broadcasts & Email Relay",
    desc: "Push instant SSE alert banners to all connected devices and log system emails",
  },
  growth_ads: {
    label: "Social Posts, Target ZIPs & Ad Webhooks",
    desc: "Publish to HOT SPOT WORK SHOP page & dispatch Meta/Nextdoor/Zapier campaigns",
  },
  financial_stripe: {
    label: "Stripe Balance, Payouts & Checkouts",
    desc: "Audit Stripe live/sandbox balances, update payout schedules & create checkouts",
  },
  web_grounding: {
    label: "Live Google Search Grounding",
    desc: "Research real-time local codes, rebates, competitors & market demand online",
  },
};

const QUICK_COMMANDS = [
  "Run a full Go-Live Readiness Audit across the website, mobile PWA, Stripe, Firebase, and SEO.",
  "Inspect current SEO verification and regenerate sitemap.xml with all active projects and contractors.",
  "Review open projects and contractors, then suggest what actions we need to launch Quincy, IL & Austin.",
  "Broadcast a live welcome & escrow-protection announcement to all connected website and app users.",
];

export interface MasterAgentShortcuts {
  openStripeHub?: () => void;
  openMonetizeHub?: () => void;
  openAuthModal?: () => void;
  openEmailLogs?: () => void;
  openAppStoreModal?: () => void;
  openProjectsFeed?: () => void;
  openGoogleSeo?: () => void;
  openSearchDominance?: () => void;
  openPaidAdsAgent?: () => void;
  openOutreach?: () => void;
  openOverview?: () => void;
  openRecruiter?: () => void;
}

export default function OwnerCommandAiAgent({
  shortcuts,
}: {
  shortcuts?: MasterAgentShortcuts;
}) {
  const [subTab, setSubTab] = useState<
    "checklist" | "command" | "controls" | "tools_readiness" | "audit"
  >("checklist");
  const [loadingState, setLoadingState] = useState(true);
  const [hasGemini, setHasGemini] = useState(false);
  const [config, setConfig] = useState<GovernanceConfig>({
    enabled: true,
    executionMode: "semi_autonomous",
    maxFinancialActionUsd: 500,
    ownerDirectives: "",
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
  });
  const [pendingApprovals, setPendingApprovals] = useState<PendingToolAction[]>([]);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([]);
  const [toolCatalog, setToolCatalog] = useState<ToolMetadata[]>([]);
  const [readiness, setReadiness] = useState<ReadinessReport | null>(null);

  // Command Terminal state
  const [promptInput, setPromptInput] = useState("");
  const [sendingPrompt, setSendingPrompt] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "msg-welcome",
      role: "model",
      text: "Executive Master Agent online. I have server-side tool access to Marketplace Ops, SEO & Google Verification, Sitemap Engine, SSE Live Broadcasts, Multi-Channel Ads, Stripe Finances, and Google Search Grounding — all governed strictly by your Owner Suite Kill Switch, Autonomy Mode, and Tool Permissions.",
      timestamp: new Date().toISOString(),
    },
  ]);

  // Direct Tool Runner state
  const [selectedToolName, setSelectedToolName] = useState<string>("audit_live_readiness");
  const [toolArgsText, setToolArgsText] = useState<string>("{}");
  const [runningTool, setRunningTool] = useState(false);
  const [directToolResult, setDirectToolResult] = useState<any>(null);

  // Governance policy edit state
  const [directivesDraft, setDirectivesDraft] = useState("");
  const [capDraft, setCapDraft] = useState(500);
  const [savingConfig, setSavingConfig] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [expandedAuditId, setExpandedAuditId] = useState<string | null>(null);

  const flashBanner = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(null), 4000);
  };

  const fetchAgentState = useCallback(async () => {
    try {
      setLoadingState(true);
      const res = await fetch("/api/owner/master-agent/state");
      if (res.ok) {
        const data = await res.json();
        setHasGemini(Boolean(data.hasGemini));
        if (data.config) {
          setConfig(data.config);
          setDirectivesDraft(data.config.ownerDirectives || "");
          setCapDraft(data.config.maxFinancialActionUsd ?? 500);
        }
        setPendingApprovals(data.pendingApprovals || []);
        setAuditLog(data.auditLog || []);
        setToolCatalog(data.toolCatalog || []);
        setReadiness(data.readiness || null);
      }
    } catch (err) {
      console.warn("Failed to load Master Agent state:", err);
    } finally {
      setLoadingState(false);
    }
  }, []);

  useEffect(() => {
    fetchAgentState();
  }, [fetchAgentState]);

  const updateGovernance = async (patch: Partial<GovernanceConfig>) => {
    setSavingConfig(true);
    try {
      const res = await fetch("/api/owner/master-agent/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const data = await res.json();
        setConfig(data.config);
        setAuditLog(data.auditLog || []);
        flashBanner("Owner governance controls updated and enforced on server.");
      }
    } catch {
      flashBanner("Could not reach server to update governance controls.");
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSendCommand = async (overridePrompt?: string) => {
    const textToSend = (overridePrompt ?? promptInput).trim();
    if (!textToSend || sendingPrompt) return;

    const userMsg: ChatMessage = {
      id: `msg-u-${Date.now()}`,
      role: "user",
      text: textToSend,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!overridePrompt) setPromptInput("");
    setSendingPrompt(true);

    try {
      const res = await fetch("/api/owner/master-agent/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: textToSend,
          history: nextHistory
            .filter((m) => !m.error && m.id !== "msg-welcome")
            .slice(0, -1)
            .map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json();

      if (data.config) setConfig(data.config);
      if (data.pendingApprovals) setPendingApprovals(data.pendingApprovals);
      if (data.auditLog) setAuditLog(data.auditLog);
      if (data.readiness) setReadiness(data.readiness);

      if (!res.ok || !data.success) {
        setMessages((prev) => [
          ...prev,
          {
            id: `msg-err-${Date.now()}`,
            role: "model",
            text: data.error || `Request returned status ${res.status}.`,
            timestamp: new Date().toISOString(),
            error: true,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `msg-m-${Date.now()}`,
            role: "model",
            text: data.reply,
            timestamp: new Date().toISOString(),
            toolTrace: data.toolTrace,
            groundingLinks: data.groundingLinks,
          },
        ]);
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-err-${Date.now()}`,
          role: "model",
          text: err?.message || "Network error contacting Master Agent endpoint.",
          timestamp: new Date().toISOString(),
          error: true,
        },
      ]);
    } finally {
      setSendingPrompt(false);
    }
  };

  const handleApprovalDecision = async (id: string, action: "approve" | "reject") => {
    try {
      const res = await fetch(`/api/owner/master-agent/approvals/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (data.pendingApprovals) setPendingApprovals(data.pendingApprovals);
      if (data.auditLog) setAuditLog(data.auditLog);
      if (data.readiness) setReadiness(data.readiness);
      if (res.ok) {
        flashBanner(
          action === "approve"
            ? `Approved and executed "${data.item?.toolName}": ${data.execResult?.summary || "Done"}`
            : `Rejected queued action "${data.item?.toolName}".`
        );
      } else {
        flashBanner(data.error || "Failed to process approval.");
      }
    } catch {
      flashBanner("Network error processing approval.");
    }
  };

  const handleBulkApproval = async (action: "approve_all" | "reject_all") => {
    try {
      const res = await fetch("/api/owner/master-agent/approvals-bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (data.pendingApprovals) setPendingApprovals(data.pendingApprovals);
      if (data.auditLog) setAuditLog(data.auditLog);
      if (data.readiness) setReadiness(data.readiness);
      flashBanner(
        action === "approve_all"
          ? `Approved & executed ${data.processedCount || 0} queued action(s).`
          : `Rejected ${data.processedCount || 0} queued action(s).`
      );
    } catch {
      flashBanner("Failed bulk approval action.");
    }
  };

  const handleSelectDirectTool = (name: string) => {
    setSelectedToolName(name);
    const meta = toolCatalog.find((t) => t.name === name);
    setToolArgsText(JSON.stringify(meta?.sampleArgs || {}, null, 2));
    setDirectToolResult(null);
  };

  const handleRunDirectTool = async () => {
    let parsedArgs: Record<string, any> = {};
    try {
      parsedArgs = toolArgsText.trim() ? JSON.parse(toolArgsText) : {};
    } catch {
      setDirectToolResult({ ok: false, error: "Invalid JSON in tool arguments editor." });
      return;
    }
    setRunningTool(true);
    try {
      const res = await fetch("/api/owner/master-agent/execute-tool", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toolName: selectedToolName, args: parsedArgs }),
      });
      const data = await res.json();
      setDirectToolResult(data);
      if (data.readiness) setReadiness(data.readiness);
      if (data.auditLog) setAuditLog(data.auditLog);
      flashBanner(data.summary || `Executed ${selectedToolName}`);
    } catch (err: any) {
      setDirectToolResult({ ok: false, error: err?.message || "Execution failed" });
    } finally {
      setRunningTool(false);
    }
  };

  const pendingOnly = pendingApprovals.filter((p) => p.status === "pending");

  return (
    <div className="space-y-6" id="owner-master-command-agent">
      {/* Founder Root Governance Bar */}
      <div className="bg-zinc-950 text-white rounded-3xl p-6 border border-amber-500/40 shadow-xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div
              className={`w-13 h-13 rounded-2xl flex items-center justify-center shrink-0 border shadow-lg ${
                config.enabled
                  ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-300"
                  : "bg-rose-500/20 border-rose-400/50 text-rose-300"
              }`}
            >
              <Bot className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display font-black text-xl text-white">
                  Executive Live-Ops Master Agent
                </h2>
                <span
                  className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                    config.enabled
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/40"
                      : "bg-rose-500/20 text-rose-300 border-rose-400/40"
                  }`}
                >
                  {config.enabled ? "Armed & Governed" : "Kill Switch Engaged (Paused)"}
                </span>
                <span
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                    hasGemini
                      ? "bg-blue-500/20 text-blue-300 border-blue-400/40"
                      : "bg-amber-500/20 text-amber-300 border-amber-400/40"
                  }`}
                >
                  {hasGemini ? "Gemini 4 Hydrogen Connected" : "Gemini Key Not Set in Secrets"}
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                Full server-side tool access across Marketplace, SEO, Verification, Sitemap, Broadcasts, Ads &amp; Stripe — under complete Founder Nicholas Willer governance.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {readiness && (
              <button
                type="button"
                onClick={() => setSubTab("checklist")}
                className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 px-3.5 py-2 rounded-xl text-xs cursor-pointer transition whitespace-nowrap shrink-0"
                title="Jump to Go-Live Checklist & Shortcuts"
              >
                <span className="text-zinc-400 mr-1.5">Live Readiness:</span>
                <span
                  className={`font-mono font-black tabular-nums ${
                    readiness.liveScorePercent >= 80
                      ? "text-emerald-400"
                      : readiness.liveScorePercent >= 50
                      ? "text-amber-400"
                      : "text-rose-400"
                  }`}
                >
                  {readiness.liveScorePercent}%
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => updateGovernance({ enabled: !config.enabled })}
              disabled={savingConfig}
              id="master-agent-killswitch-btn"
              className={`px-4 py-2.5 rounded-xl text-xs font-black transition flex items-center gap-2 cursor-pointer shadow-md ${
                config.enabled
                  ? "bg-rose-600 hover:bg-rose-700 text-white"
                  : "bg-emerald-500 hover:bg-emerald-600 text-zinc-950"
              }`}
            >
              <Power className="w-4 h-4" />
              <span>{config.enabled ? "Emergency Pause Agent" : "Re-Arm Master Agent"}</span>
            </button>
          </div>
        </div>

        {/* Owner Autonomy Mode Bar */}
        <div className="pt-4 border-t border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 mr-1">
              Owner Authority Mode:
            </span>
            {(
              [
                { id: "approval_required", label: "Strict Approval (Queue Writes)", icon: Lock },
                { id: "semi_autonomous", label: "Semi-Autonomous (Audit Auto + Write Approval)", icon: ShieldCheck },
                { id: "full_autonomous", label: "Full Autonomous (Up to Cap)", icon: Zap },
              ] as const
            ).map((mode) => {
              const Icon = mode.icon;
              const active = config.executionMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => updateGovernance({ executionMode: mode.id })}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                    active
                      ? "bg-amber-500 text-zinc-950 border-amber-400 shadow-sm font-black"
                      : "bg-zinc-900 text-zinc-300 border-zinc-700 hover:bg-zinc-800"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={fetchAgentState}
            disabled={loadingState}
            className="text-xs text-zinc-400 hover:text-white flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingState ? "animate-spin" : ""}`} />
            <span>Sync State</span>
          </button>
        </div>
      </div>

      {statusBanner && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{statusBanner}</span>
        </div>
      )}

      {/* Pending Owner Approvals Queue (Shown prominently whenever actions wait for sign-off) */}
      {pendingOnly.length > 0 && (
        <div className="bg-amber-50 border-2 border-amber-400 rounded-3xl p-5 shadow-md space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0" />
              <div>
                <h3 className="font-display font-black text-sm text-amber-950">
                  Owner Approval Queue ({pendingOnly.length} Action{pendingOnly.length === 1 ? "" : "s"} Awaiting Your Sign-Off)
                </h3>
                <p className="text-[11px] text-amber-800">
                  Review exact parameters before executing on the live website &amp; app.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleBulkApproval("approve_all")}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" /> Approve All
              </button>
              <button
                type="button"
                onClick={() => handleBulkApproval("reject_all")}
                className="px-3 py-1.5 bg-white hover:bg-rose-50 text-rose-700 border border-rose-300 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Reject All
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {pendingOnly.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-amber-200 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-black text-xs text-zinc-900 bg-zinc-100 px-2 py-0.5 rounded-lg">
                      {item.toolName}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">
                      {CATEGORY_LABELS[item.category]?.label || item.category}
                    </span>
                    <span className="text-[10px] text-zinc-500">
                      {new Date(item.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-600 truncate">
                    Trigger prompt: &ldquo;{item.requestedByPrompt}&rdquo;
                  </p>
                  <pre className="text-[11px] font-mono bg-zinc-50 border border-zinc-200 rounded-xl p-2.5 overflow-x-auto text-zinc-800">
                    {JSON.stringify(item.args, null, 2)}
                  </pre>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleApprovalDecision(item.id, "approve")}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Approve &amp; Execute
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApprovalDecision(item.id, "reject")}
                    className="px-3 py-2 bg-zinc-100 hover:bg-rose-100 text-zinc-700 hover:text-rose-800 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sub-Navigation */}
      <div className="flex flex-wrap items-center gap-2 bg-white border border-zinc-200 p-1.5 rounded-2xl">
        {[
          { id: "checklist", label: "Go-Live Checklist & Shortcuts", icon: ListChecks },
          { id: "command", label: "Command Terminal", icon: Terminal },
          { id: "tools_readiness", label: `Direct Tools (${toolCatalog.length}) & Matrix`, icon: Wrench },
          { id: "controls", label: "Permissions & Policy Guardrails", icon: Sliders },
          { id: "audit", label: `Execution Audit Log (${auditLog.length})`, icon: Activity },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? "bg-zinc-900 text-white shadow-sm"
                  : "text-zinc-600 hover:bg-zinc-100"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* GO-LIVE CHECKLIST WITH DIRECT SHORTCUTS */}
      {subTab === "checklist" && (() => {
        const findCheck = (id: string) => readiness?.checks?.find((c) => c.id === id);
        const firebaseCheck = findCheck("persistent_database");
        const stripeCheck = findCheck("stripe_payments");
        const geminiCheck = findCheck("gemini_ai");
        const seoCheck = findCheck("google_seo_verification");
        const emailCheck = findCheck("email_delivery");
        const adsCheck = findCheck("external_ad_webhooks");
        const sseCheck = findCheck("realtime_sse");
        const signedInEmail = auth.currentUser?.email || "";
        const isGoogleSignedIn = Boolean(auth.currentUser && auth.currentUser.emailVerified);

        const runShortcutTool = async (toolName: string, args: Record<string, any> = {}) => {
          setSelectedToolName(toolName);
          setToolArgsText(JSON.stringify(args, null, 2));
          setRunningTool(true);
          try {
            const res = await fetch("/api/owner/master-agent/execute-tool", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ toolName, args }),
            });
            const data = await res.json();
            setDirectToolResult(data);
            if (data.readiness) setReadiness(data.readiness);
            if (data.auditLog) setAuditLog(data.auditLog);
            flashBanner(data.summary || `Completed ${toolName}`);
          } catch {
            flashBanner(`Could not execute ${toolName}.`);
          } finally {
            setRunningTool(false);
          }
        };

        const checklistItems: Array<{
          id: string;
          step: string;
          title: string;
          statusLabel: string;
          state: "done" | "action_needed" | "optional";
          detail: string;
          primaryLabel: string;
          onPrimary: () => void;
          secondaryLabel?: string;
          onSecondary?: () => void;
          icon: any;
        }> = [
          {
            id: "stripe",
            step: "01",
            title: "Connect Live Stripe Keys for Real Payments & Payouts",
            statusLabel:
              stripeCheck?.status === "LIVE"
                ? "Live Stripe Active"
                : stripeCheck?.status === "TEST_KEY"
                ? "Test Key Active (Switch to sk_live_)"
                : "Action Needed (Sandbox Mode)",
            state: stripeCheck?.status === "LIVE" ? "done" : "action_needed",
            detail:
              stripeCheck?.status === "LIVE"
                ? "Live Stripe checkout and payout endpoints are ready for real transactions."
                : "Add live STRIPE_SECRET_KEY (sk_live_...) and VITE_STRIPE_PUBLISHABLE_KEY (pk_live_...) in AI Studio Settings > Secrets, then verify your connected payout account.",
            primaryLabel: "Open Stripe Banking Center",
            onPrimary: () => shortcuts?.openStripeHub?.(),
            secondaryLabel: "Audit Stripe Status",
            onSecondary: () => runShortcutTool("inspect_financial_and_stripe_status", {}),
            icon: CreditCard,
          },
          {
            id: "gemini",
            step: "02",
            title: "Set GEMINI_API_KEY for Live AI Agent, Quotes & Damage Scanner",
            statusLabel: geminiCheck?.status === "LIVE" ? "Live Gemini Connected" : "Action Needed (Secret Unset)",
            state: geminiCheck?.status === "LIVE" ? "done" : "action_needed",
            detail:
              geminiCheck?.status === "LIVE"
                ? "Server-side Gemini 4 Hydrogen and Google Search grounding are active."
                : "Add GEMINI_API_KEY in AI Studio Settings > Secrets to enable autonomous Master Agent chat, AI price estimator, and photo damage scanning.",
            primaryLabel: geminiCheck?.status === "LIVE" ? "Open AI Command Terminal" : "Open Direct Tools (Works Now)",
            onPrimary: () => setSubTab(geminiCheck?.status === "LIVE" ? "command" : "tools_readiness"),
            secondaryLabel: "Run Live Audit",
            onSecondary: () => runShortcutTool("audit_live_readiness", {}),
            icon: KeyRound,
          },
          {
            id: "email_smtp",
            step: "03",
            title: "Wire Live Transactional Email Provider (Resend / Webhook)",
            statusLabel:
              emailCheck?.status === "LIVE"
                ? "Live Email Delivery Active"
                : "Action Needed (Relay Ready — Add Secret)",
            state: emailCheck?.status === "LIVE" ? "done" : "action_needed",
            detail:
              emailCheck?.status === "LIVE"
                ? emailCheck.detail
                : "Server route /api/email/send is ready. Add RESEND_API_KEY (plus optional EMAIL_FROM_ADDRESS) or EMAIL_WEBHOOK_URL in AI Studio Settings > Secrets to deliver real inbox emails.",
            primaryLabel: "Open Email Relay & Send Test",
            onPrimary: () => shortcuts?.openEmailLogs?.(),
            secondaryLabel: "Open Outreach Campaigns",
            onSecondary: () => shortcuts?.openOutreach?.(),
            icon: Mail,
          },
          {
            id: "firebase_auth_test",
            step: "04",
            title: "Firebase Auth & Cloud Firestore Rules Verification",
            statusLabel:
              firebaseCheck?.status === "LIVE" && isGoogleSignedIn
                ? `Live & Signed In (${signedInEmail})`
                : firebaseCheck?.status === "LIVE"
                ? "Deployed — Sign In with Google to Verify"
                : "Not Provisioned",
            state: firebaseCheck?.status === "LIVE" && isGoogleSignedIn ? "done" : "action_needed",
            detail:
              firebaseCheck?.status === "LIVE"
                ? "Firestore database, schema validation, and security rules are deployed. Sign in with Google (willernicholas9@gmail.com) and post a test listing to confirm live writes before public launch."
                : "Provision Firebase Auth and Cloud Firestore.",
            primaryLabel: isGoogleSignedIn ? "Open Live Marketplace Feed" : "Sign In with Google",
            onPrimary: () => (isGoogleSignedIn ? shortcuts?.openProjectsFeed?.() : shortcuts?.openAuthModal?.()),
            secondaryLabel: "Review Permissions & Rules Policy",
            onSecondary: () => setSubTab("controls"),
            icon: Shield,
          },
          {
            id: "google_search_console",
            step: "05",
            title: "Verify Property & Submit Sitemap in Google Search Console",
            statusLabel: seoCheck?.status === "LIVE" ? "Tags & Sitemap Live on Server" : "Partial Setup",
            state: seoCheck?.status === "LIVE" ? "done" : "action_needed",
            detail:
              "Your Google verification meta tag, google3180021813fdc4df.html, robots.txt, and sitemap.xml are served live. Click Verify in Google Search Console and ping crawlers.",
            primaryLabel: "Open Google SEO & Indexing",
            onPrimary: () => shortcuts?.openGoogleSeo?.(),
            secondaryLabel: "Rebuild Sitemap & Ping",
            onSecondary: () => runShortcutTool("execute_seo_blitz_and_ping", { runBlitz: false, pingCrawlers: true }),
            icon: Search,
          },
          {
            id: "fees_escrow",
            step: "06",
            title: "Confirm Live Platform Fees, Subscriptions & Escrow Rules",
            statusLabel: "Ready for Owner Review",
            state: "done",
            detail:
              "Review customer acceptance fees ($7.99 / $20), contractor Pro tier ($29.99/mo), early-adopter waiver promo, and dispute override controls before taking traffic.",
            primaryLabel: "Open Fee & Escrow Controls",
            onPrimary: () => shortcuts?.openOverview?.(),
            secondaryLabel: "Open Monetization Hub",
            onSecondary: () => shortcuts?.openMonetizeHub?.(),
            icon: ShieldCheck,
          },
          {
            id: "ads_webhooks",
            step: "07",
            title: "Connect Meta Page Token, Nextdoor & Zapier Ad Webhooks",
            statusLabel: adsCheck?.status === "CONNECTED" ? "External Channels Connected" : "Optional (Simulated)",
            state: adsCheck?.status === "CONNECTED" ? "done" : "optional",
            detail:
              "Connect live Meta Graph credentials or Zapier/Nextdoor webhooks so autonomous ad campaigns publish externally rather than previewing locally.",
            primaryLabel: "Open Paid Ads & Webhooks",
            onPrimary: () => shortcuts?.openPaidAdsAgent?.(),
            secondaryLabel: "Open Search Dominance",
            onSecondary: () => shortcuts?.openSearchDominance?.(),
            icon: Megaphone,
          },
          {
            id: "mobile_pwa",
            step: "08",
            title: "Web App, Real-Time Sync & Mobile PWA / iOS App Store Packaging",
            statusLabel: sseCheck?.status === "LIVE" ? "Web + PWA Live Now" : "Check Sync",
            state: "optional",
            detail:
              "Browser and 1-click PWA install work immediately on desktop, iOS Safari, and Android. Native Apple App Store binary submission is optional when ready for App Store review.",
            primaryLabel: "Open Mobile & App Store Info",
            onPrimary: () => shortcuts?.openAppStoreModal?.(),
            icon: Smartphone,
          },
        ];

        const doneCount = checklistItems.filter((i) => i.state === "done").length;
        const requiredRemainingCount = checklistItems.filter((i) => i.state === "action_needed").length;

        return (
          <div className="bg-white border border-zinc-200 rounded-3xl p-6 space-y-5" id="go-live-checklist-panel">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200 pb-4">
              <div className="space-y-1">
                <h3 className="font-display font-bold text-lg text-zinc-900">
                  Go-Live Launch Checklist
                </h3>
                <p className="text-xs text-zinc-600">
                  <span className="font-mono font-bold tabular-nums text-zinc-900">{doneCount}/{checklistItems.length}</span> verified live
                  <span className="mx-2 text-zinc-300">/</span>
                  <span className="font-mono font-bold tabular-nums text-amber-700">{requiredRemainingCount} required remaining</span>
                  <span className="mx-2 text-zinc-300">/</span>
                  Click any shortcut button to jump straight to that step.
                </p>
              </div>
              <button
                type="button"
                onClick={fetchAgentState}
                disabled={loadingState}
                className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingState ? "animate-spin" : ""}`} />
                <span>Refresh Live Status</span>
              </button>
            </div>

            <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-2xl overflow-hidden">
              {checklistItems.map((item) => {
                const Icon = item.icon;
                const statusColor =
                  item.state === "done"
                    ? "text-emerald-700"
                    : item.state === "action_needed"
                    ? "text-amber-700"
                    : "text-zinc-600";

                return (
                  <div
                    key={item.id}
                    className="p-4 sm:p-5 bg-white hover:bg-zinc-50/80 transition flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap text-xs">
                        <span className="font-mono font-bold text-zinc-400 tabular-nums">{item.step}.</span>
                        <Icon className="w-4 h-4 text-zinc-700 shrink-0" />
                        <h4 className="font-display font-bold text-sm text-zinc-900">
                          {item.title}
                        </h4>
                        <span className="text-zinc-300" aria-hidden="true">/</span>
                        <span className={`font-semibold inline-flex items-center gap-1 ${statusColor}`}>
                          {item.state === "done" ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          ) : item.state === "action_needed" ? (
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{item.statusLabel}</span>
                        </span>
                      </div>
                      <p className="text-xs text-zinc-600 leading-relaxed pl-7">
                        {item.detail}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pl-7 lg:pl-0 shrink-0 flex-wrap">
                      {item.secondaryLabel && item.onSecondary && (
                        <button
                          type="button"
                          onClick={item.onSecondary}
                          disabled={runningTool}
                          className="px-3.5 py-2 bg-white hover:bg-zinc-100 text-zinc-800 border border-zinc-300 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {item.secondaryLabel}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={item.onPrimary}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                          item.state === "action_needed"
                            ? "bg-amber-600 hover:bg-amber-700 text-white"
                            : "bg-zinc-900 hover:bg-zinc-800 text-white"
                        }`}
                      >
                        <span>{item.primaryLabel}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* TAB 1: COMMAND TERMINAL */}
      {subTab === "command" && (
        <div className="bg-white border border-zinc-200 rounded-3xl p-5 shadow-xs space-y-4">
          {!hasGemini && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-950 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">
                  Autonomous AI chat requires <code className="font-mono bg-amber-100 px-1.5 py-0.5 rounded">GEMINI_API_KEY</code> in AI Studio Settings &gt; Secrets.
                </p>
                <p className="text-amber-800">
                  Once set, the agent reasons autonomously across all 20 server tools and Google Search Grounding. Meanwhile, all 20 platform tools work immediately in the <strong>Direct Tools &amp; Go-Live Checklist</strong> tab.
                </p>
              </div>
            </div>
          )}

          {/* Quick Founder Prompts */}
          <div className="flex flex-wrap gap-2">
            {QUICK_COMMANDS.map((cmd, idx) => (
              <button
                key={idx}
                type="button"
                disabled={sendingPrompt || !config.enabled}
                onClick={() => handleSendCommand(cmd)}
                className="text-left text-[11px] font-semibold bg-zinc-50 hover:bg-amber-50 text-zinc-700 hover:text-amber-950 border border-zinc-200 hover:border-amber-300 px-3 py-1.5 rounded-xl transition cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-3 h-3 inline mr-1 text-amber-600" />
                {cmd.length > 68 ? cmd.slice(0, 68) + "…" : cmd}
              </button>
            ))}
          </div>

          {/* Conversation Transcript */}
          <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-2xl p-4 text-xs space-y-2.5 ${
                  m.role === "user"
                    ? "bg-zinc-900 text-white ml-8"
                    : m.error
                    ? "bg-rose-50 border border-rose-200 text-rose-900 mr-4"
                    : "bg-zinc-50 border border-zinc-200 text-zinc-800 mr-4"
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider opacity-70">
                  <span>{m.role === "user" ? "Founder Nicholas Willer" : "Executive Master Agent"}</span>
                  <span>{new Date(m.timestamp).toLocaleTimeString()}</span>
                </div>

                <div className="whitespace-pre-wrap leading-relaxed font-sans">{m.text}</div>

                {m.toolTrace && m.toolTrace.length > 0 && (
                  <div className="pt-2 border-t border-zinc-200/70 space-y-1.5">
                    <p className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
                      Tool Calls Executed / Queued ({m.toolTrace.length})
                    </p>
                    {m.toolTrace.map((t, i) => (
                      <div
                        key={i}
                        className="bg-white border border-zinc-200 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-[11px]"
                      >
                        <div className="min-w-0">
                          <span className="font-mono font-bold text-zinc-900">{t.toolName}</span>
                          <p className="text-zinc-600 truncate">{t.summary}</p>
                        </div>
                        <span
                          className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full shrink-0 ${
                            t.outcome === "executed"
                              ? "bg-emerald-100 text-emerald-800"
                              : t.outcome === "queued_for_approval"
                              ? "bg-amber-100 text-amber-900"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {t.outcome.replace(/_/g, " ")}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {m.groundingLinks && m.groundingLinks.length > 0 && (
                  <div className="pt-2 border-t border-zinc-200/70 space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-wider text-zinc-500 flex items-center gap-1">
                      <Globe className="w-3 h-3" /> Live Web Grounding Sources
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {m.groundingLinks.map((lnk, i) => (
                        <a
                          key={i}
                          href={lnk.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200"
                        >
                          <span>{lnk.title}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Command Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendCommand();
            }}
            className="flex items-center gap-2 pt-2 border-t border-zinc-200"
          >
            <input
              type="text"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              disabled={!config.enabled || sendingPrompt}
              placeholder={
                config.enabled
                  ? "Direct the Master Agent (e.g., 'Onboard a Quincy plumber, rebuild sitemap.xml, and ping Google')..."
                  : "Agent is PAUSED by Kill Switch. Re-Arm above to issue commands."
              }
              className="flex-1 bg-zinc-50 border border-zinc-300 rounded-xl px-4 py-2.5 text-xs font-medium focus:ring-2 focus:ring-amber-500 focus:bg-white focus:outline-hidden"
            />
            <VoiceInputButton
              onTranscript={(text) => setPromptInput((prev) => (prev ? `${prev} ${text}` : text))}
            />
            <button
              type="submit"
              disabled={!config.enabled || sendingPrompt || !promptInput.trim()}
              className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              {sendingPrompt ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>{sendingPrompt ? "Running Tools..." : "Execute"}</span>
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: DIRECT TOOLS & GO-LIVE CHECKLIST */}
      {subTab === "tools_readiness" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Live Readiness Matrix */}
          <div className="bg-white border border-zinc-200 rounded-3xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-150 pb-3">
              <div>
                <h3 className="font-display font-bold text-base text-zinc-900">
                  Live vs. Simulation Readiness Matrix
                </h3>
                <p className="text-xs text-zinc-500">
                  Verified live server inspection of every subsystem
                </p>
              </div>
              <button
                type="button"
                onClick={fetchAgentState}
                className="px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Re-Audit
              </button>
            </div>

            <div className="space-y-2.5">
              {(readiness?.checks || []).map((chk) => {
                const isLive = chk.status === "LIVE" || chk.status === "CONNECTED";
                const isPartial = chk.status === "PARTIAL" || chk.status === "TEST_KEY";
                return (
                  <div
                    key={chk.id}
                    className="border border-zinc-200 rounded-2xl p-3.5 flex items-start justify-between gap-3 bg-zinc-50/60"
                  >
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold text-zinc-900">{chk.name}</p>
                      <p className="text-[11px] text-zinc-600 leading-relaxed">{chk.detail}</p>
                    </div>
                    <span
                      className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full shrink-0 border ${
                        isLive
                          ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                          : isPartial
                          ? "bg-amber-100 text-amber-900 border-amber-300"
                          : "bg-rose-100 text-rose-800 border-rose-300"
                      }`}
                    >
                      {chk.status.replace(/_/g, " ")}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Direct Tool Runner (Manual Owner Execution — Works with or without Gemini key) */}
          <div className="bg-white border border-zinc-200 rounded-3xl p-5 shadow-xs space-y-4">
            <div className="border-b border-zinc-150 pb-3">
              <h3 className="font-display font-bold text-base text-zinc-900">
                Direct Owner Tool Runner ({toolCatalog.length} Tools)
              </h3>
              <p className="text-xs text-zinc-500">
                Execute any server tool immediately with custom JSON parameters
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">Select Platform Tool</label>
                <select
                  value={selectedToolName}
                  onChange={(e) => handleSelectDirectTool(e.target.value)}
                  className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-3 py-2 text-xs font-bold focus:ring-2 focus:ring-amber-500"
                >
                  {toolCatalog.map((t) => (
                    <option key={t.name} value={t.name}>
                      [{t.category}] {t.name} {t.isMutation ? "(Write)" : "(Read)"}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-zinc-500 mt-1">
                  {toolCatalog.find((t) => t.name === selectedToolName)?.description}
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">JSON Parameters</label>
                <textarea
                  rows={6}
                  value={toolArgsText}
                  onChange={(e) => setToolArgsText(e.target.value)}
                  className="w-full bg-zinc-950 text-emerald-300 font-mono text-[11px] rounded-xl p-3 border border-zinc-800 focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                />
              </div>

              <button
                type="button"
                disabled={runningTool}
                onClick={handleRunDirectTool}
                className="w-full py-2.5 bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                {runningTool ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                <span>Run Tool Directly as Owner</span>
              </button>

              {directToolResult && (
                <div className="space-y-1.5">
                  <p
                    className={`text-xs font-bold ${
                      directToolResult.ok ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {directToolResult.summary || directToolResult.error}
                  </p>
                  <pre className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 text-[11px] font-mono overflow-x-auto max-h-56 text-zinc-800">
                    {JSON.stringify(directToolResult.data ?? directToolResult, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PERMISSIONS & GUARDRAILS */}
      {subTab === "controls" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-zinc-200 rounded-3xl p-5 shadow-xs space-y-4">
            <div className="border-b border-zinc-150 pb-3">
              <h3 className="font-display font-bold text-base text-zinc-900">
                Tool Domain Access Matrix
              </h3>
              <p className="text-xs text-zinc-500">
                Turn OFF any category to block the agent from accessing those tools on the server.
              </p>
            </div>

            <div className="space-y-2.5">
              {(Object.keys(CATEGORY_LABELS) as ToolCategory[]).map((cat) => {
                const meta = CATEGORY_LABELS[cat];
                const enabled = Boolean(config.permissions[cat]);
                return (
                  <div
                    key={cat}
                    className="flex items-center justify-between gap-3 border border-zinc-200 rounded-2xl p-3.5 bg-zinc-50/50"
                  >
                    <div>
                      <p className="text-xs font-bold text-zinc-900">{meta.label}</p>
                      <p className="text-[11px] text-zinc-500">{meta.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateGovernance({
                          permissions: { ...config.permissions, [cat]: !enabled },
                        })
                      }
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-black transition cursor-pointer shrink-0 ${
                        enabled
                          ? "bg-emerald-600 text-white hover:bg-emerald-700"
                          : "bg-zinc-200 text-zinc-600 hover:bg-zinc-300"
                      }`}
                    >
                      {enabled ? "ENABLED" : "BLOCKED"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-zinc-200 rounded-3xl p-5 shadow-xs space-y-4">
            <div className="border-b border-zinc-150 pb-3">
              <h3 className="font-display font-bold text-base text-zinc-900">
                Financial Cap &amp; Executive Directives
              </h3>
              <p className="text-xs text-zinc-500">
                Server-enforced spending ceiling and permanent rules injected into every agent turn.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">
                  Max Financial Checkout / Action Cap (USD)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-xs font-bold text-zinc-400">$</span>
                  <input
                    type="number"
                    min={0}
                    max={100000}
                    value={capDraft}
                    onChange={(e) => setCapDraft(Number(e.target.value))}
                    className="w-full pl-7 pr-3 py-2 bg-zinc-50 border border-zinc-300 rounded-xl text-xs font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">
                  Owner Standing Policy Directives
                </label>
                <textarea
                  rows={6}
                  value={directivesDraft}
                  onChange={(e) => setDirectivesDraft(e.target.value)}
                  className="w-full bg-zinc-50 border border-zinc-300 rounded-xl p-3 text-xs leading-relaxed"
                />
              </div>

              <button
                type="button"
                disabled={savingConfig}
                onClick={() =>
                  updateGovernance({
                    maxFinancialActionUsd: capDraft,
                    ownerDirectives: directivesDraft,
                  })
                }
                className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Save Policy &amp; Enforce Guardrails</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: IMMUTABLE EXECUTION AUDIT LOG */}
      {subTab === "audit" && (
        <div className="bg-white border border-zinc-200 rounded-3xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-150 pb-3">
            <div>
              <h3 className="font-display font-bold text-base text-zinc-900">
                Executive Agent Execution Audit Trail
              </h3>
              <p className="text-xs text-zinc-500">
                Every tool invocation, approval, rejection, and policy block recorded chronologically.
              </p>
            </div>
            <button
              type="button"
              onClick={fetchAgentState}
              className="px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>

          <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
            {auditLog.map((entry) => {
              const isOpen = expandedAuditId === entry.id;
              return (
                <div
                  key={entry.id}
                  className="border border-zinc-200 rounded-2xl p-3.5 bg-zinc-50/50 space-y-2"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => setExpandedAuditId(isOpen ? null : entry.id)}
                        className="text-zinc-500 hover:text-zinc-900 cursor-pointer"
                        title="Toggle parameters & result JSON"
                      >
                        {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      </button>
                      <span className="font-mono font-bold text-xs text-zinc-900">{entry.toolName}</span>
                      <span className="text-[10px] font-bold bg-zinc-200 text-zinc-800 px-2 py-0.5 rounded-full">
                        {entry.actor}
                      </span>
                      <span
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                          entry.status.includes("executed")
                            ? "bg-emerald-100 text-emerald-800"
                            : entry.status === "queued_for_approval"
                            ? "bg-amber-100 text-amber-900"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {entry.status.replace(/_/g, " ")}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(entry.timestamp).toLocaleString()}
                    </span>
                  </div>

                  <p className="text-xs text-zinc-700 pl-6">{entry.summary}</p>

                  {isOpen && (
                    <div className="pl-6 grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
                      <pre className="bg-white border border-zinc-200 rounded-xl p-2.5 text-[10px] font-mono overflow-x-auto max-h-40">
                        {JSON.stringify({ args: entry.args }, null, 2)}
                      </pre>
                      {entry.result && (
                        <pre className="bg-white border border-zinc-200 rounded-xl p-2.5 text-[10px] font-mono overflow-x-auto max-h-40">
                          {JSON.stringify({ result: entry.result }, null, 2)}
                        </pre>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
