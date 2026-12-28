import React, { useEffect } from "react";
import { TabType } from "./Navbar";
import { Project, ContractorUser } from "../types";

interface DynamicPageSeoProps {
  activeTab: TabType;
  cityName: string;
  cityState: string;
  selectedTradeFilter?: string;
  activeProject?: Project | null;
  activeContractor?: ContractorUser | null;
}

const BASE_URL = "https://ais-pre-yaiifluez2zxlko2ms2xjf-162874424125.us-west1.run.app";

export default function DynamicPageSeo({
  activeTab,
  cityName,
  cityState,
  selectedTradeFilter = "",
  activeProject = null,
  activeContractor = null,
}: DynamicPageSeoProps) {
  useEffect(() => {
    const isQuincy = cityName.toLowerCase() === "quincy" && cityState.toUpperCase() === "IL";
    const locationSuffix = `${cityName}, ${cityState}${isQuincy ? " (ZIP 62301 & 62305)" : ""}`;

    let pageTitle = "Hot Spot Workshop – Local Contractor Bidding & Home Repair Marketplace";
    let metaDescription = "Hot Spot Workshop connects homeowners directly with verified local contractors, plumbers, electricians, roofers, and handymen. Compare real-time bids with 100% escrow milestone protection.";
    let ogTitle = pageTitle;
    let ogDescription = metaDescription;
    let ogImage = "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1200&h=630&q=85";
    let canonicalUrl = `${BASE_URL}/`;
    let ogType = "website";
    let specificSchema: any = null;

    // 1. Single Project View (Deep link / focused project)
    if (activeProject) {
      const projectTrade = activeProject.damageScanAnalysis?.recommendedTrade || "Home Repair";
      pageTitle = `${activeProject.title} – Contractor Bids in ${locationSuffix} | Hot Spot Workshop`;
      metaDescription = `Home repair project: "${activeProject.title}" in ${cityName}, ${cityState}. Budget: $${activeProject.budget.toLocaleString()} (${projectTrade}). Submit your bid with 100% escrow milestone protection on Hot Spot Workshop.`;
      ogTitle = `${activeProject.title} ($${activeProject.budget.toLocaleString()}) – Open for Bids`;
      ogDescription = metaDescription;
      ogImage = (activeProject.images && activeProject.images.length > 0) ? activeProject.images[0] : "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1200&h=630&q=85";
      canonicalUrl = `${BASE_URL}/?tab=projects&project=${encodeURIComponent(activeProject.id)}`;
      
      specificSchema = {
        "@context": "https://schema.org",
        "@type": "JobPosting",
        "title": activeProject.title,
        "description": activeProject.description || `Home repair project in ${cityName}, ${cityState} for ${projectTrade}.`,
        "datePosted": activeProject.createdAt || new Date().toISOString(),
        "validThrough": new Date(Date.now() + 30 * 86400000).toISOString(),
        "employmentType": "CONTRACTOR",
        "hiringOrganization": {
          "@type": "Organization",
          "name": "Hot Spot Workshop Marketplace",
          "sameAs": BASE_URL
        },
        "jobLocation": {
          "@type": "Place",
          "address": {
            "@type": "PostalAddress",
            "addressLocality": cityName,
            "addressRegion": cityState,
            "addressCountry": "US",
            ...(isQuincy ? { "postalCode": "62301" } : {})
          }
        },
        "baseSalary": {
          "@type": "MonetaryAmount",
          "currency": "USD",
          "value": {
            "@type": "QuantitativeValue",
            "value": activeProject.budget,
            "unitText": "PROJECT"
          }
        }
      };
    }
    // 2. Single Contractor Profile View
    else if (activeContractor) {
      const contractorDisplayName = activeContractor.company || activeContractor.fullName;
      const reviewAverage = (activeContractor.reviews && activeContractor.reviews.length > 0)
        ? (activeContractor.reviews.reduce((acc, r) => acc + r.rating, 0) / activeContractor.reviews.length).toFixed(1)
        : "4.9";
      const reviewCount = activeContractor.reviews?.length || 12;

      pageTitle = `${contractorDisplayName} – Verified Contractor in ${locationSuffix} | Hot Spot Workshop`;
      metaDescription = `Hire ${contractorDisplayName} in ${cityName}, ${cityState}. Verified local contractor with ${reviewAverage}★ rating, license verification, and 100% escrow protected bids.`;
      ogTitle = `${contractorDisplayName} – Licensed Contractor (${cityName}, ${cityState})`;
      ogDescription = metaDescription;
      ogImage = activeContractor.avatarUrl || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=1200&h=630&q=85";
      canonicalUrl = `${BASE_URL}/?tab=contractors&contractor=${encodeURIComponent(activeContractor.id)}`;
      ogType = "profile";

      specificSchema = {
        "@context": "https://schema.org",
        "@type": "ProfessionalService",
        "name": contractorDisplayName,
        "description": `Licensed home improvement contractor serving ${cityName}, ${cityState} and surrounding areas.`,
        "image": ogImage,
        "telephone": activeContractor.phone || "+1-800-555-4687",
        "priceRange": "$$",
        "address": {
          "@type": "PostalAddress",
          "addressLocality": cityName,
          "addressRegion": cityState,
          "addressCountry": "US"
        },
        "aggregateRating": {
          "@type": "AggregateRating",
          "ratingValue": reviewAverage,
          "reviewCount": reviewCount,
          "bestRating": "5"
        }
      };
    }
    // 3. Contractors Directory Tab
    else if (activeTab === "contractors") {
      const tradePrefix = selectedTradeFilter ? `${selectedTradeFilter.toUpperCase()} ` : "";
      pageTitle = `Verified Local ${tradePrefix}Contractors in ${locationSuffix} | Hot Spot Workshop`;
      metaDescription = `Find top-rated local ${selectedTradeFilter || "home improvement"} contractors, plumbers, electricians, roofers, and handymen in ${cityName}, ${cityState}. Compare ratings, licenses, and reviews with zero lead fee markups.`;
      ogTitle = `Top-Rated Local Contractors in ${locationSuffix} – Hot Spot Workshop`;
      ogDescription = metaDescription;
      ogImage = "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1200&h=630&q=85";
      canonicalUrl = `${BASE_URL}/?tab=contractors${selectedTradeFilter ? `&trade=${encodeURIComponent(selectedTradeFilter)}` : ""}&city=${encodeURIComponent(cityName)},%20${encodeURIComponent(cityState)}`;

      specificSchema = {
        "@context": "https://schema.org",
        "@type": "LocalBusiness",
        "name": `Hot Spot Workshop Contractor Network - ${cityName}, ${cityState}`,
        "description": `Directory of verified, licensed and insured contractors in ${cityName}, ${cityState}.`,
        "url": canonicalUrl,
        "address": {
          "@type": "PostalAddress",
          "addressLocality": cityName,
          "addressRegion": cityState,
          "addressCountry": "US"
        },
        "priceRange": "$$"
      };
    }
    // 4. Energy Rebates Hub Tab
    else if (activeTab === "rebates") {
      pageTitle = `Inflation Reduction Act & Home Energy Rebates (Up to $8,000) | Hot Spot Workshop`;
      metaDescription = `Calculate 2026 federal HOMES and HEEHRA energy rebates, heat pump tax credits, and utility incentives for your home improvement in ${cityName}, ${cityState}.`;
      ogTitle = `2026 Home Energy Rebates & Heat Pump Tax Credit Estimator – Hot Spot Workshop`;
      ogDescription = metaDescription;
      ogImage = "https://images.unsplash.com/photo-1508873696983-2df5293cb32f?auto=format&fit=crop&w=1200&h=630&q=85";
      canonicalUrl = `${BASE_URL}/?tab=rebates`;

      specificSchema = {
        "@context": "https://schema.org",
        "@type": "Service",
        "name": "Inflation Reduction Act Home Energy Rebate Audit",
        "provider": {
          "@type": "Organization",
          "name": "Hot Spot Workshop"
        },
        "areaServed": cityName,
        "description": "Calculate instant eligibility for heat pump, insulation, electrical panel, and solar energy rebates."
      };
    }
    // 5. Contractor Membership Bundles & Monetization Hub Tab
    else if (activeTab === "monetize") {
      pageTitle = `Contractor Membership Bundles & Pro Lead Passes | Hot Spot Workshop`;
      metaDescription = `Unlock multi-category lead packages with contractor membership bundles. Save up to 45% on exclusive residential remodel, plumbing, roofing, and HVAC leads.`;
      ogTitle = `Contractor Lead Bundles & Pro Passes – Hot Spot Workshop`;
      ogDescription = metaDescription;
      ogImage = "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1200&h=630&q=85";
      canonicalUrl = `${BASE_URL}/?tab=monetize`;

      specificSchema = {
        "@context": "https://schema.org",
        "@type": "OfferCatalog",
        "name": "Contractor Membership Bundles & Pro Lead Passes",
        "description": "Discounted multi-trade contractor bundle plans for real-time homeowner leads."
      };
    }
    // 6. Arcade Tower Climber Game Tab
    else if (activeTab === "spiral_game") {
      pageTitle = `3D Spiral Tower Climber Game | Hot Spot Workshop Arcade`;
      metaDescription = `Play the 3D contractor trade tower climber arcade game. Jump hazards, climb stories, and compete on the contractor high-score leaderboard!`;
      ogTitle = `3D Contractor Tower Climber – Hot Spot Workshop Arcade`;
      ogDescription = metaDescription;
      ogImage = "https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1200&h=630&q=85";
      canonicalUrl = `${BASE_URL}/?tab=spiral_game`;
      ogType = "game";

      specificSchema = {
        "@context": "https://schema.org",
        "@type": "VideoGame",
        "name": "Hot Spot Workshop Spiral Tower Climber",
        "gamePlatform": ["Web Browser", "WebGL"],
        "applicationCategory": "Game"
      };
    }
    // 7. Projects Tab (Default & City Hub View)
    else {
      const tradeWord = selectedTradeFilter ? `${selectedTradeFilter} ` : "";
      pageTitle = `${isQuincy ? "Quincy, IL (62301 & 62305) Home Repair & Contractor Bids" : `Local ${tradeWord}Home Repair & Contractor Bids in ${locationSuffix}`} | Hot Spot Workshop`;
      metaDescription = `Post home improvement projects and receive competitive contractor bids in ${cityName}, ${cityState}${isQuincy ? " (Adams County 62301 & 62305)" : ""}. 100% free homeowner posting with milestone escrow security.`;
      ogTitle = `${isQuincy ? "Quincy, IL Home Repair & Verified Contractor Network" : `Contractor Bidding & Home Repair in ${locationSuffix}`} – Hot Spot Workshop`;
      ogDescription = metaDescription;
      ogImage = isQuincy
        ? "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&h=630&q=85"
        : "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1200&h=630&q=85";
      canonicalUrl = `${BASE_URL}/?city=${encodeURIComponent(cityName)},%20${encodeURIComponent(cityState)}`;

      specificSchema = {
        "@context": "https://schema.org",
        "@type": "LocalBusiness",
        "name": `Hot Spot Workshop - ${cityName}, ${cityState}`,
        "alternateName": [
          `Hot Spot Work Shop ${cityName}`,
          `HotSpot Workshop ${cityName} ${cityState}`
        ],
        "image": ogImage,
        "url": canonicalUrl,
        "priceRange": "$$",
        "address": {
          "@type": "PostalAddress",
          "addressLocality": cityName,
          "addressRegion": cityState,
          "addressCountry": "US",
          ...(isQuincy ? { "postalCode": "62301" } : {})
        },
        ...(isQuincy ? {
          "geo": {
            "@type": "GeoCoordinates",
            "latitude": 39.9356,
            "longitude": -91.4099
          }
        } : {})
      };
    }

    // Apply document title
    document.title = pageTitle;

    // Helper to safely set or create meta tags
    const setMetaTag = (selector: string, attrName: string, attrVal: string, contentVal: string) => {
      let el = document.querySelector(selector) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attrName, attrVal);
        document.head.appendChild(el);
      }
      el.setAttribute("content", contentVal);
    };

    // Update standard meta description
    setMetaTag('meta[name="description"]', "name", "description", metaDescription);

    // Update OpenGraph tags
    setMetaTag('meta[property="og:title"]', "property", "og:title", ogTitle);
    setMetaTag('meta[property="og:description"]', "property", "og:description", ogDescription);
    setMetaTag('meta[property="og:url"]', "property", "og:url", canonicalUrl);
    setMetaTag('meta[property="og:image"]', "property", "og:image", ogImage);
    setMetaTag('meta[property="og:type"]', "property", "og:type", ogType);
    setMetaTag('meta[property="og:site_name"]', "property", "og:site_name", "Hot Spot Workshop");

    // Update Twitter card tags
    setMetaTag('meta[name="twitter:title"]', "name", "twitter:title", ogTitle);
    setMetaTag('meta[name="twitter:description"]', "name", "twitter:description", ogDescription);
    setMetaTag('meta[name="twitter:image"]', "name", "twitter:image", ogImage);

    // Update canonical link
    let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalLink) {
      canonicalLink = document.createElement("link");
      canonicalLink.setAttribute("rel", "canonical");
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute("href", canonicalUrl);

    // Inject or update dynamic page-specific JSON-LD
    let scriptTag = document.getElementById("hsws-dynamic-jsonld") as HTMLScriptElement | null;
    if (specificSchema) {
      if (!scriptTag) {
        scriptTag = document.createElement("script");
        scriptTag.id = "hsws-dynamic-jsonld";
        scriptTag.type = "application/ld+json";
        document.head.appendChild(scriptTag);
      }
      scriptTag.textContent = JSON.stringify(specificSchema, null, 2);
    } else if (scriptTag) {
      scriptTag.remove();
    }
  }, [activeTab, cityName, cityState, selectedTradeFilter, activeProject, activeContractor]);

  return null;
}
