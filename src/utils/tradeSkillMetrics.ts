import { ContractorUser } from "../types";

export type TradeSkillTier = "Elite Master" | "Master Pro" | "Skilled Specialist" | "Rising Pro";

export interface TradeSkillSubMetric {
  id: string;
  label: string;
  score: number; // 0-100
  detail: string;
}

export interface TradeSkillSummary {
  overallScore: number; // 0-100 weighted composite
  tier: TradeSkillTier;
  tierDescription: string;
  completedProjects: number;
  reviewCount: number;
  averageRating: number | null;
  verifiedCredentialsCount: number;
  metrics: TradeSkillSubMetric[];
}

export function getContractorCompletedCount(contractor: ContractorUser): number {
  if (typeof contractor.completedProjectsCount === "number" && Number.isFinite(contractor.completedProjectsCount)) {
    return Math.max(0, Math.round(contractor.completedProjectsCount));
  }
  // Fall back strictly to review count as verifiable floor when completedProjectsCount is unset
  return contractor.reviews?.length || 0;
}

export function computeContractorTradeSkills(contractor: ContractorUser): TradeSkillSummary {
  const reviews = Array.isArray(contractor.reviews) ? contractor.reviews : [];
  const reviewCount = reviews.length;
  const averageRating =
    reviewCount > 0
      ? Number((reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / reviewCount).toFixed(1))
      : null;

  const completedProjects = getContractorCompletedCount(contractor);
  const tradesCount = Array.isArray(contractor.trades) ? contractor.trades.length : 0;
  const portfolioCount =
    (contractor.beforeAfterPairs?.length || 0) * 2 + (contractor.portfolioPhotos?.length || 0);

  const hasInsurance = Boolean(contractor.insuranceUrl);
  const hasVerifiedBadge =
    Boolean(contractor.verifiedProBadge) ||
    (typeof window !== "undefined" &&
      window.localStorage.getItem(`hsws_contractor_verified_badge_${contractor.id}`) === "true");
  const hasLicenseFile = Boolean(contractor.licensePhotoUrl);

  const verifiedCredentialsCount =
    (hasInsurance ? 1 : 0) + (hasVerifiedBadge ? 1 : 0) + (hasLicenseFile ? 1 : 0);

  // Sub-metric 1: Completed Project Track Record (caps at 25 completed jobs for 100%)
  const experienceScore = Math.min(100, Math.round((completedProjects / 25) * 100));

  // Sub-metric 2: Verified Client Rating Quality (weighted with sample confidence)
  const ratingBase = averageRating !== null ? (averageRating / 5) * 100 : 0;
  const sampleConfidence = reviewCount === 0 ? 0 : Math.min(1, 0.65 + (reviewCount / 10) * 0.35);
  const qualityScore = Math.round(ratingBase * sampleConfidence);

  // Sub-metric 3: Credential & Insurance Readiness
  const complianceScore = Math.min(
    100,
    (hasInsurance ? 40 : 0) +
      (hasVerifiedBadge ? 40 : 0) +
      (hasLicenseFile ? 20 : 0)
  );

  // Sub-metric 4: Trade Coverage & Portfolio Proof
  const versatilityScore = Math.min(
    100,
    Math.min(60, tradesCount * 15) + Math.min(40, portfolioCount * 10)
  );

  const overallScore = Math.round(
    experienceScore * 0.35 +
      qualityScore * 0.35 +
      complianceScore * 0.2 +
      versatilityScore * 0.1
  );

  let tier: TradeSkillTier = "Rising Pro";
  let tierDescription = "Building verified field history and client reviews.";

  if (overallScore >= 85 && completedProjects >= 10) {
    tier = "Elite Master";
    tierDescription = "Top-tier completion volume, ratings, and credential coverage.";
  } else if (overallScore >= 68) {
    tier = "Master Pro";
    tierDescription = "Strong verified job track record and dependable client feedback.";
  } else if (overallScore >= 45) {
    tier = "Skilled Specialist";
    tierDescription = "Established local pro with active ratings and completed work.";
  }

  return {
    overallScore,
    tier,
    tierDescription,
    completedProjects,
    reviewCount,
    averageRating,
    verifiedCredentialsCount,
    metrics: [
      {
        id: "experience",
        label: "Project Volume",
        score: experienceScore,
        detail: `${completedProjects} completed job${completedProjects === 1 ? "" : "s"}`,
      },
      {
        id: "quality",
        label: "Review Quality",
        score: qualityScore,
        detail: averageRating !== null ? `${averageRating.toFixed(1)} / 5.0 (${reviewCount})` : "No reviews yet",
      },
      {
        id: "compliance",
        label: "Credentials",
        score: complianceScore,
        detail: `${verifiedCredentialsCount} / 3 verified`,
      },
      {
        id: "versatility",
        label: "Trade & Portfolio",
        score: versatilityScore,
        detail: `${tradesCount} trade${tradesCount === 1 ? "" : "s"} · ${portfolioCount} photo${portfolioCount === 1 ? "" : "s"}`,
      },
    ],
  };
}
