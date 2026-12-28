import React from "react";
import { X, Star, ShieldCheck, MessageSquare, CheckCircle2, MinusCircle, Trash2 } from "lucide-react";
import { ContractorUser } from "../types";
import { computeContractorTradeSkills } from "../utils/tradeSkillMetrics";

interface ContractorCompareModalProps {
  contractors: ContractorUser[];
  onRemove: (contractorId: string) => void;
  onClear: () => void;
  onClose: () => void;
  onStartChat?: (recipientId: string, recipientName: string, recipientRole: "customer" | "contractor") => void;
}

export default function ContractorCompareModal({
  contractors,
  onRemove,
  onClear,
  onClose,
  onStartChat,
}: ContractorCompareModalProps) {
  const scored = contractors.map((contractor) => ({
    contractor,
    skills: computeContractorTradeSkills(contractor),
  }));

  const bestScore = scored.length > 0 ? Math.max(...scored.map((s) => s.skills.overallScore)) : 0;
  const bestJobs = scored.length > 0 ? Math.max(...scored.map((s) => s.skills.completedProjects)) : 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      id="contractor-compare-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
    >
      <div className="bg-white border border-zinc-200 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="compare-modal-title" className="font-display font-bold text-lg text-zinc-900">
              Compare Trade Professionals
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
              {scored.length} selected / Side-by-side skill score, completed jobs, ratings, and credentials
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {scored.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                className="px-3 py-2 text-xs font-semibold text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 rounded-xl transition cursor-pointer whitespace-nowrap"
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-xl transition cursor-pointer"
              aria-label="Close comparison dialog"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Comparison Grid */}
        <div className="flex-1 overflow-auto p-6">
          {scored.length === 0 ? (
            <div className="text-center py-12 space-y-2">
              <p className="text-sm font-semibold text-zinc-700">No contractors selected yet.</p>
              <p className="text-xs text-zinc-500">Select Compare on up to 3 contractor cards to inspect them side by side.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="border-b border-zinc-200">
                    <th className="py-3 pr-4 text-xs font-semibold text-zinc-500 w-44 align-bottom">
                      Comparison Criteria
                    </th>
                    {scored.map(({ contractor, skills }) => (
                      <th key={contractor.id} className="py-3 px-4 align-top">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-display font-bold text-sm text-zinc-900 truncate">
                              {contractor.fullName}
                            </p>
                            <p className="text-xs font-normal text-zinc-500 truncate mt-0.5">
                              {contractor.company || "Independent Contractor"}
                            </p>
                            <p className="text-[11px] font-normal text-zinc-400 mt-1">
                              {contractor.city}, {contractor.state} {contractor.zipCode}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemove(contractor.id)}
                            className="p-1.5 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer shrink-0"
                            title={`Remove ${contractor.fullName}`}
                            aria-label={`Remove ${contractor.fullName} from comparison`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="mt-3">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-xs font-semibold text-zinc-700">{skills.tier}</span>
                            <span className="font-mono font-bold text-sm tabular-nums text-zinc-900">
                              {skills.overallScore}/100
                            </span>
                          </div>
                          <div className="mt-1.5 h-2 w-full bg-zinc-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                skills.overallScore === bestScore && scored.length > 1
                                  ? "bg-amber-600"
                                  : "bg-zinc-800"
                              }`}
                              style={{ width: `${skills.overallScore}%` }}
                            />
                          </div>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 text-xs">
                  <tr>
                    <td className="py-3.5 pr-4 font-semibold text-zinc-600">Client Rating</td>
                    {scored.map(({ contractor, skills }) => (
                      <td key={contractor.id} className="py-3.5 px-4 tabular-nums">
                        {skills.averageRating !== null ? (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-900">
                            <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                            <span>{skills.averageRating.toFixed(1)}</span>
                            <span className="text-zinc-400 font-normal">({skills.reviewCount} reviews)</span>
                          </span>
                        ) : (
                          <span className="text-zinc-400">No reviews yet</span>
                        )}
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="py-3.5 pr-4 font-semibold text-zinc-600">Completed Projects</td>
                    {scored.map(({ contractor, skills }) => (
                      <td key={contractor.id} className="py-3.5 px-4 tabular-nums">
                        <span
                          className={`font-mono font-semibold ${
                            skills.completedProjects === bestJobs && scored.length > 1
                              ? "text-emerald-700"
                              : "text-zinc-900"
                          }`}
                        >
                          {skills.completedProjects} completed
                        </span>
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="py-3.5 pr-4 font-semibold text-zinc-600">Availability</td>
                    {scored.map(({ contractor }) => (
                      <td key={contractor.id} className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 font-semibold ${
                            contractor.availableNow ? "text-emerald-700" : "text-zinc-500"
                          }`}
                        >
                          {contractor.availableNow ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <MinusCircle className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{contractor.availableNow ? "Available Now" : "Busy / Offline"}</span>
                        </span>
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="py-3.5 pr-4 font-semibold text-zinc-600">Insurance & License</td>
                    {scored.map(({ contractor }) => {
                      const insured = Boolean(contractor.insuranceUrl);
                      const verified = Boolean(
                        contractor.verifiedProBadge ||
                          (typeof window !== "undefined" &&
                            window.localStorage.getItem(`hsws_contractor_verified_badge_${contractor.id}`) === "true")
                      );
                      return (
                        <td key={contractor.id} className="py-3.5 px-4 space-y-1">
                          <div className="flex items-center gap-1.5">
                            <ShieldCheck
                              className={`w-3.5 h-3.5 shrink-0 ${insured ? "text-emerald-600" : "text-zinc-300"}`}
                            />
                            <span className={insured ? "text-zinc-900 font-medium" : "text-zinc-400"}>
                              {insured ? "Insurance on file" : "No insurance uploaded"}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <CheckCircle2
                              className={`w-3.5 h-3.5 shrink-0 ${verified ? "text-amber-600" : "text-zinc-300"}`}
                            />
                            <span className={verified ? "text-zinc-900 font-medium" : "text-zinc-400"}>
                              {verified ? "Verified License & Check" : "Pending verification"}
                            </span>
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  <tr>
                    <td className="py-3.5 pr-4 font-semibold text-zinc-600 align-top">Skill Breakdown</td>
                    {scored.map(({ contractor, skills }) => (
                      <td key={contractor.id} className="py-3.5 px-4 space-y-2 align-top">
                        {skills.metrics.map((metric) => (
                          <div key={metric.id} className="space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="text-zinc-600">{metric.label}</span>
                              <span className="font-mono tabular-nums text-zinc-800">{metric.score}%</span>
                            </div>
                            <div className="h-1.5 w-full bg-zinc-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-zinc-700 rounded-full"
                                style={{ width: `${metric.score}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="py-3.5 pr-4 font-semibold text-zinc-600 align-top">Trade Specialties</td>
                    {scored.map(({ contractor }) => (
                      <td key={contractor.id} className="py-3.5 px-4 align-top text-zinc-700 leading-relaxed">
                        {contractor.trades.join(" · ")}
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="py-4 pr-4 font-semibold text-zinc-600">Action</td>
                    {scored.map(({ contractor }) => (
                      <td key={contractor.id} className="py-4 px-4">
                        <button
                          type="button"
                          onClick={() => {
                            onStartChat?.(contractor.id, contractor.fullName, "contractor");
                            onClose();
                          }}
                          className="w-full px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Message Pro</span>
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
