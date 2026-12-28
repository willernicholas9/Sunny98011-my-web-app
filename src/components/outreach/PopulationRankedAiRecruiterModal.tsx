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
  RecruitmentTargetCategory,
} from "../../services/populationRankedRecruitmentService";
import { ContractorUser, Project } from "../../types";

interface PopulationRankedAiRecruiterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInjectContractor?: (contractor: ContractorUser) => void;
  onInjectProject?: (project: Project) => void;
  onSelectCity?: (cityName: string) => void;
}

export default function PopulationRankedAiRecruiterModal({
  isOpen,
  onClose,
  onInjectContractor,
  onInjectProject,
  onSelectCity,
}: PopulationRankedAiRecruiterModalProps) {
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

  if (!isOpen) return null;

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
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-zinc-950 border border-amber-500/30 rounded-2xl w-full max-w-5xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Top Header Bar */}
        <div className="p-4 sm:p-6 bg-gradient-to-r from-zinc-900 via-zinc-900/90 to-amber-950/40 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-inner">
              <Bot className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white tracking-tight">
                  Autonomous Population AI Recruiter & Demand Finder
                </h2>
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/30">
                  Largest ➔ Smallest City Crawler
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Automatically recruits General Contractors, Construction Companies, Handymen, Small Businesses & 1–2 Man Crews while finding Homeowners with urgent repairs.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800/80 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Controller Strip */}
        <div className="p-4 bg-zinc-900/70 border-b border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-sm">
          {/* Current Target City Indicator */}
          <div className="flex items-center gap-3 bg-zinc-950/80 px-3.5 py-2 rounded-xl border border-zinc-800">
            <MapPin className="w-4 h-4 text-amber-400 animate-bounce" />
            <div>
              <div className="text-[11px] uppercase tracking-wider text-zinc-500 font-semibold">
                Active Target (#{state.currentCityIndex + 1} of {state.citiesProgress.length})
              </div>
              <div className="text-white font-bold flex items-center gap-2">
                <span>{currentCity.cityName}, {currentCity.state}</span>
                <span className="text-xs font-mono text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded">
                  {currentCity.population.toLocaleString()} Residents
                </span>
              </div>
            </div>
          </div>

          {/* Quick Stats Badges */}
          <div className="flex items-center gap-2">
            <div className="bg-zinc-950 px-3 py-1.5 rounded-lg border border-zinc-800 flex items-center gap-2">
              <HardHat className="w-4 h-4 text-amber-400" />
              <span className="text-zinc-400 text-xs">Recruited Pros:</span>
              <span className="text-white font-bold">{state.totalRecruitedContractors}</span>
            </div>
            <div className="bg-zinc-950 px-3 py-1.5 rounded-lg border border-zinc-800 flex items-center gap-2">
              <Home className="w-4 h-4 text-emerald-400" />
              <span className="text-zinc-400 text-xs">Repairs Found:</span>
              <span className="text-white font-bold">{state.totalHomeownerDemands}</span>
            </div>
            <div className="bg-zinc-950 px-3 py-1.5 rounded-lg border border-zinc-800 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-blue-400" />
              <span className="text-zinc-400 text-xs">Escrow Value:</span>
              <span className="text-emerald-400 font-bold font-mono">
                ${state.totalPipelineValue.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Control Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleToggleRunning}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-medium text-xs transition-all shadow-md ${
                state.isRunning
                  ? "bg-red-500/20 text-red-300 border border-red-500/40 hover:bg-red-500/30"
                  : "bg-emerald-500 hover:bg-emerald-600 text-black font-semibold"
              }`}
            >
              {state.isRunning ? (
                <>
                  <Pause className="w-3.5 h-3.5" /> Pause Agent
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-black" /> Run Autonomous Crawl
                </>
              )}
            </button>

            <button
              onClick={handleStepNext}
              className="flex items-center gap-1.5 px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-xl text-xs font-medium border border-zinc-700 transition-colors"
              title="Crawl next city in population order"
            >
              <ChevronRight className="w-3.5 h-3.5 text-amber-400" /> Next City
            </button>

            <button
              onClick={handleSweepAll}
              className="flex items-center gap-1.5 px-3 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-black font-bold rounded-xl text-xs transition-all shadow-lg"
              title="1-Click batch crawl across all 50+ US cities"
            >
              <Zap className="w-3.5 h-3.5 fill-black" /> 1-Click All Cities
            </button>

            <button
              onClick={handleReset}
              className="p-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white rounded-xl transition-colors"
              title="Reset progress to City #1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Live Status Message */}
        <div className="px-4 py-2 bg-zinc-950 border-b border-zinc-800/80 flex items-center justify-between text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${state.isRunning ? "bg-emerald-400 animate-ping" : "bg-amber-400"}`} />
            <span className="font-mono text-zinc-300">{state.lastLogMessage}</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-zinc-500 text-[11px]">Mode:</span>
            {(["both", "contractors", "homeowners"] as const).map((m) => (
              <button
                key={m}
                onClick={() => populationRankedRecruitmentService.setMode(m)}
                className={`text-[11px] px-2 py-0.5 rounded capitalize ${
                  state.activeMode === m
                    ? "bg-amber-500 text-black font-bold"
                    : "text-zinc-400 hover:text-white bg-zinc-900 border border-zinc-800"
                }`}
              >
                {m === "both" ? "Both (Pros + Demands)" : m}
              </button>
            ))}
          </div>
        </div>

        {/* Content Tabs */}
        <div className="flex border-b border-zinc-800 bg-zinc-900/50 px-4">
          <button
            onClick={() => setActiveTab("feed")}
            className={`py-3 px-4 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors ${
              activeTab === "feed"
                ? "border-amber-400 text-amber-400"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" /> Live Agent Feed
          </button>
          <button
            onClick={() => setActiveTab("contractors")}
            className={`py-3 px-4 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors ${
              activeTab === "contractors"
                ? "border-amber-400 text-amber-400"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <HardHat className="w-3.5 h-3.5" /> Recruited Pros & Crews ({state.recruitedContractors.length})
          </button>
          <button
            onClick={() => setActiveTab("homeowners")}
            className={`py-3 px-4 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors ${
              activeTab === "homeowners"
                ? "border-amber-400 text-amber-400"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Home className="w-3.5 h-3.5" /> Homeowner Repairs Found ({state.discoveredHomeowners.length})
          </button>
          <button
            onClick={() => setActiveTab("cities")}
            className={`py-3 px-4 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors ${
              activeTab === "cities"
                ? "border-amber-400 text-amber-400"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Building className="w-3.5 h-3.5" /> All US Cities Ranked ({state.citiesProgress.length})
          </button>
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {/* TAB 1: LIVE FEED */}
          {activeTab === "feed" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Left Column: Recent Recruits */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                    <HardHat className="w-4 h-4" /> Latest Recruited Contractors
                  </h3>
                  <span className="text-[11px] text-zinc-500 font-mono">
                    {state.recruitedContractors.length} active
                  </span>
                </div>

                {state.recruitedContractors.length === 0 ? (
                  <div className="p-8 border border-dashed border-zinc-800 rounded-xl text-center text-zinc-500 text-xs">
                    No contractors recruited yet. Click <strong>Run Autonomous Crawl</strong> or <strong>1-Click All Cities</strong> to begin.
                  </div>
                ) : (
                  state.recruitedContractors.slice(0, 6).map((con) => (
                    <div
                      key={con.id}
                      className="p-3.5 bg-zinc-900/90 border border-zinc-800 hover:border-amber-500/40 rounded-xl transition-all flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-sm">{con.companyName}</span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-400 font-medium border border-emerald-500/20">
                            {con.crewSize}
                          </span>
                        </div>
                        <div className="text-xs text-zinc-400 mt-0.5">
                          {con.name} • <span className="text-amber-300">{con.categoryLabel}</span>
                        </div>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {con.trades.map((t) => (
                            <span key={t} className="text-[10px] bg-zinc-800 text-zinc-300 px-1.5 py-0.5 rounded">
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="text-right flex flex-col items-end gap-1">
                        <span className="text-xs text-zinc-300 font-semibold flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-amber-400" /> {con.city}, {con.state}
                        </span>
                        <span className="text-[10px] text-zinc-500 font-mono">
                          Pop: {con.population.toLocaleString()}
                        </span>
                        {onSelectCity && (
                          <button
                            onClick={() => {
                              onSelectCity(con.city);
                              onClose();
                            }}
                            className="mt-1 text-[10px] text-amber-400 hover:underline"
                          >
                            Jump to City ➔
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Right Column: Homeowner Repair Demands */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                    <Home className="w-4 h-4" /> Homeowner Repair Opportunities
                  </h3>
                  <span className="text-[11px] text-zinc-500 font-mono">
                    {state.discoveredHomeowners.length} active
                  </span>
                </div>

                {state.discoveredHomeowners.length === 0 ? (
                  <div className="p-8 border border-dashed border-zinc-800 rounded-xl text-center text-zinc-500 text-xs">
                    No homeowner repairs discovered yet. Click <strong>Run Autonomous Crawl</strong> to scan from largest to smallest population cities.
                  </div>
                ) : (
                  state.discoveredHomeowners.slice(0, 6).map((dem) => (
                    <div
                      key={dem.id}
                      className="p-3.5 bg-zinc-900/90 border border-zinc-800 hover:border-emerald-500/40 rounded-xl transition-all space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white text-sm">{dem.title}</span>
                            {dem.urgency === "emergency" && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] bg-red-500/10 text-red-400 font-semibold border border-red-500/30 flex items-center gap-1">
                                <Flame className="w-3 h-3" /> Urgent
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-zinc-400">
                            Homeowner: <span className="text-zinc-200">{dem.homeownerName}</span> • {dem.city}, {dem.state}
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-sm font-bold text-emerald-400 font-mono">
                            ${dem.estimatedBudget.toLocaleString()}
                          </span>
                          <div className="text-[10px] text-zinc-500 font-mono">
                            Pop: {dem.population.toLocaleString()}
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-zinc-400 line-clamp-2">{dem.description}</p>
                      {onSelectCity && (
                        <div className="flex justify-end">
                          <button
                            onClick={() => {
                              onSelectCity(dem.city);
                              onClose();
                            }}
                            className="text-[10px] text-emerald-400 hover:underline flex items-center gap-1"
                          >
                            Filter listings for {dem.city} ➔
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 2: ALL RECRUITED CONTRACTORS */}
          {activeTab === "contractors" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Showing all recruited contractors and companies across US markets</span>
                <span className="font-bold text-white">Total: {state.recruitedContractors.length}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {state.recruitedContractors.map((c) => (
                  <div
                    key={c.id}
                    className="p-3 bg-zinc-900 border border-zinc-800 rounded-xl space-y-2 hover:border-zinc-700 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-bold text-white text-sm">{c.companyName}</div>
                        <div className="text-xs text-zinc-400">{c.name}</div>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
                        {c.categoryLabel}
                      </span>
                    </div>
                    <div className="text-xs text-zinc-300 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-amber-400" /> {c.city}, {c.state} (Pop: {c.population.toLocaleString()})
                    </div>
                    <div className="text-[11px] text-zinc-400 font-mono">
                      📞 {c.phone}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {c.trades.map((t) => (
                        <span key={t} className="text-[9px] bg-zinc-800 text-zinc-300 px-1 py-0.5 rounded">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: ALL HOMEOWNER DEMANDS */}
          {activeTab === "homeowners" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>All discovered homeowner repair vacancies sorted by city</span>
                <span className="font-bold text-emerald-400">Pipeline: ${state.totalPipelineValue.toLocaleString()}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {state.discoveredHomeowners.map((d) => (
                  <div
                    key={d.id}
                    className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl space-y-2"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-bold text-white text-sm">{d.title}</div>
                        <div className="text-xs text-zinc-400">
                          {d.homeownerName} • {d.city}, {d.state}
                        </div>
                      </div>
                      <span className="font-mono text-emerald-400 font-bold text-sm">
                        ${d.estimatedBudget.toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400">{d.description}</p>
                    <div className="text-[10px] text-zinc-500 font-mono flex items-center justify-between pt-1 border-t border-zinc-800">
                      <span>Category: {d.repairCategory}</span>
                      <span>City Pop: {d.population.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: ALL US CITIES LEADERBOARD */}
          {activeTab === "cities" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-zinc-500" />
                  <input
                    type="text"
                    value={filterCityQuery}
                    onChange={(e) => setFilterCityQuery(e.target.value)}
                    placeholder="Search city or state..."
                    className="w-full pl-9 pr-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div className="text-xs text-zinc-400">
                  Ranked from <strong>#1 Largest Population</strong> down to Smallest
                </div>
              </div>

              <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-900 border-b border-zinc-800 text-zinc-400">
                    <tr>
                      <th className="py-2.5 px-3">Rank</th>
                      <th className="py-2.5 px-3">City & State</th>
                      <th className="py-2.5 px-3">US Census Population</th>
                      <th className="py-2.5 px-3">Recruited Pros</th>
                      <th className="py-2.5 px-3">Homeowner Repairs</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800">
                    {filteredCities.map((c, idx) => {
                      const isCurrent = state.currentCityIndex === idx;
                      return (
                        <tr
                          key={`${c.cityName}-${c.state}`}
                          className={`hover:bg-zinc-800/40 transition-colors ${
                            isCurrent ? "bg-amber-500/10" : ""
                          }`}
                        >
                          <td className="py-2.5 px-3 font-mono font-bold text-zinc-400">
                            #{idx + 1}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-white flex items-center gap-2">
                            {c.cityName}, {c.state}
                            {isCurrent && (
                              <span className="text-[9px] bg-amber-400 text-black px-1.5 py-0.2 rounded font-bold">
                                ACTIVE
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-zinc-300">
                            {c.population.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-semibold text-amber-400">
                              {c.contractorRecruitCount}
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="font-semibold text-emerald-400">
                              {c.homeownerDemandCount}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            {onSelectCity && (
                              <button
                                onClick={() => {
                                  onSelectCity(c.cityName);
                                  onClose();
                                }}
                                className="text-[11px] text-amber-400 hover:text-amber-300 hover:underline"
                              >
                                Filter Forum ➔
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer info bar */}
        <div className="p-3 bg-zinc-950 border-t border-zinc-800 flex items-center justify-between text-[11px] text-zinc-500">
          <span>
            Hot Spot Workshop Autonomous Engine • Realtime 70-Mile Radius Geospatial Matching
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg transition-colors font-medium"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
