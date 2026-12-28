import React, { useState, useEffect, useMemo } from "react";
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
  Check,
  RotateCcw,
  Zap,
  UserCheck,
  ShieldCheck,
  Scale,
  X,
} from "lucide-react";
import { Project, ProjectMilestone } from "../../types";
import { monetizationService } from "../../services/monetizationService";

interface ProjectMilestoneTrackerProps {
  project: Project;
  currentUser: any;
  onUpdateMilestones?: (updatedMilestones: ProjectMilestone[]) => void;
  onCompleteProject?: () => void;
  compact?: boolean;
}

export const DEFAULT_PROJECT_MILESTONES = (totalBudget: number): ProjectMilestone[] => {
  const b = totalBudget || 2500;
  const phase1 = Math.round(b * 0.3);
  const phase2 = Math.round(b * 0.4);
  const phase3 = Math.max(0, b - phase1 - phase2);
  return [
    {
      id: "ms-1-prep",
      order: 0,
      title: "Site Prep & Material Delivery",
      description: "Site protection, demo/prep work, and primary material drop on location.",
      percentage: 30,
      amount: phase1,
      status: "in_progress",
    },
    {
      id: "ms-2-build",
      order: 1,
      title: "Core Build & Rough-In Work",
      description: "Primary trade execution, rough mechanical/structural install, and midway walkthrough.",
      percentage: 40,
      amount: phase2,
      status: "pending",
    },
    {
      id: "ms-3-finish",
      order: 2,
      title: "Finishing, Cleanup & Final Walkthrough",
      description: "Trim, cosmetic finishes, debris cleanup, punch-list check, and final dual sign-off.",
      percentage: 30,
      amount: phase3,
      status: "pending",
    },
  ];
};

export function getMilestoneSummary(project: Project) {
  const list =
    project.milestones && project.milestones.length > 0
      ? project.milestones
      : DEFAULT_PROJECT_MILESTONES(project.budget || 2500);
  const totalBudget = project.budget || 2500;
  const totalAllocatedPercent = list.reduce((sum, m) => sum + (Number(m.percentage) || 0), 0);
  const signedOffCount = list.filter(
    (m) => m.status === "approved_released" || (Boolean(m.contractorSignedOff) && Boolean(m.homeownerSignedOff))
  ).length;
  const awaitingHomeownerCount = list.filter(
    (m) => m.status === "submitted" || (Boolean(m.contractorSignedOff) && !m.homeownerSignedOff && m.status !== "approved_released")
  ).length;
  const releasedAmount = list
    .filter((m) => m.status === "approved_released")
    .reduce((sum, m) => sum + (Number(m.amount) || 0), 0);
  const progressPercent = Math.min(100, Math.round((releasedAmount / (totalBudget || 1)) * 100));

  return {
    milestones: list,
    totalCount: list.length,
    signedOffCount,
    awaitingHomeownerCount,
    releasedAmount,
    remainingAmount: Math.max(0, totalBudget - releasedAmount),
    totalBudget,
    totalAllocatedPercent,
    progressPercent,
  };
}

function formatShortDate(iso?: string): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  } catch {
    return "";
  }
}

export default function ProjectMilestoneTracker({
  project,
  currentUser,
  onUpdateMilestones,
  onCompleteProject,
  compact = false,
}: ProjectMilestoneTrackerProps) {
  const [milestones, setMilestones] = useState<ProjectMilestone[]>(() =>
    project.milestones && project.milestones.length > 0
      ? project.milestones
      : DEFAULT_PROJECT_MILESTONES(project.budget || 2500)
  );

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [photoDrafts, setPhotoDrafts] = useState<Record<string, string>>({});
  const [revisionOpenId, setRevisionOpenId] = useState<string | null>(null);
  const [revisionDraft, setRevisionDraft] = useState("");
  const [feedback, setFeedback] = useState<{ kind: "success" | "info"; text: string } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newPercent, setNewPercent] = useState<number>(20);

  const [expressModal, setExpressModal] = useState<ProjectMilestone | null>(null);

  useEffect(() => {
    if (project.milestones && project.milestones.length > 0) {
      setMilestones(project.milestones);
    }
  }, [project.milestones]);

  const totalBudget = project.budget || 2500;
  const totalAllocatedPercent = useMemo(
    () => milestones.reduce((sum, m) => sum + (Number(m.percentage) || 0), 0),
    [milestones]
  );
  const releasedAmount = useMemo(
    () =>
      milestones
        .filter((m) => m.status === "approved_released")
        .reduce((sum, m) => sum + (Number(m.amount) || 0), 0),
    [milestones]
  );
  const signedOffCount = useMemo(
    () => milestones.filter((m) => m.status === "approved_released").length,
    [milestones]
  );
  const remainingAmount = Math.max(0, totalBudget - releasedAmount);
  const progressPercent = Math.min(100, Math.round((releasedAmount / (totalBudget || 1)) * 100));

  const isPlatformOwner = Boolean(currentUser?.role === "owner" || currentUser?.isPlatformOwner);
  const isHomeowner = Boolean(
    currentUser && (currentUser.id === project.customerId || currentUser.role === "customer" || isPlatformOwner)
  );
  const isContractor = Boolean(
    currentUser && (currentUser.role === "contractor" || isPlatformOwner)
  );
  const actorName = currentUser?.fullName || currentUser?.company || (isHomeowner ? "Homeowner" : "Contractor");

  const flash = (text: string, kind: "success" | "info" = "success") => {
    setFeedback({ kind, text });
    setTimeout(() => setFeedback(null), 4000);
  };

  const commitMilestones = (updated: ProjectMilestone[]) => {
    const normalized = updated.map((m, idx) => ({
      ...m,
      order: idx,
      updatedAt: new Date().toISOString(),
    }));
    setMilestones(normalized);
    if (onUpdateMilestones) {
      onUpdateMilestones(normalized);
    } else {
      try {
        const stored = localStorage.getItem("hsws_projects");
        if (stored) {
          const parsed: Project[] = JSON.parse(stored);
          const next = parsed.map((p) => {
            if (p.id === project.id) {
              const allReleased = normalized.every((m) => m.status === "approved_released");
              return {
                ...p,
                milestones: normalized,
                status: allReleased ? ("completed" as const) : p.status,
              };
            }
            return p;
          });
          localStorage.setItem("hsws_projects", JSON.stringify(next));
        }
      } catch {}
    }
  };

  // Contractor starts a pending phase
  const handleStartPhase = (milestoneId: string) => {
    const updated = milestones.map((m) =>
      m.id === milestoneId && m.status === "pending" ? { ...m, status: "in_progress" as const } : m
    );
    commitMilestones(updated);
    flash("Phase marked in progress.", "info");
  };

  // Contractor signs off on phase completion
  const handleContractorSignOff = (milestoneId: string) => {
    const now = new Date().toISOString();
    const noteText = (noteDrafts[milestoneId] || "").trim();
    const photoUrl = (photoDrafts[milestoneId] || "").trim();
    const safePhoto =
      photoUrl && (photoUrl.startsWith("https://") || photoUrl.startsWith("http://") || photoUrl.startsWith("data:image/"))
        ? photoUrl
        : undefined;

    let fullySigned = false;
    const updated = milestones.map((m) => {
      if (m.id !== milestoneId) return m;
      const alreadyHomeownerApproved = Boolean(m.homeownerSignedOff);
      fullySigned = alreadyHomeownerApproved;
      return {
        ...m,
        contractorSignedOff: true,
        contractorSignedOffBy: actorName,
        contractorSignedOffAt: now,
        submittedAt: now,
        contractorNotes: noteText || m.contractorNotes || "Phase completed and ready for final walkthrough.",
        proofPhotoUrl: safePhoto || m.proofPhotoUrl,
        revisionNotes: undefined,
        status: alreadyHomeownerApproved ? ("approved_released" as const) : ("submitted" as const),
        releasedAt: alreadyHomeownerApproved ? now : m.releasedAt,
      };
    });

    commitMilestones(updated);
    if (fullySigned) {
      flash("Both parties signed off. Phase completed and payout authorized.");
      if (updated.every((m) => m.status === "approved_released") && onCompleteProject) {
        onCompleteProject();
      }
    } else {
      flash("Contractor sign-off recorded. Waiting for homeowner approval.");
    }
  };

  // Contractor withdraws sign-off before homeowner releases payout
  const handleUndoContractorSignOff = (milestoneId: string) => {
    const updated = milestones.map((m) => {
      if (m.id !== milestoneId || m.status === "approved_released") return m;
      return {
        ...m,
        contractorSignedOff: false,
        contractorSignedOffBy: undefined,
        contractorSignedOffAt: undefined,
        status: "in_progress" as const,
      };
    });
    commitMilestones(updated);
    flash("Contractor sign-off withdrawn. Phase returned to in progress.", "info");
  };

  // Homeowner signs off on phase completion and releases payout
  const handleHomeownerSignOff = (milestoneId: string) => {
    setIsProcessing(true);
    const now = new Date().toISOString();
    const target = milestones.find((m) => m.id === milestoneId);

    const updated = milestones.map((m) => {
      if (m.id !== milestoneId) return m;
      return {
        ...m,
        homeownerSignedOff: true,
        homeownerSignedOffBy: actorName,
        homeownerSignedOffAt: now,
        contractorSignedOff: m.contractorSignedOff ?? true,
        contractorSignedOffBy: m.contractorSignedOffBy || "Assigned Contractor",
        contractorSignedOffAt: m.contractorSignedOffAt || now,
        status: "approved_released" as const,
        releasedAt: now,
        revisionNotes: undefined,
      };
    });

    if (target) {
      try {
        monetizationService.recordEscrowCommission(
          { ...project, budget: target.amount },
          target.contractorSignedOffBy || "Assigned Contractor",
          3
        );
      } catch {}
    }

    commitMilestones(updated);
    setIsProcessing(false);
    flash(`Phase signed off. $${(target?.amount || 0).toLocaleString()} authorized for release.`);

    if (updated.every((m) => m.status === "approved_released") && onCompleteProject) {
      onCompleteProject();
    }
  };

  // Homeowner requests revision before signing off
  const handleRequestRevision = (milestoneId: string) => {
    const reason = revisionDraft.trim();
    if (!reason) return;
    const now = new Date().toISOString();
    const updated = milestones.map((m) => {
      if (m.id !== milestoneId || m.status === "approved_released") return m;
      return {
        ...m,
        status: "in_progress" as const,
        contractorSignedOff: false,
        homeownerSignedOff: false,
        revisionNotes: reason,
        revisionRequestedBy: actorName,
        revisionRequestedAt: now,
      };
    });
    commitMilestones(updated);
    setRevisionOpenId(null);
    setRevisionDraft("");
    setExpandedId(milestoneId);
    flash("Revision requested. Contractor sign-off cleared until updated.", "info");
  };

  // Add custom phase
  const handleAddPhase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const pct = Math.max(5, Math.min(100, Number(newPercent) || 10));
    const amount = Math.round(totalBudget * (pct / 100));
    const created: ProjectMilestone = {
      id: `ms-phase-${Date.now()}`,
      order: milestones.length,
      title: newTitle.trim(),
      description: newDesc.trim() || "Custom project deliverable and walkthrough sign-off.",
      percentage: pct,
      amount,
      status: "pending",
    };
    commitMilestones([...milestones, created]);
    setNewTitle("");
    setNewDesc("");
    setShowAddForm(false);
    flash("Added new project phase.");
  };

  const handleDeletePhase = (milestoneId: string) => {
    const target = milestones.find((m) => m.id === milestoneId);
    if (!target || target.status === "approved_released" || milestones.length <= 1) return;
    commitMilestones(milestones.filter((m) => m.id !== milestoneId));
    flash("Removed pending phase.", "info");
  };

  // Proportionally rebalance phases to 100% total budget
  const handleAutoBalance = () => {
    if (milestones.length === 0) return;
    const sum = milestones.reduce((acc, m) => acc + (Number(m.percentage) || 0), 0) || 1;
    let allocatedPct = 0;
    let allocatedAmt = 0;
    const balanced = milestones.map((m, idx) => {
      if (idx === milestones.length - 1) {
        return {
          ...m,
          percentage: Math.max(1, 100 - allocatedPct),
          amount: Math.max(0, totalBudget - allocatedAmt),
        };
      }
      const nextPct = Math.max(1, Math.round(((Number(m.percentage) || 1) / sum) * 100));
      const nextAmt = Math.round((nextPct / 100) * totalBudget);
      allocatedPct += nextPct;
      allocatedAmt += nextAmt;
      return { ...m, percentage: nextPct, amount: nextAmt };
    });
    commitMilestones(balanced);
    flash("Phase percentages balanced to 100% of project budget.", "info");
  };

  const handleExecuteInstantExpress = async () => {
    if (!expressModal) return;
    setIsProcessing(true);
    try {
      await monetizationService.purchaseInstantEscrowExpress(
        currentUser || { id: "contractor-1", fullName: actorName },
        expressModal.amount,
        expressModal.title
      );
      flash(`Express cashout requested for $${expressModal.amount.toLocaleString()}.`);
      setExpressModal(null);
    } finally {
      setIsProcessing(false);
    }
  };

  const remainingAllocation = Math.max(5, 100 - totalAllocatedPercent);

  return (
    <div
      className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 space-y-4 text-zinc-900"
      id={`milestone-tracker-${project.id}`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-150 pb-3.5">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            <h4 className="font-display font-bold text-sm text-zinc-900">
              Phase Milestones &amp; Dual Sign-Off
            </h4>
            <span className="text-zinc-300" aria-hidden="true">/</span>
            <span className="text-xs font-medium text-zinc-500 tabular-nums">
              {signedOffCount} of {milestones.length} phases signed off
            </span>
          </div>
          <p className="text-xs text-zinc-500">
            Both contractor and homeowner sign off on each phase before funds release.
          </p>
        </div>

        {(isHomeowner || isContractor) && (
          <button
            type="button"
            onClick={() => {
              setNewPercent(remainingAllocation <= 60 ? remainingAllocation : 20);
              setShowAddForm((prev) => !prev);
            }}
            className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
            id={`add-milestone-phase-btn-${project.id}`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showAddForm ? "Close Form" : "Add Phase"}</span>
          </button>
        )}
      </div>

      {/* Summary Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="space-y-0.5">
          <span className="text-[11px] font-medium text-zinc-500 block">Progress</span>
          <span className="font-mono font-bold text-sm text-zinc-900 tabular-nums">
            {progressPercent}%
          </span>
        </div>
        <div className="space-y-0.5">
          <span className="text-[11px] font-medium text-zinc-500 block">Total Budget</span>
          <span className="font-mono font-bold text-sm text-zinc-900 tabular-nums">
            ${totalBudget.toLocaleString()}
          </span>
        </div>
        <div className="space-y-0.5">
          <span className="text-[11px] font-medium text-emerald-700 block">Released</span>
          <span className="font-mono font-bold text-sm text-emerald-700 tabular-nums">
            ${releasedAmount.toLocaleString()}
          </span>
        </div>
        <div className="space-y-0.5">
          <span className="text-[11px] font-medium text-zinc-500 block">Remaining</span>
          <span className="font-mono font-bold text-sm text-zinc-900 tabular-nums">
            ${remainingAmount.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Dynamic Segmented Progress Bar */}
      <div className="space-y-2">
        <div
          className="w-full h-2.5 bg-zinc-100 rounded-full overflow-hidden flex gap-0.5 p-0.5"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Project milestone completion progress"
        >
          {milestones.map((m) => {
            const widthShare =
              totalAllocatedPercent > 0
                ? (Math.max(1, Number(m.percentage) || 1) / totalAllocatedPercent) * 100
                : 100 / Math.max(1, milestones.length);
            const segColor =
              m.status === "approved_released"
                ? "bg-emerald-600"
                : m.status === "submitted"
                ? "bg-amber-500"
                : m.revisionNotes
                ? "bg-rose-500"
                : m.status === "in_progress"
                ? "bg-blue-600"
                : "bg-zinc-200";
            return (
              <div
                key={m.id}
                style={{ width: `${widthShare}%` }}
                className={`h-full rounded-xs transition-all duration-300 ${segColor}`}
                title={`${m.title} (${m.percentage}%) — ${m.status.replace(/_/g, " ")}`}
              />
            );
          })}
        </div>

        {/* Allocation Integrity Notice */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-xs bg-emerald-600 inline-block" /> Signed off
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-xs bg-amber-500 inline-block" /> Awaiting homeowner
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-xs bg-blue-600 inline-block" /> In progress
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-xs bg-rose-500 inline-block" /> Revision needed
            </span>
          </div>

          {totalAllocatedPercent !== 100 && (
            <button
              type="button"
              onClick={handleAutoBalance}
              className="inline-flex items-center gap-1 font-semibold text-amber-700 hover:text-amber-900 cursor-pointer"
              id={`balance-milestones-btn-${project.id}`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span className="tabular-nums">Total {totalAllocatedPercent}% — Balance to 100%</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Feedback Notice */}
      {feedback && (
        <div
          className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
            feedback.kind === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-zinc-50 border-zinc-200 text-zinc-800"
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Inline Add Phase Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddPhase}
          className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 space-y-3 text-xs"
          id={`add-phase-form-${project.id}`}
        >
          <div className="flex items-center justify-between">
            <h5 className="font-bold text-zinc-900">Add Custom Project Phase</h5>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
              aria-label="Cancel add phase"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              required
              placeholder="Phase title (e.g. Tile & Grout)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="sm:col-span-2 bg-white border border-zinc-300 rounded-lg px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
            />
            <div className="flex items-center gap-2 bg-white border border-zinc-300 rounded-lg px-3 py-2">
              <input
                type="number"
                min={5}
                max={100}
                value={newPercent}
                onChange={(e) => setNewPercent(Number(e.target.value))}
                className="w-full text-xs font-mono tabular-nums text-zinc-900 focus:outline-none"
              />
              <span className="text-zinc-500 font-semibold shrink-0">%</span>
            </div>
          </div>
          <input
            type="text"
            placeholder="Deliverables required for dual sign-off..."
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            className="w-full bg-white border border-zinc-300 rounded-lg px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-zinc-500 tabular-nums">
              Phase value: ${Math.round(totalBudget * (Math.max(5, Math.min(100, newPercent)) / 100)).toLocaleString()}
            </span>
            <button
              type="submit"
              className="px-4 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-xs font-bold cursor-pointer"
            >
              Save Phase
            </button>
          </div>
        </form>
      )}

      {/* Phase List with Dual Sign-Off Matrix */}
      <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-xl overflow-hidden">
        {milestones.map((milestone, idx) => {
          const isReleased = milestone.status === "approved_released";
          const isSubmitted = milestone.status === "submitted";
          const isInProgress = milestone.status === "in_progress";
          const isPending = milestone.status === "pending";
          const hasRevision = Boolean(milestone.revisionNotes) && !isReleased;
          const isExpanded = expandedId === milestone.id;
          const contractorSigned = Boolean(milestone.contractorSignedOff) || isReleased;
          const homeownerSigned = Boolean(milestone.homeownerSignedOff) || isReleased;

          const statusText = isReleased
            ? "Dual Sign-Off Complete"
            : isSubmitted
            ? "Awaiting Homeowner Sign-Off"
            : hasRevision
            ? "Revision Requested"
            : isInProgress
            ? "In Progress"
            : "Pending";

          const statusColor = isReleased
            ? "text-emerald-700"
            : isSubmitted
            ? "text-amber-700"
            : hasRevision
            ? "text-rose-700"
            : isInProgress
            ? "text-blue-700"
            : "text-zinc-500";

          return (
            <div key={milestone.id} className="bg-white">
              {/* Phase Summary Row */}
              <div className="p-3.5 sm:p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      <span className="font-mono font-bold text-zinc-400 tabular-nums">
                        {String(idx + 1).padStart(2, "0")}.
                      </span>
                      <span className="font-display font-bold text-zinc-900">{milestone.title}</span>
                      <span className="text-zinc-300" aria-hidden="true">/</span>
                      <span className={`font-semibold inline-flex items-center gap-1 ${statusColor}`}>
                        {isReleased ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : hasRevision ? (
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        ) : isSubmitted ? (
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                        ) : null}
                        <span>{statusText}</span>
                      </span>
                    </div>
                    {!compact && (
                      <p className="text-xs text-zinc-500 leading-relaxed pl-6">
                        {milestone.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0 pl-6 sm:pl-0">
                    <div className="text-right tabular-nums">
                      <span className="font-mono font-bold text-sm text-zinc-900 block">
                        ${(Number(milestone.amount) || 0).toLocaleString()}
                      </span>
                      <span className="text-[11px] text-zinc-400">{milestone.percentage}% share</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : milestone.id)}
                      className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition cursor-pointer"
                      aria-label={`Toggle details for ${milestone.title}`}
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Dual Sign-Off Status Strip */}
                <div className="pl-0 sm:pl-6 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center justify-between gap-2 bg-zinc-50 rounded-lg px-3 py-2 border border-zinc-200/80">
                    <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700 min-w-0 truncate">
                      <UserCheck
                        className={`w-3.5 h-3.5 shrink-0 ${
                          contractorSigned ? "text-emerald-600" : "text-zinc-400"
                        }`}
                      />
                      <span className="truncate">
                        Contractor:{" "}
                        <strong className={contractorSigned ? "text-emerald-800" : "text-zinc-500"}>
                          {contractorSigned ? "Signed Off" : "Not signed"}
                        </strong>
                      </span>
                    </span>
                    {contractorSigned && milestone.contractorSignedOffAt && (
                      <span className="text-[11px] text-zinc-400 font-mono tabular-nums shrink-0">
                        {formatShortDate(milestone.contractorSignedOffAt)}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 bg-zinc-50 rounded-lg px-3 py-2 border border-zinc-200/80">
                    <span className="inline-flex items-center gap-1.5 font-medium text-zinc-700 min-w-0 truncate">
                      <ShieldCheck
                        className={`w-3.5 h-3.5 shrink-0 ${
                          homeownerSigned ? "text-emerald-600" : "text-zinc-400"
                        }`}
                      />
                      <span className="truncate">
                        Homeowner:{" "}
                        <strong className={homeownerSigned ? "text-emerald-800" : "text-zinc-500"}>
                          {homeownerSigned ? "Approved" : "Pending"}
                        </strong>
                      </span>
                    </span>
                    {homeownerSigned && milestone.homeownerSignedOffAt && (
                      <span className="text-[11px] text-zinc-400 font-mono tabular-nums shrink-0">
                        {formatShortDate(milestone.homeownerSignedOffAt)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Action Row */}
                <div className="pl-0 sm:pl-6 flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {isPending && isContractor && (
                      <button
                        type="button"
                        onClick={() => handleStartPhase(milestone.id)}
                        className="px-3 py-1.5 bg-white hover:bg-zinc-100 text-zinc-800 border border-zinc-300 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap"
                      >
                        Start Phase
                      </button>
                    )}

                    {!isReleased && !contractorSigned && isContractor && (
                      <button
                        type="button"
                        onClick={() => handleContractorSignOff(milestone.id)}
                        className="px-3.5 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        id={`contractor-signoff-btn-${milestone.id}`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Contractor Sign Off</span>
                      </button>
                    )}

                    {!isReleased && contractorSigned && isContractor && (
                      <button
                        type="button"
                        onClick={() => handleUndoContractorSignOff(milestone.id)}
                        className="px-3 py-1.5 bg-white hover:bg-zinc-100 text-zinc-600 border border-zinc-300 rounded-lg text-xs font-semibold transition flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Undo Sign-Off</span>
                      </button>
                    )}

                    {!isReleased && isHomeowner && (
                      <>
                        <button
                          type="button"
                          disabled={isProcessing}
                          onClick={() => handleHomeownerSignOff(milestone.id)}
                          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                            isSubmitted
                              ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                              : "bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300"
                          }`}
                          id={`homeowner-signoff-btn-${milestone.id}`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {isSubmitted
                              ? `Approve & Release $${(Number(milestone.amount) || 0).toLocaleString()}`
                              : "Homeowner Sign Off & Release"}
                          </span>
                        </button>

                        {isSubmitted && (
                          <button
                            type="button"
                            onClick={() => {
                              setRevisionOpenId(revisionOpenId === milestone.id ? null : milestone.id);
                              setRevisionDraft("");
                            }}
                            className="px-3 py-1.5 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap"
                          >
                            Request Revision
                          </button>
                        )}
                      </>
                    )}

                    {isReleased && isContractor && (
                      <button
                        type="button"
                        onClick={() => setExpressModal(milestone)}
                        className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <Zap className="w-3 h-3" />
                        <span>Express Payout ($9.99)</span>
                      </button>
                    )}

                    {!currentUser && (
                      <span className="text-[11px] text-zinc-400">
                        Sign in as homeowner or assigned contractor to sign off phases.
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : milestone.id)}
                      className="text-[11px] font-semibold text-zinc-500 hover:text-zinc-900 underline cursor-pointer whitespace-nowrap"
                    >
                      {isExpanded ? "Hide Log" : "Notes & Proof"}
                    </button>
                    {!isReleased && milestones.length > 1 && (isHomeowner || isPlatformOwner) && (
                      <button
                        type="button"
                        onClick={() => handleDeletePhase(milestone.id)}
                        className="p-1 text-zinc-400 hover:text-rose-600 rounded-md cursor-pointer"
                        title="Remove phase"
                        aria-label={`Remove ${milestone.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Revision Request Box */}
                {revisionOpenId === milestone.id && (
                  <div className="sm:ml-6 bg-rose-50 border border-rose-200 rounded-xl p-3 space-y-2 text-xs">
                    <label className="font-bold text-rose-900 block">
                      What needs attention before sign-off?
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Touch up baseboard gap near hallway corner..."
                      value={revisionDraft}
                      onChange={(e) => setRevisionDraft(e.target.value)}
                      className="w-full bg-white border border-rose-200 rounded-lg px-3 py-1.5 text-xs text-zinc-900 focus:border-rose-500 focus:outline-none"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setRevisionOpenId(null)}
                        className="px-3 py-1 text-xs font-semibold text-zinc-600 hover:text-zinc-900 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRequestRevision(milestone.id)}
                        disabled={!revisionDraft.trim()}
                        className="px-3 py-1 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold cursor-pointer"
                      >
                        Send Revision Request
                      </button>
                    </div>
                  </div>
                )}

                {/* Expanded Notes & Proof Panel */}
                {isExpanded && (
                  <div className="sm:ml-6 bg-zinc-50 border border-zinc-200 rounded-xl p-3.5 space-y-3 text-xs">
                    {milestone.revisionNotes && (
                      <div className="text-rose-900 bg-rose-50 border border-rose-200 rounded-lg p-2.5 space-y-0.5">
                        <span className="font-bold block">Revision Note</span>
                        <p>{milestone.revisionNotes}</p>
                        {milestone.revisionRequestedAt && (
                          <span className="text-[11px] text-rose-700 block tabular-nums">
                            {milestone.revisionRequestedBy || "Homeowner"} /{" "}
                            {new Date(milestone.revisionRequestedAt).toLocaleString()}
                          </span>
                        )}
                      </div>
                    )}

                    {milestone.contractorNotes && (
                      <div className="space-y-0.5">
                        <span className="text-[11px] font-semibold text-zinc-500 block">
                          Field Completion Note
                        </span>
                        <p className="text-zinc-800">{milestone.contractorNotes}</p>
                      </div>
                    )}

                    {milestone.proofPhotoUrl && (
                      <div className="space-y-1">
                        <span className="text-[11px] font-semibold text-zinc-500 block">
                          Attached Proof Photo
                        </span>
                        <img
                          src={milestone.proofPhotoUrl}
                          alt={`${milestone.title} proof`}
                          className="w-full max-w-xs h-36 object-cover rounded-lg border border-zinc-200"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    )}

                    {(milestone.contractorSignedOffBy || milestone.homeownerSignedOffBy) && (
                      <div className="text-[11px] text-zinc-500 flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
                        {milestone.contractorSignedOffBy && (
                          <span>
                            Contractor sign-off: <strong className="text-zinc-700">{milestone.contractorSignedOffBy}</strong>
                            {milestone.contractorSignedOffAt ? ` (${new Date(milestone.contractorSignedOffAt).toLocaleString()})` : ""}
                          </span>
                        )}
                        {milestone.homeownerSignedOffBy && (
                          <span>
                            Homeowner approval: <strong className="text-zinc-700">{milestone.homeownerSignedOffBy}</strong>
                            {milestone.homeownerSignedOffAt ? ` (${new Date(milestone.homeownerSignedOffAt).toLocaleString()})` : ""}
                          </span>
                        )}
                      </div>
                    )}

                    {!isReleased && (isContractor || isHomeowner) && (
                      <div className="space-y-2 pt-2 border-t border-zinc-200">
                        <input
                          type="text"
                          placeholder="Add completion note or inspection update..."
                          value={noteDrafts[milestone.id] ?? ""}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({ ...prev, [milestone.id]: e.target.value }))
                          }
                          className="w-full bg-white border border-zinc-300 rounded-lg px-3 py-1.5 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                        />
                        {isContractor && (
                          <input
                            type="url"
                            placeholder="Optional proof photo URL (https://...)"
                            value={photoDrafts[milestone.id] ?? ""}
                            onChange={(e) =>
                              setPhotoDrafts((prev) => ({ ...prev, [milestone.id]: e.target.value }))
                            }
                            className="w-full bg-white border border-zinc-300 rounded-lg px-3 py-1.5 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const note = (noteDrafts[milestone.id] || "").trim();
                            const photo = (photoDrafts[milestone.id] || "").trim();
                            if (!note && !photo) return;
                            const updated = milestones.map((m) =>
                              m.id === milestone.id
                                ? {
                                    ...m,
                                    contractorNotes: note || m.contractorNotes,
                                    proofPhotoUrl:
                                      photo && (photo.startsWith("https://") || photo.startsWith("http://"))
                                        ? photo
                                        : m.proofPhotoUrl,
                                  }
                                : m
                            );
                            commitMilestones(updated);
                            setNoteDrafts((prev) => ({ ...prev, [milestone.id]: "" }));
                            setPhotoDrafts((prev) => ({ ...prev, [milestone.id]: "" }));
                            flash("Updated phase log.", "info");
                          }}
                          className="px-3.5 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-xs font-bold cursor-pointer"
                        >
                          Save Note
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Express Payout Modal */}
      {expressModal && (
        <div className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-zinc-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl text-zinc-900">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-base">Express Same-Day Payout</h3>
                <p className="text-xs text-zinc-500 mt-0.5">{expressModal.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setExpressModal(null)}
                className="p-1 text-zinc-400 hover:text-zinc-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-xl text-xs">
              <div className="p-3 flex justify-between tabular-nums">
                <span className="text-zinc-500">Released Phase Amount</span>
                <span className="font-mono font-bold">${expressModal.amount.toLocaleString()}</span>
              </div>
              <div className="p-3 flex justify-between tabular-nums">
                <span className="text-zinc-500">Express Transfer Fee</span>
                <span className="font-mono font-semibold text-amber-700">$9.99</span>
              </div>
              <div className="p-3 flex justify-between tabular-nums font-bold">
                <span>Net Deposit</span>
                <span className="font-mono text-emerald-700">
                  ${Math.max(0, expressModal.amount - 9.99).toFixed(2)}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setExpressModal(null)}
                className="w-1/2 py-2.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 rounded-xl text-xs font-bold cursor-pointer"
              >
                Keep Free ACH
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleExecuteInstantExpress}
                className="w-1/2 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Cash Out Now ($9.99)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
