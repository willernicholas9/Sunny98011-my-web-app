import { Project, ContractorUser } from "../types";

export const DEFAULT_BASE_URL = "https://ais-pre-yaiifluez2zxlko2ms2xjf-162874424125.us-west1.run.app";

export interface SitemapUrlEntry {
  loc: string;
  lastmod: string;
  changefreq: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority: string;
  category: "core" | "city_hub" | "project" | "contractor";
  label?: string;
  image?: {
    loc: string;
    title: string;
    caption?: string;
  };
}

export interface SitemapGenerationStats {
  totalUrls: number;
  coreUrls: number;
  cityHubUrls: number;
  projectUrls: number;
  contractorUrls: number;
  imageTagsCount: number;
  xmlBytes: number;
  generatedAt: string;
  baseUrl: string;
}

export interface SitemapGenerationResult {
  xml: string;
  entries: SitemapUrlEntry[];
  stats: SitemapGenerationStats;
}

export function escapeXml(unsafe: string): string {
  return String(unsafe || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function formatDateIso(dateStr?: string): string {
  if (!dateStr) return new Date().toISOString().split("T")[0];
  const parsed = Date.parse(dateStr);
  if (Number.isNaN(parsed)) return new Date().toISOString().split("T")[0];
  return new Date(parsed).toISOString().split("T")[0];
}

export function generateDynamicSitemap(params: {
  projects: Partial<Project>[];
  contractors: Partial<ContractorUser>[];
  baseUrl?: string;
}): SitemapGenerationResult {
  const baseUrl = (params.baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const today = new Date().toISOString().split("T")[0];
  const entries: SitemapUrlEntry[] = [];
  const seenLocs = new Set<string>();

  const addEntry = (entry: SitemapUrlEntry) => {
    if (seenLocs.has(entry.loc)) return;
    seenLocs.add(entry.loc);
    entries.push(entry);
  };

  // 1. Core Marketplace Routes
  const coreRoutes: Array<{
    path: string;
    changefreq: SitemapUrlEntry["changefreq"];
    priority: string;
    label: string;
  }> = [
    { path: "/", changefreq: "daily", priority: "1.0", label: "Home – Hot Spot Workshop Marketplace" },
    { path: "/?tab=projects", changefreq: "hourly", priority: "0.95", label: "Live Home Repair Project Board" },
    { path: "/?tab=contractors", changefreq: "daily", priority: "0.95", label: "Verified Local Contractors Directory" },
    { path: "/?tab=rebates", changefreq: "weekly", priority: "0.85", label: "2026 Home Energy Rebates Calculator" },
    { path: "/?tab=monetize", changefreq: "weekly", priority: "0.85", label: "Contractor Membership Bundles & Lead Passes" },
    { path: "/?tab=stripe_hub", changefreq: "weekly", priority: "0.70", label: "Stripe Escrow & Contractor Banking" },
    { path: "/?tab=spiral_game", changefreq: "monthly", priority: "0.60", label: "3D Contractor Arcade Game" },
  ];

  coreRoutes.forEach((route) => {
    addEntry({
      loc: `${baseUrl}${route.path}`,
      lastmod: today,
      changefreq: route.changefreq,
      priority: route.priority,
      category: "core",
      label: route.label,
    });
  });

  // 2. Priority Metro & Dynamically Discovered Local City Hubs
  const defaultCityHubs = [
    "Quincy, IL",
    "Austin, TX",
    "Dallas, TX",
    "Chicago, IL",
    "Houston, TX",
    "Phoenix, AZ",
    "Round Rock, TX",
    "Los Angeles, CA",
  ];

  const dynamicCitySet = new Set<string>(defaultCityHubs);

  (params.projects || []).forEach((p) => {
    if (p.city && p.state) {
      dynamicCitySet.add(`${p.city.trim()}, ${p.state.trim()}`);
    }
  });

  (params.contractors || []).forEach((c) => {
    if (c.city && c.state) {
      dynamicCitySet.add(`${c.city.trim()}, ${c.state.trim()}`);
    }
  });

  Array.from(dynamicCitySet).forEach((cityState) => {
    const isQuincy = cityState.toLowerCase().includes("quincy, il");
    addEntry({
      loc: `${baseUrl}/?city=${encodeURIComponent(cityState)}`,
      lastmod: today,
      changefreq: "daily",
      priority: isQuincy ? "0.92" : "0.85",
      category: "city_hub",
      label: `Local Hub: ${cityState}`,
    });
  });

  // 3. Individual Active & Completed Project Listings
  const safeProjects = Array.isArray(params.projects) ? params.projects : [];
  safeProjects.forEach((proj) => {
    if (!proj || !proj.id) return;
    const isUrgentOrOpen = proj.status === "open" || proj.status === "bid_placed";
    const isHighPriority = Boolean(proj.isEmergency || proj.isBoosted);

    let priority = "0.75";
    if (isHighPriority && isUrgentOrOpen) priority = "0.95";
    else if (isUrgentOrOpen) priority = "0.88";
    else if (proj.status === "accepted") priority = "0.80";

    const changefreq: SitemapUrlEntry["changefreq"] = isUrgentOrOpen
      ? "hourly"
      : proj.status === "accepted"
      ? "daily"
      : "weekly";

    const firstImage = Array.isArray(proj.images) && proj.images.length > 0 ? proj.images[0] : undefined;
    const locationLabel = proj.city && proj.state ? ` in ${proj.city}, ${proj.state}` : "";

    addEntry({
      loc: `${baseUrl}/?tab=projects&project=${encodeURIComponent(proj.id)}`,
      lastmod: formatDateIso(proj.createdAt),
      changefreq,
      priority,
      category: "project",
      label: proj.title || `Project ${proj.id}`,
      image:
        firstImage && firstImage.startsWith("http")
          ? {
              loc: firstImage,
              title: `${proj.title || "Home Repair Project"}${locationLabel}`,
              caption: proj.description ? proj.description.slice(0, 140) : undefined,
            }
          : undefined,
    });
  });

  // 4. Individual Verified Contractor Profiles
  const safeContractors = Array.isArray(params.contractors) ? params.contractors : [];
  safeContractors.forEach((contractor) => {
    if (!contractor || !contractor.id) return;
    const displayName = contractor.company || contractor.fullName || `Contractor ${contractor.id}`;
    const tradesLabel = Array.isArray(contractor.trades) && contractor.trades.length > 0
      ? contractor.trades.slice(0, 3).join(", ")
      : "Licensed Home Services";
    const locationLabel = contractor.city && contractor.state ? ` (${contractor.city}, ${contractor.state})` : "";

    const priority = contractor.verifiedProBadge || contractor.availableNow ? "0.90" : "0.82";

    addEntry({
      loc: `${baseUrl}/?tab=contractors&contractor=${encodeURIComponent(contractor.id)}`,
      lastmod: formatDateIso(contractor.createdAt),
      changefreq: contractor.availableNow ? "daily" : "weekly",
      priority,
      category: "contractor",
      label: `${displayName}${locationLabel}`,
      image:
        contractor.avatarUrl && contractor.avatarUrl.startsWith("http")
          ? {
              loc: contractor.avatarUrl,
              title: `${displayName}${locationLabel}`,
              caption: `${tradesLabel} contractor on Hot Spot Workshop`,
            }
          : undefined,
    });
  });

  // Build XML string
  const urlBlocks = entries.map((entry) => {
    const lines = [
      `  <url>`,
      `    <loc>${escapeXml(entry.loc)}</loc>`,
      `    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`,
      `    <changefreq>${escapeXml(entry.changefreq)}</changefreq>`,
      `    <priority>${escapeXml(entry.priority)}</priority>`,
    ];

    if (entry.image) {
      lines.push(`    <image:image>`);
      lines.push(`      <image:loc>${escapeXml(entry.image.loc)}</image:loc>`);
      lines.push(`      <image:title>${escapeXml(entry.image.title)}</image:title>`);
      if (entry.image.caption) {
        lines.push(`      <image:caption>${escapeXml(entry.image.caption)}</image:caption>`);
      }
      lines.push(`    </image:image>`);
    }

    lines.push(`  </url>`);
    return lines.join("\n");
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9
        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">
${urlBlocks.join("\n")}
</urlset>
`;

  const stats: SitemapGenerationStats = {
    totalUrls: entries.length,
    coreUrls: entries.filter((e) => e.category === "core").length,
    cityHubUrls: entries.filter((e) => e.category === "city_hub").length,
    projectUrls: entries.filter((e) => e.category === "project").length,
    contractorUrls: entries.filter((e) => e.category === "contractor").length,
    imageTagsCount: entries.filter((e) => Boolean(e.image)).length,
    xmlBytes: typeof Buffer !== "undefined" ? Buffer.byteLength(xml, "utf8") : new TextEncoder().encode(xml).length,
    generatedAt: new Date().toISOString(),
    baseUrl,
  };

  return { xml, entries, stats };
}
