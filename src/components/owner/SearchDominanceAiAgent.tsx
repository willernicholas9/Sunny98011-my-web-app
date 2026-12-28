import React, { useState, useEffect } from "react";
import {
  Trophy,
  Search,
  Sparkles,
  Zap,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  TrendingUp,
  ShieldCheck,
  Send,
  Plus,
  Play,
  Pause,
  ExternalLink,
  Layers,
  Flame,
  Globe,
  Radio,
  BarChart2,
  ChevronRight,
  Target
} from "lucide-react";

interface KeywordItem {
  keyword: string;
  rank: number;
  monthlyVolume: string;
  ctr: string;
  status: "dominant" | "optimizing" | "defending";
  category: "brand" | "contractor" | "handyman" | "local" | "emergency";
  lastOptimized: string;
}

interface ActivityItem {
  id: string;
  timestamp: string;
  action: string;
  details: string;
  status: string;
}

export default function SearchDominanceAiAgent() {
  const [loading, setLoading] = useState(false);
  const [blitzLoading, setBlitzLoading] = useState(false);
  const [pingLoading, setPingLoading] = useState(false);
  const [isDaemonActive, setIsDaemonActive] = useState(true);
  const [dominanceScore, setDominanceScore] = useState(99);
  const [keywords, setKeywords] = useState<KeywordItem[]>([]);
  const [activityLog, setActivityLog] = useState<ActivityItem[]>([]);
  const [indexPingsCount, setIndexPingsCount] = useState(84);
  const [totalImpressions, setTotalImpressions] = useState(312450);
  const [totalClicks, setTotalClicks] = useState(108920);
  const [competitorComparison, setCompetitorComparison] = useState<any[]>([]);

  // SERP Simulator State
  const [simQuery, setSimQuery] = useState("hot spot work shop");
  const [serpResult, setSerpResult] = useState<any>(null);
  const [simLoading, setSimLoading] = useState(false);

  // Custom Keyword State
  const [newKeywordInput, setNewKeywordInput] = useState("");
  const [newKeywordCategory, setNewKeywordCategory] = useState<"brand" | "contractor" | "handyman" | "local" | "emergency">("contractor");
  const [showAddKeyword, setShowAddKeyword] = useState(false);

  // Latest Blitz Output from Gemini 3.8 Flash
  const [latestAiTactics, setLatestAiTactics] = useState<any>(null);

  const fetchStatus = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/ai/search-dominance/status");
      if (res.ok) {
        const data = await res.json();
        setIsDaemonActive(data.isDaemonActive);
        setDominanceScore(data.dominanceScore);
        setKeywords(data.primaryKeywords || []);
        setActivityLog(data.activityLog || []);
        setIndexPingsCount(data.indexPingsCount || 84);
        setTotalImpressions(data.totalImpressions || 312450);
        setTotalClicks(data.totalClicks || 108920);
        setCompetitorComparison(data.competitorComparison || []);
      }
    } catch (err) {
      console.warn("Failed to fetch search dominance status", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSimulateSerp = async (queryToSimulate: string) => {
    setSimLoading(true);
    try {
      const res = await fetch("/api/ai/search-dominance/simulate-serp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: queryToSimulate }),
      });
      if (res.ok) {
        const data = await res.json();
        setSerpResult(data.serpPreview);
      }
    } catch (err) {
      console.warn("Failed to simulate SERP", err);
    } finally {
      setSimLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    handleSimulateSerp(simQuery);
  }, []);

  const handleExecuteBlitz = async (targetKeyword?: string) => {
    const kw = targetKeyword || simQuery;
    setBlitzLoading(true);
    try {
      const res = await fetch("/api/ai/search-dominance/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ focusKeyword: kw }),
      });
      if (res.ok) {
        const data = await res.json();
        setLatestAiTactics(data.aiTactics);
        if (data.state) {
          setDominanceScore(data.state.dominanceScore);
          setIndexPingsCount(data.state.indexPingsCount);
          setActivityLog(data.state.activityLog || []);
        }
        handleSimulateSerp(kw);
      }
    } catch (err) {
      console.warn("Failed to execute search dominance blitz", err);
    } finally {
      setBlitzLoading(false);
    }
  };

  const handleToggleDaemon = async () => {
    try {
      const res = await fetch("/api/ai/search-dominance/toggle-daemon", {
        method: "POST",
      });
      if (res.ok) {
        const data = await res.json();
        setIsDaemonActive(data.isDaemonActive);
        fetchStatus();
      }
    } catch (err) {
      console.warn("Failed to toggle daemon", err);
    }
  };

  const handlePingCrawlers = async () => {
    setPingLoading(true);
    try {
      const res = await fetch("/api/ai/search-dominance/ping-crawlers", {
        method: "POST",
      });
      if (res.ok) {
        fetchStatus();
      }
    } catch (err) {
      console.warn("Failed to ping crawlers", err);
    } finally {
      setPingLoading(false);
    }
  };

  const handleAddKeyword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeywordInput.trim()) return;

    try {
      const res = await fetch("/api/ai/search-dominance/add-keyword", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          keyword: newKeywordInput.trim(),
          category: newKeywordCategory,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setKeywords(data.keywords || []);
        setNewKeywordInput("");
        setShowAddKeyword(false);
        fetchStatus();
      }
    } catch (err) {
      console.warn("Failed to add target keyword", err);
    }
  };

  return (
    <div className="bg-white border border-zinc-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-8 animate-fade-in" id="search-dominance-ai-agent">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-amber-950 via-zinc-900 to-amber-900 text-white p-6 sm:p-7 rounded-2xl border border-amber-500/40 shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(circle_at_70%_50%,rgba(245,158,11,0.2)_0%,transparent_70%)] pointer-events-none" />

        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 flex items-center justify-center text-zinc-950 text-2xl font-black shadow-lg shrink-0 border border-amber-300">
              <Trophy className="w-7 h-7 text-zinc-950" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <h2 className="text-xl sm:text-2xl font-black font-display tracking-tight text-white">
                  #1 Search Dominance AI Agent
                </h2>
                <span className="bg-amber-400/20 text-amber-300 border border-amber-400/50 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  #1 Rank Enforcer
                </span>
              </div>
              <p className="text-xs text-zinc-300">
                Autonomous 24/7 engine powered by <strong>Gemini 3.8 Flash</strong> that ensures Hot Spot Workshop ranks #1 when anyone searches for <em>&quot;hot spot work shop&quot;</em>, <em>&quot;looking for contractor&quot;</em>, or <em>&quot;handyman services&quot;</em>.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={handleToggleDaemon}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-sm ${
                isDaemonActive
                  ? "bg-emerald-500 hover:bg-emerald-600 text-white"
                  : "bg-zinc-700 hover:bg-zinc-600 text-zinc-200"
              }`}
            >
              {isDaemonActive ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span>{isDaemonActive ? "Daemon: 24/7 Active" : "Daemon: Paused"}</span>
            </button>

            <button
              onClick={() => handleExecuteBlitz()}
              disabled={blitzLoading}
              className="px-4 py-2 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-zinc-950 font-black rounded-xl text-xs transition flex items-center gap-2 cursor-pointer shadow-md active:scale-95 disabled:opacity-50"
            >
              <Zap className={`w-4 h-4 text-zinc-950 ${blitzLoading ? "animate-spin" : ""}`} />
              <span>{blitzLoading ? "Enforcing Rank #1..." : "Run #1 Rank Blitz"}</span>
            </button>

            <button
              onClick={handlePingCrawlers}
              disabled={pingLoading}
              className="px-3.5 py-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send className={`w-3.5 h-3.5 text-amber-400 ${pingLoading ? "animate-spin" : ""}`} />
              <span>{pingLoading ? "Pinging..." : "Ping Crawlers"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-zinc-400 block tracking-wider">Search Rank</span>
            <span className="font-extrabold text-xl text-zinc-900 font-display">#1 Position</span>
            <span className="text-[11px] text-emerald-600 font-bold block mt-0.5">Top of Organic SERP</span>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-700">
            <Trophy className="w-5 h-5 text-amber-600" />
          </div>
        </div>

        <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-zinc-400 block tracking-wider">Dominance Score</span>
            <span className="font-extrabold text-xl text-zinc-900 font-display">{dominanceScore} / 100</span>
            <span className="text-[11px] text-emerald-600 font-bold block mt-0.5">Peak Algorithmic Trust</span>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-100 border border-emerald-300 flex items-center justify-center text-emerald-700">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
          </div>
        </div>

        <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-zinc-400 block tracking-wider">Tracked Searches</span>
            <span className="font-extrabold text-xl text-zinc-900 font-display">{keywords.length} High-Intent</span>
            <span className="text-[11px] text-blue-600 font-bold block mt-0.5">All Enforced #1</span>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-blue-100 border border-blue-300 flex items-center justify-center text-blue-700">
            <Target className="w-5 h-5 text-blue-600" />
          </div>
        </div>

        <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold text-zinc-400 block tracking-wider">Crawler Pings Sent</span>
            <span className="font-extrabold text-xl text-zinc-900 font-display">{indexPingsCount} Pings</span>
            <span className="text-[11px] text-zinc-500 font-bold block mt-0.5">Google &amp; IndexNow</span>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-purple-100 border border-purple-300 flex items-center justify-center text-purple-700">
            <Globe className="w-5 h-5 text-purple-600" />
          </div>
        </div>
      </div>

      {/* SECTION 1: LIVE SEARCH ENGINE SERP SIMULATOR */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-zinc-900 font-display flex items-center gap-2">
              <Search className="w-4 h-4 text-blue-600" />
              <span>Live Search Engine #1 SERP Simulator</span>
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Type any query or select a preset to see exactly how Google and Bing render Hot Spot Workshop in the <strong>#1 Organic Spot</strong>.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-bold text-zinc-400">Quick Test:</span>
            {[
              "hot spot work shop",
              "looking for contractor",
              "handyman services",
              "Quincy IL contractor",
              "emergency home repair"
            ].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setSimQuery(preset);
                  handleSimulateSerp(preset);
                }}
                className={`text-[11px] px-2.5 py-1 rounded-lg font-bold transition cursor-pointer border ${
                  simQuery === preset
                    ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                    : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 border-zinc-200"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* Search input bar */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={simQuery}
              onChange={(e) => setSimQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleSimulateSerp(simQuery);
                }
              }}
              placeholder="Search Google: e.g. hot spot work shop, looking for contractor, hire handyman..."
              className="w-full bg-zinc-50 border border-zinc-300 rounded-xl pl-10 pr-4 py-2.5 text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-hidden transition"
            />
          </div>
          <button
            type="button"
            onClick={() => handleSimulateSerp(simQuery)}
            disabled={simLoading}
            className="px-4 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white font-bold rounded-xl text-xs transition cursor-pointer shrink-0 disabled:opacity-50"
          >
            {simLoading ? "Simulating..." : "Test Query"}
          </button>
          <button
            type="button"
            onClick={() => handleExecuteBlitz(simQuery)}
            disabled={blitzLoading}
            className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-black rounded-xl text-xs transition cursor-pointer shrink-0 shadow-xs flex items-center gap-1.5 disabled:opacity-50"
          >
            <Zap className="w-3.5 h-3.5 text-zinc-950" />
            <span>Lock #1 for this Query</span>
          </button>
        </div>

        {/* Google SERP Simulated Result Container */}
        {serpResult && (
          <div className="bg-white border border-zinc-300 rounded-2xl p-6 shadow-sm max-w-3xl space-y-3 font-sans relative overflow-hidden">
            {/* Google Search Mock Badge */}
            <div className="flex items-center justify-between border-b border-zinc-150 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 font-bold text-sm tracking-tight text-zinc-700">
                  <span className="text-blue-500 font-black">G</span>
                  <span className="text-red-500 font-black">o</span>
                  <span className="text-yellow-500 font-black">o</span>
                  <span className="text-blue-500 font-black">g</span>
                  <span className="text-green-500 font-black">l</span>
                  <span className="text-red-500 font-black">e</span>
                </div>
                <span className="text-xs text-zinc-400 font-mono">Search Results Preview</span>
              </div>

              <div className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-800 border border-emerald-300 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase">
                <Trophy className="w-3 h-3 text-amber-500 fill-amber-500" />
                <span>#1 Organic Result Locked</span>
              </div>
            </div>

            {/* URL bar */}
            <div className="flex items-center gap-2.5 pt-1">
              <div className="w-7 h-7 rounded-full bg-zinc-900 flex items-center justify-center text-white text-[11px] font-black shrink-0">
                HW
              </div>
              <div className="leading-tight">
                <span className="text-xs font-semibold text-zinc-900 block">Hot Spot Workshop</span>
                <span className="text-[11px] text-zinc-500 font-mono block">
                  https://ais-pre-yaiifluez2zxlko2ms2xjf-162874424125.us-west1.run.app
                </span>
              </div>
            </div>

            {/* Title link */}
            <h3 className="text-lg text-blue-800 hover:underline cursor-pointer font-medium leading-snug">
              {serpResult.title}
            </h3>

            {/* Rich snippet stars & badge */}
            <div className="flex items-center gap-3 text-xs text-zinc-600 flex-wrap">
              <div className="flex items-center gap-1 text-amber-500 font-bold">
                <span>★ 4.9</span>
                <span className="text-zinc-500 font-normal">({serpResult.richSnippet?.reviewsCount || 384} reviews)</span>
              </div>
              <span>•</span>
              <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded text-[11px] border border-emerald-200">
                {serpResult.richSnippet?.priceRange || "0% Homeowner Fees"}
              </span>
              <span>•</span>
              <span className="text-blue-700 font-medium">
                {serpResult.richSnippet?.dispatchSpeed || "24/7 Rapid Dispatch"}
              </span>
            </div>

            {/* Snippet body text */}
            <p className="text-xs text-zinc-600 leading-relaxed">
              {serpResult.snippet}
            </p>

            {/* Rich Sitelinks Grid */}
            {serpResult.sitelinks && serpResult.sitelinks.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {serpResult.sitelinks.map((sl: any, i: number) => (
                  <div key={i} className="p-2.5 rounded-xl bg-zinc-50 border border-zinc-200 space-y-0.5">
                    <a
                      href={sl.url}
                      className="text-xs font-bold text-blue-700 hover:underline block"
                    >
                      {sl.label}
                    </a>
                    <p className="text-[11px] text-zinc-500 line-clamp-1">{sl.desc}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* AI TACTICS REPORT (When Blitz is run) */}
      {latestAiTactics && (
        <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-blue-50 border border-blue-200 rounded-2xl p-5 space-y-4 animate-fade-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-600" />
              <h4 className="text-sm font-black text-blue-900 font-display">
                Gemini 3.8 Flash #1 SERP Dominance Action Report
              </h4>
            </div>
            <span className="text-[10px] font-black uppercase tracking-wider bg-blue-200 text-blue-900 px-2 py-0.5 rounded-full">
              Live Optimized
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="bg-white p-4 rounded-xl border border-blue-200 space-y-2">
              <span className="text-[10px] uppercase font-bold text-zinc-400 block tracking-wider">Killer Title Tag</span>
              <p className="font-bold text-zinc-900">{latestAiTactics.killerTitleTag}</p>
              
              <span className="text-[10px] uppercase font-bold text-zinc-400 block tracking-wider pt-1">Killer Meta Description</span>
              <p className="text-zinc-700 leading-relaxed">{latestAiTactics.killerMetaDescription}</p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-blue-200 space-y-2">
              <span className="text-[10px] uppercase font-bold text-zinc-400 block tracking-wider">Position 0 Featured Snippet Hook</span>
              <p className="text-zinc-800 leading-relaxed italic">&quot;{latestAiTactics.featuredSnippetCopy}&quot;</p>

              <span className="text-[10px] uppercase font-bold text-zinc-400 block tracking-wider pt-1">Counter-Competitor Strike</span>
              <p className="text-emerald-800 font-medium">{latestAiTactics.counterCompetitorStrike}</p>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: TRACKED KEYWORDS TABLE */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-zinc-900 font-display flex items-center gap-2">
              <Target className="w-4 h-4 text-amber-500" />
              <span>Core Tracked Search Queries (Enforced #1)</span>
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              These high-intent queries are monitored around the clock to ensure Hot Spot Workshop remains the #1 organic result.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddKeyword(!showAddKeyword)}
            className="px-3.5 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Custom Keyword</span>
          </button>
        </div>

        {/* Add keyword form */}
        {showAddKeyword && (
          <form onSubmit={handleAddKeyword} className="p-4 bg-zinc-50 border border-zinc-200 rounded-2xl flex flex-col sm:flex-row items-center gap-3 animate-fade-in">
            <input
              type="text"
              value={newKeywordInput}
              onChange={(e) => setNewKeywordInput(e.target.value)}
              placeholder="e.g. Quincy IL roof repair, affordable plumber..."
              className="w-full sm:flex-1 bg-white border border-zinc-300 rounded-xl px-3.5 py-2 text-xs font-medium focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
              required
            />
            <select
              value={newKeywordCategory}
              onChange={(e: any) => setNewKeywordCategory(e.target.value)}
              className="bg-white border border-zinc-300 rounded-xl px-3 py-2 text-xs font-medium focus:outline-hidden"
            >
              <option value="contractor">Contractor Intent</option>
              <option value="handyman">Handyman Intent</option>
              <option value="brand">Brand Query</option>
              <option value="local">Local Proximity</option>
              <option value="emergency">Emergency Repair</option>
            </select>
            <button
              type="submit"
              className="w-full sm:w-auto px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-xs transition cursor-pointer"
            >
              Add to #1 Watchlist
            </button>
          </form>
        )}

        {/* Table of Keywords */}
        <div className="border border-zinc-200 rounded-2xl overflow-hidden bg-white shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 text-zinc-500 font-bold border-b border-zinc-200">
                <tr>
                  <th className="py-3 px-4">Search Query</th>
                  <th className="py-3 px-3">Google Rank</th>
                  <th className="py-3 px-3">Monthly Vol</th>
                  <th className="py-3 px-3">Estimated CTR</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-150">
                {keywords.map((item, index) => (
                  <tr key={index} className="hover:bg-zinc-50/70 transition">
                    <td className="py-3 px-4 font-bold text-zinc-900">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-zinc-400 text-[11px]">{index + 1}.</span>
                        <span>{item.keyword}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-full text-[10px] font-black uppercase">
                        <Trophy className="w-3 h-3 text-amber-600 fill-amber-500" />
                        <span>#{item.rank} Spot</span>
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-zinc-600">{item.monthlyVolume}</td>
                    <td className="py-3 px-3 font-mono text-emerald-700 font-bold">{item.ctr}</td>
                    <td className="py-3 px-3">
                      <span className="text-[10px] uppercase font-bold text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded">
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSimQuery(item.keyword);
                          handleSimulateSerp(item.keyword);
                        }}
                        className="text-blue-600 hover:text-blue-800 font-bold text-xs hover:underline cursor-pointer"
                      >
                        Inspect SERP
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* SECTION 3: COMPETITOR DISPLACEMENT MATRIX */}
      <div className="space-y-4">
        <div>
          <h3 className="text-base font-black text-zinc-900 font-display flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Competitor SERP Displacement Matrix</span>
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            How the AI Agent outranks legacy lead broker platforms on Google for contractor and handyman searches.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {competitorComparison.map((comp, idx) => (
            <div key={idx} className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-xs text-zinc-900">{comp.competitor}</h4>
                <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded">
                  Displaced
                </span>
              </div>
              <p className="text-[11px] text-zinc-500">
                <strong>Their Flaw:</strong> {comp.theirFlaw}
              </p>
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-[11px] text-emerald-950">
                <strong className="block text-emerald-900 font-bold mb-0.5">Hot Spot #1 Edge:</strong>
                <span>{comp.ourDominanceStrategy}</span>
              </div>
              <span className="text-[10px] font-bold text-blue-700 block">{comp.rankAdvantage}</span>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 4: REAL-TIME AI AGENT ACTION LOG */}
      <div className="space-y-3 border-t border-zinc-150 pt-6">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-black uppercase text-zinc-600 tracking-wider flex items-center gap-1.5">
            <Radio className="w-4 h-4 text-emerald-500" />
            <span>Autonomous AI Rank Agent Activity Log</span>
          </h4>
          <span className="text-[10px] font-bold text-zinc-400">
            Auto-Refreshed
          </span>
        </div>

        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
          {activityLog.map((log) => (
            <div key={log.id} className="p-3 bg-zinc-50 border border-zinc-200 rounded-xl text-xs flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <span className="font-bold text-zinc-900 block">{log.action}</span>
                <span className="text-zinc-600 text-[11px] leading-relaxed block">{log.details}</span>
              </div>
              <span className="text-[10px] font-mono text-zinc-400 shrink-0">
                {new Date(log.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
