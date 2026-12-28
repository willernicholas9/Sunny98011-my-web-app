import React, { useState, useEffect } from "react";
import {
  Bot,
  Users,
  Home,
  HardHat,
  Play,
  Pause,
  RefreshCw,
  Zap,
  TrendingUp,
  DollarSign,
  MapPin,
  CheckCircle2,
  AlertCircle,
  X,
  ChevronRight,
  ShieldCheck,
  Flame,
  ArrowRight,
  Sliders,
  Send,
  Building,
  Wrench,
  Search,
  Sparkles,
} from "lucide-react";
import {
  populationRankedRecruitmentService,
  PopulationAgentState,
} from "../../services/populationRankedRecruitmentService";
import { ContractorUser, Project } from "../../types";

interface OwnerRecruiterConsoleProps {
  onInjectContractor?: (contractor: ContractorUser) => void;
  onInjectProject?: (project: Project) => void;
  onSelectCity?: (cityName: string) => void;
}

export default function OwnerRecruiterConsole({
  onInjectContractor,
  onInjectProject,
  onSelectCity,
}: OwnerRecruiterConsoleProps) {
  const [state, setState] = useState<PopulationAgentState>(
    populationRankedRecruitmentService.getState()
  );
  const [activeTab, setActiveTab] = useState<"feed" | "contractors" | "homeowners" | "cities">("feed");
  const [filterCityQuery, setFilterCityQuery] = useState("");

  useEffect(() => {
    const unsub = populationRankedRecruitmentService.subscribe((st) => {
      setState({ ...st });
    });
    return () => unsub();
  }, []);

  const currentCity = state.citiesProgress[state.currentCityIndex] || state.citiesProgress[0];

  const handleToggleRunning = () => {
    if (state.isRunning) {
      populationRankedRecruitmentService.stop();
    } else {
      populationRankedRecruitmentService.start();
    }
  };

  const handleStepNext = () => {
    populationRankedRecruitmentService.executeNextStep(onInjectContractor, onInjectProject);
  };

  const handleSweepAll = () => {
    populationRankedRecruitmentService.recruitAllCitiesBatch(onInjectContractor, onInjectProject);
  };

  const handleReset = () => {
    populationRankedRecruitmentService.reset();
  };

  const filteredCities = state.citiesProgress.filter(
    (c) =>
      c.cityName.toLowerCase().includes(filterCityQuery.toLowerCase()) ||
      c.state.toLowerCase().includes(filterCityQuery.toLowerCase())
  );

  return (
    <div className="bg-zinc-950 border border-amber-500/30 rounded-3xl overflow-hidden shadow-2xl space-y-0 text-white" id="owner-recruiter-console">
      {/* Header Banner */}
      <div className="p-6 bg-gradient-to-r from-zinc-900 via-zinc-900/90 to-amber-950/40 border-b border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-inner shrink-0">
            <Bot className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-black text-white tracking-tight font-display">
                AI City Recruiter & Pipeline Tasks
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/40">
                50-City Crawler Active
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-1 max-w-2xl">
              Autonomous background crawler recruits verified contractors and discovers homeowner repair demands ordered by metropolitan population.
            </p>
          </div>
        </div>

        {/* Status Mode Badge */}
        <div className="flex items-center gap-2">
          <span className={`w-2.5 h-2.5 rounded-full ${state.isRunning ? "bg-emerald-400 animate-ping" : "bg-amber-400"}`} />
          <span className="text-xs font-bold font-mono text-zinc-300">
            {state.isRunning ? "AUTONOMOUS AGENT ACTIVE" : "AGENT PAUSED"}
          </span>
        </div>
      </div>

      {/* Control Strip */}
      <div className="p-4 bg-zinc-900/70 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-sm">
        {/* Active Target City Indicator */}
        <div className="flex items-center gap-3 bg-zinc-950/90 px-3.5 py-2 rounded-xl border border-zinc-800">
          <MapPin className="w-4 h-4 text-amber-400 animate-bounce" />
          <div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">
              Active Target (#{state.currentCityIndex + 1} of {state.citiesProgress.length})
            </div>
            <div className="text-white font-bold flex items-center gap-2 text-xs sm:text-sm">
              <span>{currentCity.cityName}, {currentCity.state}</span>
              <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded">
                {currentCity.population.toLocaleString()} Residents
              </span>
            </div>
          </div>
        </div>

        {/* Real-Time Metrics */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="bg-zinc-950 px-3 py-1.5 rounded-xl border border-zinc-800 flex items-center gap-2">
            <HardHat className="w-4 h-4 text-amber-400" />
            <span className="text-zinc-400 text-xs">Recruited Pros:</span>
            <span className="text-white font-bold font-mono">{state.totalRecruitedContractors}</span>
          </div>
          <div className="bg-zinc-950 px-3 py-1.5 rounded-xl border border-zinc-800 flex items-center gap-2">
            <Home className="w-4 h-4 text-emerald-400" />
            <span className="text-zinc-400 text-xs">Repairs Found:</span>
            <span className="text-white font-bold font-mono">{state.totalHomeownerDemands}</span>
          </div>
          <div className="bg-zinc-950 px-3 py-1.5 rounded-xl border border-zinc-800 flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-blue-400" />
            <span className="text-zinc-400 text-xs">Escrow Pipeline:</span>
            <span className="text-emerald-400 font-bold font-mono">
              ${state.totalPipelineValue.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleToggleRunning}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold text-xs transition shadow-md cursor-pointer ${
              state.isRunning
                ? "bg-red-500/20 text-red-300 border border-red-500/40 hover:bg-red-500/30"
                : "bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black"
            }`}
            id="owner-recruiter-toggle-btn"
          >
            {state.isRunning ? (
              <>
                <Pause className="w-3.5 h-3.5" /> Pause Agent
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" /> Run Autonomous Crawl
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleStepNext}
            className="flex items-center gap-1.5 px-3 py-2 bg-zinc-850 hover:bg-zinc-750 text-zinc-200 rounded-xl text-xs font-bold border border-zinc-700 transition cursor-pointer"
            title="Crawl next city in population order"
            id="owner-recruiter-next-btn"
          >
            <ChevronRight className="w-3.5 h-3.5 text-amber-400" /> Step Next
          </button>

          <button
            type="button"
            onClick={handleSweepAll}
            className="flex items-center gap-1.5 px-3 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-zinc-950 font-black rounded-xl text-xs transition shadow-lg cursor-pointer"
            title="1-Click batch crawl across all 50+ US cities"
            id="owner-recruiter-all-cities-btn"
          >
            <Zap className="w-3.5 h-3.5 fill-current" /> 1-Click All 50 Cities
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="p-2 bg-zinc-850 hover:bg-zinc-750 text-zinc-400 hover:text-white rounded-xl transition cursor-pointer border border-zinc-700"
            title="Reset progress to City #1"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Mode & Live Activity Bar */}
      <div className="px-4 py-2.5 bg-zinc-950 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400">
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-zinc-500 font-bold uppercase">Latest Action:</span>
          <span className="font-mono text-zinc-200 text-[11px]">{state.lastLogMessage || "Agent standby ready"}</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-zinc-500 text-[11px] font-bold">Target Mode:</span>
          {(["both", "contractors", "homeowners"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => populationRankedRecruitmentService.setMode(m)}
              className={`text-[10px] px-2.5 py-1 rounded-lg capitalize font-bold transition cursor-pointer ${
                state.activeMode === m
                  ? "bg-amber-500 text-zinc-950"
                  : "text-zinc-400 hover:text-white bg-zinc-900 border border-zinc-800"
              }`}
            >
              {m === "both" ? "Both (Pros + Demands)" : m}
            </button>
          ))}
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex border-b border-zinc-800 bg-zinc-900/60 px-4">
        <button
          type="button"
          onClick={() => setActiveTab("feed")}
          className={`py-3 px-4 text-xs font-bold flex items-center gap-2 border-b-2 transition cursor-pointer ${
            activeTab === "feed"
              ? "border-amber-400 text-amber-400"
              : "border-transparent text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" /> Live Agent Stream
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("cities")}
          className={`py-3 px-4 text-xs font-bold flex items-center gap-2 border-b-2 transition cursor-pointer ${
            activeTab === "cities"
              ? "border-amber-400 text-amber-400"
              : "border-transparent text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <MapPin className="w-3.5 h-3.5" /> 50 Cities Task Progress ({state.citiesProgress.filter(c => c.status === "completed").length}/50)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("contractors")}
          className={`py-3 px-4 text-xs font-bold flex items-center gap-2 border-b-2 transition cursor-pointer ${
            activeTab === "contractors"
              ? "border-amber-400 text-amber-400"
              : "border-transparent text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <HardHat className="w-3.5 h-3.5" /> Recruited Pros ({state.recruitedContractors.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("homeowners")}
          className={`py-3 px-4 text-xs font-bold flex items-center gap-2 border-b-2 transition cursor-pointer ${
            activeTab === "homeowners"
              ? "border-amber-400 text-amber-400"
              : "border-transparent text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <Home className="w-3.5 h-3.5" /> Homeowner Demands ({state.discoveredHomeowners.length})
        </button>
      </div>

      {/* Tab Panels */}
      <div className="p-4 sm:p-6 max-h-[500px] overflow-y-auto">
        {activeTab === "feed" && (
          <div className="space-y-3">
            {state.discoveredHomeowners.length === 0 && state.recruitedContractors.length === 0 ? (
              <div className="text-center py-12 text-zinc-500">
                <Bot className="w-12 h-12 mx-auto text-zinc-700 mb-3 animate-pulse" />
                <p className="text-sm font-semibold">No crawler activity yet</p>
                <p className="text-xs text-zinc-600 mt-1">Click "Run Autonomous Crawl" or "1-Click All 50 Cities" to recruit contractors and discover repairs.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {state.discoveredHomeowners.slice(0, 10).map((h) => (
                  <div key={h.id} className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 bg-emerald-500/20 text-emerald-400 rounded-lg">
                        <Home className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-bold text-white flex items-center gap-1.5">
                          <span>{h.title}</span>
                          <span className="text-[10px] text-zinc-400">in {h.city}, {h.state}</span>
                        </div>
                        <div className="text-zinc-400 text-[11px] truncate max-w-md">{h.description}</div>
                      </div>
                    </div>
                    <div className="text-right font-mono shrink-0">
                      <span className="font-bold text-emerald-400 text-sm">${h.estimatedBudget.toLocaleString()}</span>
                      <span className="block text-[10px] text-zinc-500">{h.urgency}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "cities" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="relative flex-1 max-w-xs">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Filter 50 cities..."
                  value={filterCityQuery}
                  onChange={(e) => setFilterCityQuery(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white focus:outline-hidden focus:border-amber-500"
                />
              </div>
              <span className="text-xs text-zinc-400 font-mono">
                Showing {filteredCities.length} of {state.citiesProgress.length} markets
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-500 uppercase text-[10px] font-mono">
                    <th className="pb-2">Pop. Rank</th>
                    <th className="pb-2">City & State</th>
                    <th className="pb-2 text-right">Population</th>
                    <th className="pb-2 text-center">Pros Recruited</th>
                    <th className="pb-2 text-center">Demands Found</th>
                    <th className="pb-2 text-right">Task Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850 font-medium">
                  {filteredCities.map((c, idx) => (
                    <tr key={`${c.cityName}-${c.state}`} className="hover:bg-zinc-900/60 transition">
                      <td className="py-2.5 font-mono text-zinc-500">#{idx + 1}</td>
                      <td className="py-2.5 font-bold text-white">
                        {c.cityName}, {c.state}
                      </td>
                      <td className="py-2.5 text-right font-mono text-zinc-400">{c.population.toLocaleString()}</td>
                      <td className="py-2.5 text-center text-amber-400 font-bold font-mono">{c.contractorRecruitCount}</td>
                      <td className="py-2.5 text-center text-emerald-400 font-bold font-mono">{c.homeownerDemandCount}</td>
                      <td className="py-2.5 text-right">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase font-mono ${
                          c.status === "completed"
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                            : c.status === "in_progress"
                            ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse"
                            : "bg-zinc-800 text-zinc-400"
                        }`}>
                          {c.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "contractors" && (
          <div className="space-y-2">
            {state.recruitedContractors.length === 0 ? (
              <p className="text-center py-8 text-zinc-500 text-xs">No contractors recruited yet. Run the crawler to recruit pros.</p>
            ) : (
              state.recruitedContractors.map((c) => (
                <div key={c.id} className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-white">{c.name} • {c.companyName}</span>
                    <span className="text-[10px] text-zinc-400 block">{c.city}, {c.state} • {c.categoryLabel} (Crew: {c.crewSize})</span>
                  </div>
                  <span className="text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-500/30">
                    Verified Pro
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "homeowners" && (
          <div className="space-y-2">
            {state.discoveredHomeowners.length === 0 ? (
              <p className="text-center py-8 text-zinc-500 text-xs">No repairs discovered yet. Run the crawler to discover homeowner demand.</p>
            ) : (
              state.discoveredHomeowners.map((h) => (
                <div key={h.id} className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-white">{h.title}</span>
                    <span className="text-[10px] text-zinc-400 block">{h.homeownerName} • {h.city}, {h.state} • Category: {h.repairCategory}</span>
                  </div>
                  <span className="text-sm font-mono font-black text-emerald-400">
                    ${h.estimatedBudget.toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
