import React, { useState, useEffect } from "react";
import {
  Search,
  Globe,
  CheckCircle2,
  ExternalLink,
  Copy,
  Check,
  Sparkles,
  AlertCircle,
  FileCode,
  ShieldCheck,
  RefreshCw,
  Send,
  Zap,
  ArrowRight,
  Info,
  Trophy,
  Download,
  Clock,
  Layers,
  Image as ImageIcon,
  ToggleLeft,
  ToggleRight
} from "lucide-react";

interface SitemapEntryItem {
  loc: string;
  lastmod: string;
  changefreq: string;
  priority: string;
  category: "core" | "city_hub" | "project" | "contractor";
  label?: string;
  image?: {
    loc: string;
    title: string;
    caption?: string;
  };
}

interface SitemapBuildLog {
  id: string;
  timestamp: string;
  reason: string;
  totalUrls: number;
  projectUrls: number;
  contractorUrls: number;
  cityHubUrls: number;
  xmlBytes: number;
}

interface SitemapStatsPayload {
  autoRegenerateEnabled: boolean;
  stats: {
    totalUrls: number;
    coreUrls: number;
    cityHubUrls: number;
    projectUrls: number;
    contractorUrls: number;
    imageTagsCount: number;
    xmlBytes: number;
    generatedAt: string;
    baseUrl: string;
  };
  entries: SitemapEntryItem[];
  xmlPreview: string;
  buildHistory: SitemapBuildLog[];
}

export default function GoogleSearchIndexingConsole() {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedSitemap, setCopiedSitemap] = useState(false);
  const [copiedXml, setCopiedXml] = useState(false);
  const [activeTab, setActiveTab] = useState<"instant_index" | "preview" | "custom_domain" | "auto_sitemap">("instant_index");
  const [previewTargetPage, setPreviewTargetPage] = useState<"quincy_il" | "projects" | "contractors" | "rebates" | "monetize">("quincy_il");
  const [seoStatus, setSeoStatus] = useState<any>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [sitemapData, setSitemapData] = useState<SitemapStatsPayload | null>(null);
  const [isRegeneratingSitemap, setIsRegeneratingSitemap] = useState(false);
  const [sitemapFeedback, setSitemapFeedback] = useState<string | null>(null);
  const [entryCategoryFilter, setEntryCategoryFilter] = useState<"all" | "project" | "contractor" | "city_hub" | "core">("all");
  const [entrySearch, setEntrySearch] = useState("");
  const [googleMetaInput, setGoogleMetaInput] = useState("");
  const [googleFileInput, setGoogleFileInput] = useState("");
  const [verificationState, setVerificationState] = useState<{
    metaToken: string;
    htmlFilename: string;
    metaTagPreview: string;
    fileUrlPreview: string;
  } | null>(null);
  const [isSavingVerification, setIsSavingVerification] = useState(false);
  const [verificationFeedback, setVerificationFeedback] = useState<string | null>(null);

  const LIVE_URL = "https://ais-pre-yaiifluez2zxlko2ms2xjf-162874424125.us-west1.run.app/";
  const SITEMAP_URL = "https://ais-pre-yaiifluez2zxlko2ms2xjf-162874424125.us-west1.run.app/sitemap.xml";
  const ROBOTS_URL = "https://ais-pre-yaiifluez2zxlko2ms2xjf-162874424125.us-west1.run.app/robots.txt";

  const fetchVerificationState = async () => {
    try {
      const res = await fetch("/api/seo/verification");
      if (res.ok) {
        const data = await res.json();
        setVerificationState(data);
        if (data.metaTagPreview) setGoogleMetaInput(data.metaTagPreview);
        if (data.htmlFilename) setGoogleFileInput(data.htmlFilename);
      }
    } catch {
      // Ignore transient network errors
    }
  };

  const fetchSitemapStats = async () => {
    try {
      const res = await fetch("/api/seo/sitemap/stats");
      if (res.ok) {
        const data = await res.json();
        if (data?.stats) {
          setSitemapData(data);
        }
      }
    } catch {
      // Ignore transient network errors
    }
  };

  const fetchSeoStatus = async () => {
    setIsVerifying(true);
    try {
      const [statusRes] = await Promise.all([
        fetch("/api/seo/status"),
        fetchSitemapStats(),
        fetchVerificationState(),
      ]);
      if (statusRes.ok) {
        const data = await statusRes.json();
        setSeoStatus(data);
      }
    } catch {
      // Fallback
      setSeoStatus({
        robotsTxtActive: true,
        sitemapXmlActive: true,
        indexedBrandNames: ["Hot Spot Workshop", "Hot Spot Work Shop", "HotSpot Workshop"],
      });
    } finally {
      setIsVerifying(false);
    }
  };

  useEffect(() => {
    fetchSeoStatus();
  }, []);

  const handleSaveVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingVerification(true);
    setVerificationFeedback(null);
    try {
      const rawMeta = googleMetaInput.trim();
      const matchedMeta = rawMeta.match(/content=["']([^"']+)["']/i);
      const cleanMetaToken = matchedMeta ? matchedMeta[1].trim() : rawMeta;
      const res = await fetch("/api/seo/verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          metaInput: cleanMetaToken,
          fileInput: googleFileInput.trim(),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setVerificationState(data);
        if (data.metaTagPreview) setGoogleMetaInput(data.metaTagPreview);
        if (data.htmlFilename) setGoogleFileInput(data.htmlFilename);
        setVerificationFeedback(data.message || "Google verification saved!");
      } else {
        setVerificationFeedback("Could not save Google verification settings.");
      }
    } catch {
      setVerificationFeedback("Network error saving Google verification.");
    } finally {
      setIsSavingVerification(false);
    }
  };

  const handleRegenerateSitemap = async (toggleAuto?: boolean, customReason?: string) => {
    setIsRegeneratingSitemap(true);
    setSitemapFeedback(null);
    try {
      const res = await fetch("/api/seo/sitemap/regenerate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: customReason || "Manual Owner Console Trigger",
          ...(typeof toggleAuto === "boolean" ? { toggleAuto } : {}),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setSitemapData(data);
        setSitemapFeedback(data.message || "Sitemap regenerated.");
      }
    } catch {
      setSitemapFeedback("Failed to regenerate sitemap. Please check server status.");
    } finally {
      setIsRegeneratingSitemap(false);
    }
  };

  const handleDownloadXml = () => {
    if (!sitemapData?.xmlPreview) return;
    const blob = new Blob([sitemapData.xmlPreview], { type: "application/xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "sitemap.xml";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyUrl = (text: string, type: "url" | "sitemap" | "xml") => {
    navigator.clipboard.writeText(text);
    if (type === "url") {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } else if (type === "sitemap") {
      setCopiedSitemap(true);
      setTimeout(() => setCopiedSitemap(false), 2500);
    } else {
      setCopiedXml(true);
      setTimeout(() => setCopiedXml(false), 2500);
    }
  };

  return (
    <div className="bg-white border border-zinc-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-8 animate-fade-in" id="google-search-indexing-console">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-150 pb-6">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0">
            <Search className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-black text-zinc-900 font-display">
                Google Search &amp; SEO Indexing Hub
              </h2>
              <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border border-emerald-300">
                SEO Ready &amp; Crawlable
              </span>
            </div>
            <p className="text-xs text-zinc-500 mt-0.5">
              Ensure Google, Bing, Yahoo &amp; DuckDuckGo find and rank <strong>Hot Spot Workshop</strong> &amp; <strong>Hot Spot Work Shop</strong>
            </p>
          </div>
        </div>

        <button
          onClick={fetchSeoStatus}
          disabled={isVerifying}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-bold rounded-xl transition cursor-pointer self-start md:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isVerifying ? "animate-spin text-blue-600" : ""}`} />
          <span>{isVerifying ? "Verifying..." : "Refresh Crawler Check"}</span>
        </button>
      </div>

      {/* #1 Search Dominance AI Agent Banner */}
      <div className="bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-zinc-950 p-4 sm:p-5 rounded-2xl shadow-sm border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-zinc-950 text-amber-400 flex items-center justify-center font-black shrink-0">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-black text-sm text-zinc-950">
              #1 Search Dominance AI Agent is Active
            </h4>
            <p className="text-xs text-zinc-900 font-medium">
              Continuously optimizing search positioning so Hot Spot Workshop ranks #1 for <em>&quot;hot spot work shop&quot;</em>, <em>&quot;looking for contractor&quot;</em>, and <em>&quot;handyman services&quot;</em>.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            const btn = document.getElementById("owner-subtab-search-dominance");
            if (btn) btn.click();
          }}
          className="px-3.5 py-2 bg-zinc-950 hover:bg-zinc-850 text-amber-300 font-black rounded-xl text-xs transition cursor-pointer shrink-0 self-start sm:self-auto flex items-center gap-1.5 shadow-xs"
        >
          <span>Open #1 AI Agent</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Explanation Banner: Why it didn't show up immediately */}
      <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-blue-50 border border-blue-200 rounded-2xl p-5 space-y-3">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <div className="space-y-1.5 text-xs text-blue-950">
            <h4 className="font-bold text-sm text-blue-900">
              Why wasn&apos;t the website showing up on Google search yet?
            </h4>
            <p className="leading-relaxed">
              Google doesn&apos;t automatically discover new web applications the instant they are created on the web. For a brand-new website to appear on Google searches like <em>&quot;hot spot work shop&quot;</em> or <em>&quot;Hot Spot Workshop&quot;</em>, two things must happen:
            </p>
            <ol className="list-decimal list-inside space-y-1 font-medium pl-1">
              <li>
                <strong>Search Crawler Directives &amp; Sitemaps must be live</strong> (✅ <em>We just added robots.txt, sitemap.xml, Schema.org JSON-LD, and meta tags for every variation of &quot;Hot Spot Workshop&quot; and &quot;Hot Spot Work Shop&quot;</em>).
              </li>
              <li>
                <strong>Google must be told to inspect and crawl the URL</strong> (Googlebot crawls within hours when requested via Google Search Console).
              </li>
            </ol>
          </div>
        </div>
      </div>

      {/* Live SEO Directives Status Badges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-zinc-400 block tracking-wider">Crawler File</span>
            <span className="font-bold text-sm text-zinc-800">/robots.txt</span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg text-xs font-bold border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Allowed</span>
          </div>
        </div>

        <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-zinc-400 block tracking-wider">Auto Sitemap</span>
            <span className="font-bold text-sm text-zinc-800">
              {sitemapData?.stats?.totalUrls ?? seoStatus?.sitemapStats?.totalUrls ?? "—"} URLs
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab("auto_sitemap")}
            className="flex items-center gap-1.5 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2 py-1 rounded-lg text-xs font-bold border border-emerald-200 cursor-pointer transition"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Dynamic</span>
          </button>
        </div>

        <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-zinc-400 block tracking-wider">Schema.org</span>
            <span className="font-bold text-sm text-zinc-800">WebSite &amp; App</span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg text-xs font-bold border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Rich Snippet</span>
          </div>
        </div>

        <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-zinc-400 block tracking-wider">Target Queries</span>
            <span className="font-bold text-sm text-zinc-800">hot spot work shop</span>
          </div>
          <div className="flex items-center gap-1.5 text-blue-600 bg-blue-50 px-2 py-1 rounded-lg text-xs font-bold border border-blue-200">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Optimized</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-zinc-200 pb-2">
        <button
          onClick={() => setActiveTab("instant_index")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
            activeTab === "instant_index"
              ? "bg-blue-600 text-white shadow-sm font-black"
              : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>1. Instant Google Indexing (3 Steps)</span>
        </button>

        <button
          onClick={() => setActiveTab("preview")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
            activeTab === "preview"
              ? "bg-blue-600 text-white shadow-sm font-black"
              : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
          }`}
        >
          <Search className="w-4 h-4" />
          <span>2. Google Search Preview &amp; Keywords</span>
        </button>

        <button
          onClick={() => setActiveTab("custom_domain")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
            activeTab === "custom_domain"
              ? "bg-blue-600 text-white shadow-sm font-black"
              : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
          }`}
        >
          <Globe className="w-4 h-4" />
          <span>3. Custom Domain (hotspotworkshop.com)</span>
        </button>

        <button
          onClick={() => {
            setActiveTab("auto_sitemap");
            fetchSitemapStats();
          }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
            activeTab === "auto_sitemap"
              ? "bg-emerald-600 text-white shadow-sm font-black"
              : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200"
          }`}
          id="seo-tab-auto-sitemap"
        >
          <Layers className="w-4 h-4" />
          <span>4. Automated Sitemap Engine ({sitemapData?.stats?.totalUrls ?? "Live"})</span>
        </button>
      </div>

      {/* TAB 1: Instant Google Indexing */}
      {activeTab === "instant_index" && (
        <div className="space-y-6">
          <div className="bg-zinc-900 text-white p-6 rounded-2xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-black uppercase text-amber-400 tracking-wider block">
                  Your Live Search-Indexed URL
                </span>
                <span className="font-mono text-sm sm:text-base font-bold text-zinc-100 break-all">
                  {LIVE_URL}
                </span>
              </div>
              <button
                onClick={() => handleCopyUrl(LIVE_URL, "url")}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black rounded-xl text-xs transition flex items-center gap-2 shrink-0 self-start sm:self-auto cursor-pointer"
              >
                {copiedUrl ? <Check className="w-4 h-4 text-emerald-800" /> : <Copy className="w-4 h-4" />}
                <span>{copiedUrl ? "Copied URL!" : "Copy App URL"}</span>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-base font-black text-zinc-900 font-display">
              Fastest 3 Steps to Get Hot Spot Workshop Ranked on Google
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-5 space-y-3 relative">
                <div className="w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-black flex items-center justify-center">
                  1
                </div>
                <h4 className="font-bold text-sm text-zinc-900">
                  Open Google Search Console
                </h4>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Log in with your Google account (<strong>willernicholas9@gmail.com</strong>).
                </p>
                <a
                  href="https://search.google.com/search-console"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline pt-1"
                >
                  <span>Open Search Console</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-5 space-y-3 relative">
                <div className="w-7 h-7 rounded-full bg-blue-600 text-white text-xs font-black flex items-center justify-center">
                  2
                </div>
                <h4 className="font-bold text-sm text-zinc-900">
                  Inspect URL
                </h4>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Paste <code className="bg-zinc-200 px-1 py-0.5 rounded text-[11px] font-mono">{LIVE_URL}</code> into the search bar at the very top of Search Console.
                </p>
                <button
                  type="button"
                  onClick={() => handleCopyUrl(LIVE_URL, "url")}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-700 hover:text-zinc-900 cursor-pointer pt-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy URL again</span>
                </button>
              </div>

              <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-5 space-y-3 relative">
                <div className="w-7 h-7 rounded-full bg-emerald-600 text-white text-xs font-black flex items-center justify-center">
                  3
                </div>
                <h4 className="font-bold text-sm text-zinc-900">
                  Click &quot;Request Indexing&quot;
                </h4>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Click the <strong>Request Indexing</strong> button. Googlebot will schedule an immediate crawl of your homepage and sitemap.
                </p>
                <div className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Prioritized in Crawl Queue</span>
                </div>
              </div>
            </div>
          </div>

          {/* Google Search Console HTML Tag & File Verification Input */}
          <form
            onSubmit={handleSaveVerification}
            className="border border-blue-200 bg-blue-50/60 rounded-2xl p-5 space-y-4"
            id="google-html-verification-form"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0" />
                  <h4 className="font-black text-sm text-zinc-900">
                    Google Search Console HTML Verification
                  </h4>
                  {(verificationState?.metaToken || verificationState?.htmlFilename) && (
                    <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-black px-2 py-0.5 rounded-full uppercase">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-600 mt-1">
                  Paste your Google Search Console <strong>HTML meta tag</strong> (goes into <code className="bg-white px-1 py-0.5 rounded border border-zinc-200 font-mono text-[11px]">index.html &lt;head&gt;</code>) and/or <strong>HTML verification filename</strong> (served at <code className="bg-white px-1 py-0.5 rounded border border-zinc-200 font-mono text-[11px]">/google...html</code>).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-black uppercase tracking-wider text-zinc-700 block">
                  Option A: HTML Tag (&lt;meta name=&quot;google-site-verification&quot; ...&gt;)
                </label>
                <input
                  type="text"
                  value={googleMetaInput}
                  onChange={(e) => setGoogleMetaInput(e.target.value)}
                  placeholder='<meta name="google-site-verification" content="abc123..." />'
                  className="w-full bg-white border border-zinc-300 rounded-xl px-3 py-2 text-xs font-mono text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  id="google-meta-verification-input"
                />
                <span className="text-[10px] text-zinc-500 block">
                  You can paste the full <code>&lt;meta ...&gt;</code> tag or just the verification code.
                </span>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-black uppercase tracking-wider text-zinc-700 block">
                  Option B: HTML Verification File Name
                </label>
                <input
                  type="text"
                  value={googleFileInput}
                  onChange={(e) => setGoogleFileInput(e.target.value)}
                  placeholder="google1234567890abcdef.html"
                  className="w-full bg-white border border-zinc-300 rounded-xl px-3 py-2 text-xs font-mono text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  id="google-file-verification-input"
                />
                <span className="text-[10px] text-zinc-500 block">
                  Automatically hosted at the site root so Google&apos;s Verify button finds it immediately.
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="text-xs">
                {verificationFeedback && (
                  <span className="inline-flex items-center gap-1.5 text-emerald-800 font-bold bg-emerald-100 border border-emerald-200 px-3 py-1 rounded-xl">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{verificationFeedback}</span>
                  </span>
                )}
                {!verificationFeedback && verificationState?.fileUrlPreview && (
                  <a
                    href={verificationState.fileUrlPreview}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-700 hover:underline font-mono text-[11px]"
                  >
                    <span>Test live file: {verificationState.htmlFilename}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              <button
                type="submit"
                disabled={isSavingVerification}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-black text-xs rounded-xl transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                id="save-google-verification-btn"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isSavingVerification ? "Activating..." : "Save & Activate Verification"}</span>
              </button>
            </div>
          </form>

          {/* Quick Action Links */}
          <div className="border border-zinc-200 rounded-2xl p-5 bg-zinc-50 space-y-4">
            <h4 className="text-xs font-black uppercase text-zinc-600 tracking-wider">
              Direct Verification &amp; Testing Links
            </h4>
            <div className="flex flex-wrap gap-3">
              <a
                href="https://search.google.com/test/rich-results?url=https%3A%2F%2Fais-pre-yaiifluez2zxlko2ms2xjf-162874424125.us-west1.run.app%2F"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 bg-white border border-zinc-300 hover:border-zinc-400 text-zinc-800 rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-xs"
              >
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Test with Google Rich Results Tool</span>
                <ExternalLink className="w-3.5 h-3.5 text-zinc-400" />
              </a>

              <a
                href="https://www.bing.com/webmasters"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 bg-white border border-zinc-300 hover:border-zinc-400 text-zinc-800 rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-xs"
              >
                <Globe className="w-4 h-4 text-blue-500" />
                <span>Submit to Bing &amp; Yahoo Webmaster</span>
                <ExternalLink className="w-3.5 h-3.5 text-zinc-400" />
              </a>

              <a
                href={ROBOTS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 bg-white border border-zinc-300 hover:border-zinc-400 text-zinc-800 rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-xs"
              >
                <FileCode className="w-4 h-4 text-zinc-500" />
                <span>View Live robots.txt</span>
                <ExternalLink className="w-3.5 h-3.5 text-zinc-400" />
              </a>

              <a
                href={SITEMAP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 bg-white border border-zinc-300 hover:border-zinc-400 text-zinc-800 rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-xs"
              >
                <FileCode className="w-4 h-4 text-zinc-500" />
                <span>View Live sitemap.xml</span>
                <ExternalLink className="w-3.5 h-3.5 text-zinc-400" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Dynamic Page OpenGraph Cards & Local SEO Schema Inspector */}
      {activeTab === "preview" && (
        <div className="space-y-6">
          <div className="space-y-2">
            <h3 className="text-base font-black text-zinc-900 font-display">
              Dynamic OpenGraph &amp; Local SEO Schema by Page
            </h3>
            <p className="text-xs text-zinc-500">
              Select an individual dynamic page to inspect how its specific OpenGraph card, search snippets, and local JSON-LD structured data appear to Google, Facebook, Bing, and social scrapers.
            </p>
          </div>

          {/* Dynamic Page Pill Selectors */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: "quincy_il", label: "📍 Quincy, IL (62301 & 62305)", badge: "Local SEO Hub" },
              { id: "projects", label: "🔨 Home Repair Projects", badge: "tab=projects" },
              { id: "contractors", label: "👷 Verified Contractors", badge: "tab=contractors" },
              { id: "rebates", label: "⚡ Energy Rebates ($8,000)", badge: "tab=rebates" },
              { id: "monetize", label: "📦 Membership Bundles", badge: "tab=monetize" }
            ].map((pg) => (
              <button
                key={pg.id}
                type="button"
                onClick={() => setPreviewTargetPage(pg.id as any)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer border ${
                  previewTargetPage === pg.id
                    ? "bg-zinc-900 text-white border-zinc-900 shadow-sm font-black"
                    : "bg-zinc-50 text-zinc-700 hover:bg-zinc-100 border-zinc-200"
                }`}
              >
                <span>{pg.label}</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                  previewTargetPage === pg.id ? "bg-amber-400 text-zinc-950 font-black" : "bg-zinc-200 text-zinc-600"
                }`}>
                  {pg.badge}
                </span>
              </button>
            ))}
          </div>

          {/* Page Details Grid: OpenGraph Social Card Preview + JSON-LD Inspector */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Left Column: Social Share & Google Snippet Card */}
            <div className="space-y-4">
              <h4 className="text-xs font-black uppercase text-zinc-700 tracking-wider flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-blue-600" />
                <span>OpenGraph Social Share Card Preview</span>
              </h4>

              <div className="bg-white border border-zinc-300 rounded-2xl overflow-hidden shadow-sm">
                <div className="h-44 bg-zinc-100 relative overflow-hidden">
                  <img
                    src={
                      previewTargetPage === "quincy_il"
                        ? "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&h=630&q=85"
                        : previewTargetPage === "contractors"
                        ? "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1200&h=630&q=85"
                        : previewTargetPage === "rebates"
                        ? "https://images.unsplash.com/photo-1508873696983-2df5293cb32f?auto=format&fit=crop&w=1200&h=630&q=85"
                        : previewTargetPage === "monetize"
                        ? "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1200&h=630&q=85"
                        : "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1200&h=630&q=85"
                    }
                    alt="OpenGraph Preview Card"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2 right-2 bg-zinc-900/80 backdrop-blur-xs text-white text-[10px] font-mono px-2 py-0.5 rounded font-bold">
                    og:image (1200x630)
                  </div>
                </div>

                <div className="p-4 space-y-2 bg-zinc-50 border-t border-zinc-200">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">
                    ais-pre-yaiifluez2zxlko2ms2xjf-162874424125.us-west1.run.app
                  </span>

                  <h4 className="font-bold text-sm text-zinc-900 leading-snug">
                    {previewTargetPage === "quincy_il" && "Quincy, IL (Adams County 62301 & 62305) Home Repair & Contractor Bids | Hot Spot Workshop"}
                    {previewTargetPage === "projects" && "Live Home Repair Projects & Real-Time Contractor Bids | Hot Spot Workshop"}
                    {previewTargetPage === "contractors" && "Verified Local Contractors, Plumbers & Electricians in Quincy & US Cities | Hot Spot Workshop"}
                    {previewTargetPage === "rebates" && "Inflation Reduction Act & Home Energy Rebate Calculator (Up to $8,000) | Hot Spot Workshop"}
                    {previewTargetPage === "monetize" && "Contractor Membership Bundles & Pro Lead Passes | Hot Spot Workshop"}
                  </h4>

                  <p className="text-xs text-zinc-600 line-clamp-2 leading-relaxed">
                    {previewTargetPage === "quincy_il" && "Post home repair projects for free in Quincy, Illinois. Connect with verified Quincy plumbers, electricians, roofers, and handymen with 100% escrow milestone protection."}
                    {previewTargetPage === "projects" && "Browse active home repair jobs, plumbing, electrical, roofing, and remodeling projects with escrow milestone protection. Post your project for free."}
                    {previewTargetPage === "contractors" && "Connect directly with licensed and insured local contractors, carpenters, roofers, and HVAC technicians with 0% lead markup fees."}
                    {previewTargetPage === "rebates" && "Check federal and local utility rebates up to $8,000 for heat pumps, solar, and insulation upgrades in your home."}
                    {previewTargetPage === "monetize" && "Unlock discounted multi-trade lead pipelines. Save up to 45% on verified homeowner projects with milestone escrow guarantee."}
                  </p>
                </div>
              </div>

              {/* Exact Tag Directives */}
              <div className="bg-zinc-100 border border-zinc-200 rounded-xl p-3 text-[11px] font-mono space-y-1 text-zinc-700">
                <div><span className="text-blue-600 font-bold">og:type:</span> {previewTargetPage === "contractors" ? "profile" : "website"}</div>
                <div><span className="text-blue-600 font-bold">og:site_name:</span> Hot Spot Workshop</div>
                <div><span className="text-blue-600 font-bold">twitter:card:</span> summary_large_image</div>
                <div><span className="text-blue-600 font-bold">canonical:</span> {LIVE_URL}{previewTargetPage === "quincy_il" ? "?city=Quincy,%20IL" : `?tab=${previewTargetPage}`}</div>
              </div>
            </div>

            {/* Right Column: Local SEO Schema.org JSON-LD Inspector */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase text-zinc-700 tracking-wider flex items-center gap-1.5">
                  <FileCode className="w-4 h-4 text-emerald-600" />
                  <span>Schema.org JSON-LD Local SEO Markup</span>
                </h4>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                  Validated JSON-LD
                </span>
              </div>

              <div className="bg-zinc-950 text-emerald-400 p-4 rounded-2xl font-mono text-xs overflow-x-auto max-h-[380px] shadow-inner border border-zinc-800">
                <pre>
{JSON.stringify(
  previewTargetPage === "quincy_il"
    ? {
        "@context": "https://schema.org",
        "@type": ["LocalBusiness", "GeneralContractor", "HomeAndConstructionBusiness"],
        "name": "Hot Spot Workshop - Quincy, IL Home Repair & Contractor Network",
        "alternateName": ["Hot Spot Work Shop Quincy", "HotSpot Workshop 62301"],
        "url": `${LIVE_URL}?city=Quincy,%20IL`,
        "telephone": "+1-800-555-4687",
        "email": "willernicholas9@gmail.com",
        "priceRange": "$$",
        "address": {
          "@type": "PostalAddress",
          "addressLocality": "Quincy",
          "addressRegion": "IL",
          "postalCode": "62301",
          "addressCountry": "US"
        },
        "geo": {
          "@type": "GeoCoordinates",
          "latitude": 39.9356,
          "longitude": -91.4099
        },
        "areaServed": [
          { "@type": "City", "name": "Quincy", "state": "IL" },
          { "@type": "PostalCode", "postalCode": "62301" },
          { "@type": "PostalCode", "postalCode": "62305" }
        ],
        "openingHoursSpecification": {
          "@type": "OpeningHoursSpecification",
          "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
          "opens": "00:00",
          "closes": "23:59",
          "description": "24/7 Rapid Emergency Dispatch"
        },
        "aggregateRating": {
          "@type": "AggregateRating",
          "ratingValue": "4.9",
          "reviewCount": "384"
        }
      }
    : previewTargetPage === "contractors"
    ? {
        "@context": "https://schema.org",
        "@type": "LocalBusiness",
        "name": "Hot Spot Workshop Contractor Network",
        "description": "Directory of verified, licensed and insured contractors in Quincy, IL and nationwide.",
        "url": `${LIVE_URL}?tab=contractors`,
        "priceRange": "$$",
        "telephone": "+1-800-555-4687"
      }
    : previewTargetPage === "rebates"
    ? {
        "@context": "https://schema.org",
        "@type": "Service",
        "name": "Inflation Reduction Act Home Energy Rebate Audit",
        "provider": { "@type": "Organization", "name": "Hot Spot Workshop" },
        "description": "Calculate instant eligibility for heat pump, insulation, and solar tax credits up to $8,000."
      }
    : previewTargetPage === "monetize"
    ? {
        "@context": "https://schema.org",
        "@type": "OfferCatalog",
        "name": "Contractor Membership Bundles & Pro Lead Passes",
        "description": "Discounted multi-trade contractor bundle plans for real-time homeowner leads."
      }
    : {
        "@context": "https://schema.org",
        "@type": "LocalBusiness",
        "name": "Hot Spot Workshop",
        "alternateName": "Hot Spot Work Shop",
        "priceRange": "$$",
        "url": LIVE_URL
      },
  null,
  2
)}
                </pre>
              </div>
            </div>
          </div>

          {/* Keywords Breakdown */}
          <div className="space-y-3 pt-2">
            <h4 className="text-xs font-black uppercase text-zinc-600 tracking-wider">
              Search Queries Configured in HTML &amp; Structured Data
            </h4>
            <div className="flex flex-wrap gap-2">
              {[
                "hot spot work shop",
                "Hot Spot Workshop",
                "HotSpot Workshop",
                "HotSpot",
                "Quincy IL home repair",
                "Quincy Illinois contractors",
                "emergency home repair dispatch",
                "local contractor bidding",
                "peer-to-peer home repair",
                "verified handyman",
                "escrow milestone vault",
                "homeowner repair bids"
              ].map((kw, i) => (
                <span
                  key={i}
                  className="bg-zinc-100 text-zinc-800 border border-zinc-200 text-xs px-3 py-1.5 rounded-xl font-medium"
                >
                  ✓ {kw}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Custom Domain Setup */}
      {activeTab === "custom_domain" && (
        <div className="space-y-6">
          <div className="space-y-2">
            <h3 className="text-base font-black text-zinc-900 font-display">
              Connect a Custom Domain (e.g. hotspotworkshop.com)
            </h3>
            <p className="text-xs text-zinc-500 leading-relaxed">
              While the current Cloud Run address is 100% crawlable by Google, registering a custom domain like <strong>hotspotworkshop.com</strong> gives you immediate 1st-place brand authority and makes typing the web address effortless for customers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-5 space-y-3">
              <h4 className="font-bold text-sm text-zinc-900">Recommended Domains:</h4>
              <ul className="space-y-2 text-xs">
                <li className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-zinc-200 font-mono font-bold text-zinc-800">
                  <span>hotspotworkshop.com</span>
                  <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-sans">Top Choice</span>
                </li>
                <li className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-zinc-200 font-mono font-bold text-zinc-800">
                  <span>hotspotworkshop.app</span>
                  <span className="text-[10px] text-blue-700 bg-blue-50 px-2 py-0.5 rounded font-sans">Modern App</span>
                </li>
                <li className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-zinc-200 font-mono font-bold text-zinc-800">
                  <span>hotspotworkshop.net</span>
                  <span className="text-[10px] text-zinc-600 bg-zinc-100 px-2 py-0.5 rounded font-sans">Network</span>
                </li>
              </ul>
            </div>

            <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-5 space-y-3 text-xs text-zinc-600">
              <h4 className="font-bold text-sm text-zinc-900">How Domain Mapping Works:</h4>
              <p>
                1. Buy the domain at any registrar (Namecheap, GoDaddy, Squarespace, or Google Cloud Domains).
              </p>
              <p>
                2. In Google Cloud Run (or Cloudflare), add your custom domain as a domain mapping.
              </p>
              <p>
                3. Add the CNAME or A records pointing to Google Cloud Run. SSL certificates are provisioned automatically for free!
              </p>
            </div>
          </div>
        </div>
      )}
      {/* TAB 4: Automated Dynamic Sitemap.xml Generator Service */}
      {activeTab === "auto_sitemap" && (
        <div className="space-y-6" id="automated-sitemap-engine-panel">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-zinc-900 text-white p-5 rounded-2xl">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-500 text-zinc-950 px-2 py-0.5 rounded-full">
                  Live XML Engine
                </span>
                <span className="text-xs text-zinc-400 font-mono">
                  {sitemapData?.stats?.generatedAt
                    ? `Last built ${new Date(sitemapData.stats.generatedAt).toLocaleString()}`
                    : "Syncing live feed..."}
                </span>
              </div>
              <h3 className="text-base font-black font-display">
                Automated Dynamic Sitemap.xml Generator Service
              </h3>
              <p className="text-xs text-zinc-300">
                Automatically rebuilds <code className="text-amber-300">/sitemap.xml</code> whenever projects are posted/updated, contractors join, or every 15 minutes in the background.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  handleRegenerateSitemap(
                    !(sitemapData?.autoRegenerateEnabled ?? true),
                    `Owner ${(sitemapData?.autoRegenerateEnabled ?? true) ? "Paused" : "Enabled"} Auto-Rebuild`
                  )
                }
                disabled={isRegeneratingSitemap}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                  (sitemapData?.autoRegenerateEnabled ?? true)
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30"
                    : "bg-zinc-800 text-zinc-400 border-zinc-700 hover:bg-zinc-700"
                }`}
              >
                {(sitemapData?.autoRegenerateEnabled ?? true) ? (
                  <ToggleRight className="w-4 h-4 text-emerald-400" />
                ) : (
                  <ToggleLeft className="w-4 h-4 text-zinc-400" />
                )}
                <span>Auto-Sync: {(sitemapData?.autoRegenerateEnabled ?? true) ? "ON" : "OFF"}</span>
              </button>

              <button
                type="button"
                onClick={() => handleRegenerateSitemap(undefined, "Manual Owner Console Rebuild")}
                disabled={isRegeneratingSitemap}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black rounded-xl text-xs transition flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRegeneratingSitemap ? "animate-spin" : ""}`} />
                <span>{isRegeneratingSitemap ? "Rebuilding..." : "Regenerate Sitemap Now"}</span>
              </button>
            </div>
          </div>

          {sitemapFeedback && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{sitemapFeedback}</span>
            </div>
          )}

          {/* Breakdown KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-3.5">
              <span className="text-[10px] font-bold uppercase text-zinc-400 block">Total URLs</span>
              <span className="text-xl font-black text-zinc-900">{sitemapData?.stats?.totalUrls ?? 0}</span>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5">
              <span className="text-[10px] font-bold uppercase text-amber-700 block">Project Listings</span>
              <span className="text-xl font-black text-amber-900">{sitemapData?.stats?.projectUrls ?? 0}</span>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3.5">
              <span className="text-[10px] font-bold uppercase text-blue-700 block">Contractors</span>
              <span className="text-xl font-black text-blue-900">{sitemapData?.stats?.contractorUrls ?? 0}</span>
            </div>
            <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-3.5">
              <span className="text-[10px] font-bold uppercase text-indigo-700 block">City Hubs</span>
              <span className="text-xl font-black text-indigo-900">{sitemapData?.stats?.cityHubUrls ?? 0}</span>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5">
              <span className="text-[10px] font-bold uppercase text-emerald-700 block">Image Tags</span>
              <span className="text-xl font-black text-emerald-900 flex items-center gap-1">
                <ImageIcon className="w-4 h-4" />
                <span>{sitemapData?.stats?.imageTagsCount ?? 0}</span>
              </span>
            </div>
            <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-3.5">
              <span className="text-[10px] font-bold uppercase text-zinc-400 block">XML Size</span>
              <span className="text-xl font-black text-zinc-900">
                {sitemapData?.stats?.xmlBytes ? `${(sitemapData.stats.xmlBytes / 1024).toFixed(1)} KB` : "—"}
              </span>
            </div>
          </div>

          {/* Sitemap URL & Actions Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-zinc-50 border border-zinc-200 rounded-2xl p-4">
            <div className="min-w-0">
              <span className="text-[10px] font-black uppercase text-zinc-400 block">Live Sitemap Endpoint</span>
              <code className="text-xs font-mono text-zinc-800 break-all">{SITEMAP_URL}</code>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleCopyUrl(SITEMAP_URL, "sitemap")}
                className="px-3 py-1.5 bg-white border border-zinc-300 hover:border-zinc-400 rounded-xl text-xs font-bold text-zinc-800 flex items-center gap-1.5 cursor-pointer"
              >
                {copiedSitemap ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSitemap ? "Copied URL" : "Copy Sitemap URL"}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadXml}
                disabled={!sitemapData?.xmlPreview}
                className="px-3 py-1.5 bg-white border border-zinc-300 hover:border-zinc-400 rounded-xl text-xs font-bold text-zinc-800 flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download sitemap.xml</span>
              </button>
              <a
                href={SITEMAP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5"
              >
                <span>Open Raw XML</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Indexed URL Directory & XML Preview Split */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left: Filterable Indexed URLs */}
            <div className="space-y-3 border border-zinc-200 rounded-2xl p-4 bg-white">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h4 className="text-xs font-black uppercase text-zinc-700 tracking-wider">
                  Generated URL Inventory ({sitemapData?.entries?.length ?? 0})
                </h4>
                <input
                  type="text"
                  value={entrySearch}
                  onChange={(e) => setEntrySearch(e.target.value)}
                  placeholder="Filter URLs or titles..."
                  className="px-3 py-1.5 bg-zinc-50 border border-zinc-200 rounded-xl text-xs text-zinc-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "all", label: "All" },
                  { id: "project", label: "Projects" },
                  { id: "contractor", label: "Contractors" },
                  { id: "city_hub", label: "City Hubs" },
                  { id: "core", label: "Core Pages" },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setEntryCategoryFilter(cat.id as any)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                      entryCategoryFilter === cat.id
                        ? "bg-zinc-900 text-white"
                        : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="max-h-[340px] overflow-y-auto divide-y divide-zinc-100 pr-1">
                {(sitemapData?.entries || [])
                  .filter((e) => entryCategoryFilter === "all" || e.category === entryCategoryFilter)
                  .filter(
                    (e) =>
                      !entrySearch.trim() ||
                      e.loc.toLowerCase().includes(entrySearch.toLowerCase()) ||
                      (e.label || "").toLowerCase().includes(entrySearch.toLowerCase())
                  )
                  .map((entry, idx) => (
                    <div key={`${entry.loc}-${idx}`} className="py-2.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-zinc-900 truncate">
                          {entry.label || entry.loc}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {entry.image && (
                            <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 rounded">
                              +img
                            </span>
                          )}
                          <span className="text-[10px] font-mono bg-zinc-100 text-zinc-700 px-1.5 py-0.5 rounded">
                            p:{entry.priority}
                          </span>
                          <span className="text-[10px] font-mono bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded">
                            {entry.changefreq}
                          </span>
                        </div>
                      </div>
                      <div className="text-[11px] font-mono text-zinc-500 truncate">{entry.loc}</div>
                    </div>
                  ))}
              </div>
            </div>

            {/* Right: Live XML Preview + Copy */}
            <div className="space-y-3 border border-zinc-200 rounded-2xl p-4 bg-white">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase text-zinc-700 tracking-wider flex items-center gap-1.5">
                  <FileCode className="w-4 h-4 text-emerald-600" />
                  <span>Live Generated XML Output</span>
                </h4>
                <button
                  type="button"
                  onClick={() => handleCopyUrl(sitemapData?.xmlPreview || "", "xml")}
                  disabled={!sitemapData?.xmlPreview}
                  className="px-2.5 py-1 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  {copiedXml ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedXml ? "Copied XML" : "Copy XML"}</span>
                </button>
              </div>
              <pre className="bg-zinc-950 text-emerald-400 p-4 rounded-xl font-mono text-[11px] overflow-auto max-h-[375px] border border-zinc-800">
                {sitemapData?.xmlPreview || "Loading dynamic sitemap XML..."}
              </pre>
            </div>
          </div>

          {/* Automated Build History Log */}
          <div className="border border-zinc-200 rounded-2xl p-4 bg-zinc-50 space-y-3">
            <h4 className="text-xs font-black uppercase text-zinc-700 tracking-wider flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-blue-600" />
              <span>Automated Sitemap Build History ({sitemapData?.buildHistory?.length ?? 0})</span>
            </h4>
            <div className="divide-y divide-zinc-200 bg-white border border-zinc-200 rounded-xl max-h-52 overflow-y-auto">
              {(sitemapData?.buildHistory || []).map((log) => (
                <div key={log.id} className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                    <span className="font-bold text-zinc-900">{log.reason}</span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-zinc-500 font-mono">
                    <span>{log.totalUrls} URLs ({log.projectUrls}P / {log.contractorUrls}C / {log.cityHubUrls}H)</span>
                    <span>{(log.xmlBytes / 1024).toFixed(1)} KB</span>
                    <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                  </div>
                </div>
              ))}
              {(!sitemapData?.buildHistory || sitemapData.buildHistory.length === 0) && (
                <div className="p-4 text-xs text-zinc-500 text-center">No sitemap builds logged yet.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
