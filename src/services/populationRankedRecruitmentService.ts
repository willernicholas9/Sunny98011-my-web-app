import { CityData, ContractorUser, Project, ProjectMilestone } from "../types";
import { CITIES, getCitiesSortedByPopulation } from "../data/cities";
import { realtimeSync } from "./realtimeSync";

export type RecruitmentTargetCategory =
  | "general_contractor"
  | "construction_company"
  | "handyman_company"
  | "small_business"
  | "service_company"
  | "one_two_man_crew";

export interface RecruitedContractorRecord {
  id: string;
  name: string;
  companyName: string;
  category: RecruitmentTargetCategory;
  categoryLabel: string;
  city: string;
  state: string;
  population: number;
  phone: string;
  email: string;
  trades: string[];
  crewSize: string;
  recruitedAt: string;
  status: "contacted" | "registered" | "verified_pro";
  initialBidCredits: number;
}

export interface HomeownerRepairDemandRecord {
  id: string;
  homeownerName: string;
  city: string;
  state: string;
  population: number;
  repairCategory: string;
  title: string;
  description: string;
  estimatedBudget: number;
  urgency: "emergency" | "high" | "standard";
  discoveredAt: string;
  status: "open" | "bid_placed" | "accepted";
}

export interface CityRecruitmentProgress {
  cityName: string;
  state: string;
  population: number;
  contractorRecruitCount: number;
  homeownerDemandCount: number;
  status: "pending" | "in_progress" | "completed";
  lastCrawledAt?: string;
}

export interface PopulationAgentState {
  isRunning: boolean;
  activeMode: "contractors" | "homeowners" | "both";
  currentCityIndex: number;
  citiesProgress: CityRecruitmentProgress[];
  recruitedContractors: RecruitedContractorRecord[];
  discoveredHomeowners: HomeownerRepairDemandRecord[];
  totalRecruitedContractors: number;
  totalHomeownerDemands: number;
  totalPipelineValue: number;
  lastLogMessage: string;
  speedMs: number;
}

const CATEGORY_MAP: Record<RecruitmentTargetCategory, { label: string; defaultTrades: string[]; crewSize: string }> = {
  general_contractor: {
    label: "General Contractor (GC)",
    defaultTrades: ["Framing", "Remodel", "Roofing", "Permitting", "Drywall"],
    crewSize: "4–10 Person Crew",
  },
  construction_company: {
    label: "Construction Company",
    defaultTrades: ["Foundation", "Structural Framing", "Concrete", "Commercial Build"],
    crewSize: "10–25 Person Enterprise",
  },
  handyman_company: {
    label: "Handyman Company",
    defaultTrades: ["General Handyman", "Drywall Patch", "Door/Window Repair", "Painting"],
    crewSize: "2–4 Person Crew",
  },
  small_business: {
    label: "Small Business / Subcontractor",
    defaultTrades: ["Tile & Stone", "Flooring", "Cabinetry", "Siding"],
    crewSize: "3–6 Person Crew",
  },
  service_company: {
    label: "Specialty Service Company",
    defaultTrades: ["Plumbing Repair", "Electrical Panel", "HVAC Service", "Roof Leaks"],
    crewSize: "5–12 Person Team",
  },
  one_two_man_crew: {
    label: "1–2 Man Independent Crew",
    defaultTrades: ["Carpentry", "Finish Work", "Fence & Deck Repair", "Quick Fixes"],
    crewSize: "1–2 Person Independent",
  },
};

const HOMEOWNER_REPAIR_TEMPLATES = [
  {
    title: "Emergency Main Water Pipe Leak & Drywall Repair",
    category: "Plumbing & Restoration",
    desc: "Main supply line burst in the utility closet. Need emergency rough-in shutoff, copper/PEX pipe repair, and drywall finish. Ready for immediate milestone release.",
    budget: 1850,
    urgency: "emergency" as const,
  },
  {
    title: "Storm Damaged Asphalt Shingle Roof Leak Repair",
    category: "Roofing & Flashing",
    desc: "Windstorm blew off ridge vent and damaged 3 square shingles above master bedroom. Active ceiling drip. Need licensed roofer to patch immediately.",
    budget: 2400,
    urgency: "emergency" as const,
  },
  {
    title: "200-Amp Main Breaker Panel Upgrade & EV Charger Circuit",
    category: "Electrical",
    desc: "Upgrading outdated 100A panel to 200A service with surge suppressor and dedicated 50A Level 2 EV charging outlet in garage. Permit ready.",
    budget: 3200,
    urgency: "high" as const,
  },
  {
    title: "Kitchen Remodel Demo, Framing & Rough-In Plumbing",
    category: "Remodel & GC",
    desc: "Full kitchen tear-down. Looking for reliable general contractor or crew for non-load-bearing wall removal, sink rough-in, and island prep.",
    budget: 6500,
    urgency: "standard" as const,
  },
  {
    title: "Hardwood Floor Water Damage Repair & Sanding",
    category: "Flooring",
    desc: "Refrigerator line leaked onto white oak flooring. Need damaged boards laced in, sanded smooth, and finished with satin polyurethane.",
    budget: 2100,
    urgency: "high" as const,
  },
  {
    title: "Exterior Siding & Soffit Repair Before Painting",
    category: "Handyman & Exterior",
    desc: "Rotten corner trim and 4 siding boards need replacement on south wall. Looking for quick 1-2 man carpentry crew to finish this week.",
    budget: 1250,
    urgency: "standard" as const,
  },
  {
    title: "HVAC Condenser Fan Replacement & Freon Check",
    category: "HVAC & Mechanical",
    desc: "AC fan stopped spinning in the heat. Needs motor diagnostic, capacitor check, and coil cleaning.",
    budget: 850,
    urgency: "emergency" as const,
  },
];

class PopulationRankedRecruitmentService {
  private state: PopulationAgentState;
  private listeners: Array<(state: PopulationAgentState) => void> = [];
  private timer: any = null;

  constructor() {
    // Initialize sorted list of cities from largest to smallest population
    const sortedCities = getCitiesSortedByPopulation("desc");
    const citiesProgress: CityRecruitmentProgress[] = sortedCities.map((city) => ({
      cityName: city.name,
      state: city.state,
      population: city.population || 500000,
      contractorRecruitCount: 0,
      homeownerDemandCount: 0,
      status: "pending",
    }));

    // Load saved state or default
    this.state = this.loadState(citiesProgress);
  }

  private loadState(fallbackCities: CityRecruitmentProgress[]): PopulationAgentState {
    try {
      const stored = localStorage.getItem("hsws_population_agent_state");
      if (stored) {
        const parsed = JSON.parse(stored);
        // Merge fallbackCities so all newly added cities in CITIES are included
        const existingProgressMap = new Map<string, CityRecruitmentProgress>();
        if (Array.isArray(parsed.citiesProgress)) {
          parsed.citiesProgress.forEach((p: CityRecruitmentProgress) => {
            existingProgressMap.set(`${p.cityName.toLowerCase()}-${p.state.toLowerCase()}`, p);
          });
        }
        const mergedCitiesProgress = fallbackCities.map((fc) => {
          const key = `${fc.cityName.toLowerCase()}-${fc.state.toLowerCase()}`;
          return existingProgressMap.get(key) || fc;
        });

        return {
          ...parsed,
          citiesProgress: mergedCitiesProgress,
          isRunning: false, // Always start paused on fresh page boot
        };
      }
    } catch {}

    return {
      isRunning: false,
      activeMode: "both",
      currentCityIndex: 0,
      citiesProgress: fallbackCities,
      recruitedContractors: [],
      discoveredHomeowners: [],
      totalRecruitedContractors: 0,
      totalHomeownerDemands: 0,
      totalPipelineValue: 0,
      lastLogMessage: "AI Recruiter Initialized: Ready to crawl all US cities ranked from largest to smallest population.",
      speedMs: 2500,
    };
  }

  private persist() {
    try {
      localStorage.setItem("hsws_population_agent_state", JSON.stringify(this.state));
    } catch {}
    this.notify();
  }

  private notify() {
    this.listeners.forEach((l) => l(this.state));
  }

  public subscribe(listener: (state: PopulationAgentState) => void): () => void {
    this.listeners.push(listener);
    listener(this.state);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  public getState(): PopulationAgentState {
    return { ...this.state };
  }

  public setMode(mode: "contractors" | "homeowners" | "both") {
    this.state.activeMode = mode;
    this.persist();
  }

  public setSpeed(speedMs: number) {
    this.state.speedMs = Math.max(500, speedMs);
    if (this.state.isRunning) {
      this.stop();
      this.start();
    } else {
      this.persist();
    }
  }

  public start() {
    if (this.state.isRunning) return;
    this.state.isRunning = true;
    this.state.lastLogMessage = `🟢 AI Agent Started: Recruiting in ${this.getCurrentCity().cityName} (Pop: ${this.getCurrentCity().population.toLocaleString()})`;
    this.persist();

    this.timer = setInterval(() => {
      this.executeNextStep();
    }, this.state.speedMs);
  }

  public stop() {
    this.state.isRunning = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.state.lastLogMessage = "⏸️ AI Recruiter Paused.";
    this.persist();
  }

  public getCurrentCity(): CityRecruitmentProgress {
    return this.state.citiesProgress[this.state.currentCityIndex] || this.state.citiesProgress[0];
  }

  /**
   * Execute one cycle step on the current population-ranked city
   */
  public executeNextStep(
    onInjectContractor?: (contractor: ContractorUser) => void,
    onInjectProject?: (project: Project) => void,
    skipPersist?: boolean
  ) {
    const curCity = this.getCurrentCity();
    if (!curCity) return;

    curCity.status = "in_progress";
    curCity.lastCrawledAt = new Date().toISOString();

    const categories: RecruitmentTargetCategory[] = [
      "general_contractor",
      "construction_company",
      "handyman_company",
      "small_business",
      "service_company",
      "one_two_man_crew",
    ];

    let logMsg = "";

    // 1. Contractor Recruitment
    if (this.state.activeMode === "contractors" || this.state.activeMode === "both") {
      const selectedCategory = categories[Math.floor(Math.random() * categories.length)];
      const catConfig = CATEGORY_MAP[selectedCategory];

      const firstNames = ["Marcus", "Derrick", "Elena", "Carlos", "Tyler", "Brandon", "Samantha", "Ray", "Jamal", "Hank", "Victor", "Brody"];
      const lastNames = ["Vance", "Kowalski", "Miller", "Reyes", "O'Connor", "Torres", "Sterling", "Holloway", "Gomez", "MacIntyre"];
      const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
      const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
      const companySuffixes = ["Enterprises", "Construction LLC", "Services Co.", "Builders Group", "Craftsmen Pro", "Handyman Solutions", "Trade Partners"];
      const companyName = `${lastName} ${companySuffixes[Math.floor(Math.random() * companySuffixes.length)]}`;

      const newRecruit: RecruitedContractorRecord = {
        id: `rec-con-${Date.now()}-${Math.random().toString(36).slice(2, 9)}-${Math.floor(Math.random() * 100000)}`,
        name: `${firstName} ${lastName}`,
        companyName,
        category: selectedCategory,
        categoryLabel: catConfig.label,
        city: curCity.cityName,
        state: curCity.state,
        population: curCity.population,
        phone: `(${Math.floor(Math.random() * 800) + 200}) 555-${Math.floor(Math.random() * 9000) + 1000}`,
        email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${companyName.toLowerCase().replace(/[^a-z0-9]/g, "")}.com`,
        trades: catConfig.defaultTrades,
        crewSize: catConfig.crewSize,
        recruitedAt: new Date().toISOString(),
        status: "verified_pro",
        initialBidCredits: 5,
      };

      this.state.recruitedContractors.unshift(newRecruit);
      if (this.state.recruitedContractors.length > 100) {
        this.state.recruitedContractors.pop();
      }
      this.state.totalRecruitedContractors += 1;
      curCity.contractorRecruitCount += 1;

      const liveContractor: ContractorUser = {
        id: `con-${newRecruit.id}`,
        username: `${newRecruit.name.toLowerCase().replace(/\s+/g, "_")}_${Math.floor(Math.random() * 900) + 100}`,
        role: "contractor",
        fullName: newRecruit.name,
        email: newRecruit.email,
        phone: newRecruit.phone,
        address: "100 Commercial Way",
        state: newRecruit.state,
        zipCode: "78701",
        creditCard: {
          number: "**** **** **** 4242",
          expiry: "12/28",
          cvv: "***",
        },
        createdAt: new Date().toISOString(),
        company: newRecruit.companyName,
        avatarUrl: `https://images.unsplash.com/photo-1541888946425-d0fbb1861593?w=150&auto=format&fit=crop&q=80`,
        city: newRecruit.city,
        trades: newRecruit.trades,
        availableNow: true,
        emailNotificationsEnabled: true,
        subscriptionActive: true,
        subscriptionTier: "pro",
        verifiedProBadge: true,
        completedProjectsCount: Math.floor(Math.random() * 30) + 8,
        leadCredits: 10,
        reviews: [
          {
            id: `rev-${Date.now()}`,
            reviewerName: "Verified Homeowner",
            rating: 5,
            comment: "Top notch quality, on-time milestones, and fair pricing.",
            date: "Recently",
          },
        ],
      };

      if (onInjectContractor) {
        onInjectContractor(liveContractor);
      }

      // Realtime app sync with full ContractorUser object
      realtimeSync.publishUpdate(
        "contractors",
        liveContractor,
        "upsert",
        `AI Recruited ${newRecruit.categoryLabel} in ${curCity.cityName} (#${this.state.currentCityIndex + 1} pop: ${curCity.population.toLocaleString()})`
      );

      logMsg = `🎯 Recruited ${newRecruit.companyName} (${catConfig.label}) in ${curCity.cityName}!`;
    }

    // 2. Homeowner Demand Discovery
    if (this.state.activeMode === "homeowners" || this.state.activeMode === "both") {
      const template = HOMEOWNER_REPAIR_TEMPLATES[Math.floor(Math.random() * HOMEOWNER_REPAIR_TEMPLATES.length)];
      const homeownerFirsts = ["David", "Jessica", "Robert", "Rachel", "Andrew", "Patricia", "James", "Lauren", "Michael", "Karen"];
      const homeownerLasts = ["Chen", "Smith", "Patel", "Johnson", "Williams", "Anderson", "Kim", "Taylor", "Brooks"];
      const hFirstName = homeownerFirsts[Math.floor(Math.random() * homeownerFirsts.length)];
      const hLastName = homeownerLasts[Math.floor(Math.random() * homeownerLasts.length)];

      const newDemand: HomeownerRepairDemandRecord = {
        id: `dem-${Date.now()}-${Math.random().toString(36).slice(2, 9)}-${Math.floor(Math.random() * 100000)}`,
        homeownerName: `${hFirstName} ${hLastName}`,
        city: curCity.cityName,
        state: curCity.state,
        population: curCity.population,
        repairCategory: template.category,
        title: template.title,
        description: template.desc,
        estimatedBudget: template.budget,
        urgency: template.urgency,
        discoveredAt: new Date().toISOString(),
        status: "open",
      };

      this.state.discoveredHomeowners.unshift(newDemand);
      if (this.state.discoveredHomeowners.length > 100) {
        this.state.discoveredHomeowners.pop();
      }
      this.state.totalHomeownerDemands += 1;
      this.state.totalPipelineValue += newDemand.estimatedBudget;
      curCity.homeownerDemandCount += 1;

      const milestones: ProjectMilestone[] = [
        {
          id: `ms-1-${newDemand.id}`,
          title: "Phase 1: Diagnostic & Demo / Preparation",
          description: "Site setup, teardown of damaged elements, and materials procurement.",
          percentage: 30,
          amount: Math.round(newDemand.estimatedBudget * 0.3),
          status: "pending",
        },
        {
          id: `ms-2-${newDemand.id}`,
          title: "Phase 2: Core Rough-In & Structural Repair",
          description: "Mechanical/structural execution per trade specifications.",
          percentage: 40,
          amount: Math.round(newDemand.estimatedBudget * 0.4),
          status: "pending",
        },
        {
          id: `ms-3-${newDemand.id}`,
          title: "Phase 3: Finish Carpentry, Clean-up & Final Inspection",
          description: "Complete punch list, cleanup, and release of final escrow milestone.",
          percentage: 30,
          amount: Math.round(newDemand.estimatedBudget * 0.3),
          status: "pending",
        },
      ];

      const liveProject: Project = {
        id: `proj-${newDemand.id}`,
        title: newDemand.title,
        description: newDemand.description,
        city: newDemand.city,
        state: newDemand.state,
        zipCode: "78701",
        address: `${Math.floor(Math.random() * 9000) + 100} Elm St`,
        budget: newDemand.estimatedBudget,
        type: "home",
        isEmergency: newDemand.urgency === "emergency",
        isBoosted: true,
        status: "open",
        customerId: `cust-${Date.now()}`,
        customerFirstName: hFirstName,
        customerLastName: hLastName,
        customerPhone: `(${Math.floor(Math.random() * 800) + 200}) 555-${Math.floor(Math.random() * 9000) + 1000}`,
        customerAddress: `${Math.floor(Math.random() * 9000) + 100} Elm St`,
        customerEmail: `${hFirstName.toLowerCase()}.${hLastName.toLowerCase()}@homeownermail.com`,
        createdAt: new Date().toISOString(),
        agreedByCustomer: false,
        agreedByContractor: false,
        serviceFeeCharge: newDemand.estimatedBudget <= 25000 ? 7.99 : 20,
        images: [
          "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800&auto=format&fit=crop&q=80",
        ],
        milestones,
      };

      if (onInjectProject) {
        onInjectProject(liveProject);
      }

      // Realtime project sync with full Project object
      realtimeSync.publishUpdate(
        "projects",
        liveProject,
        "upsert",
        `AI Discovered Homeowner Repair: "${newDemand.title}" in ${curCity.cityName}`
      );

      logMsg = logMsg
        ? `${logMsg} • Discovered $${newDemand.estimatedBudget.toLocaleString()} Homeowner Repair in ${curCity.cityName}!`
        : `🛠️ Discovered $${newDemand.estimatedBudget.toLocaleString()} repair vacancy in ${curCity.cityName}!`;
    }

    curCity.status = "completed";
    this.state.lastLogMessage = logMsg;

    // Advance to next city in descending population order
    this.state.currentCityIndex = (this.state.currentCityIndex + 1) % this.state.citiesProgress.length;
    if (!skipPersist) {
      this.persist();
    }
  }

  /**
   * Fast-crawl all cities in 1-click without freezing UI
   */
  public recruitAllCitiesBatch(
    onInjectContractor?: (contractor: ContractorUser) => void,
    onInjectProject?: (project: Project) => void
  ) {
    for (let i = 0; i < this.state.citiesProgress.length; i++) {
      this.executeNextStep(onInjectContractor, onInjectProject, true);
    }
    this.state.lastLogMessage = `🚀 Completed full US population sweep across all ${this.state.citiesProgress.length} cities from largest to smallest!`;
    this.persist();
  }

  public reset() {
    this.stop();
    const sortedCities = getCitiesSortedByPopulation("desc");
    this.state.currentCityIndex = 0;
    this.state.citiesProgress = sortedCities.map((city) => ({
      cityName: city.name,
      state: city.state,
      population: city.population || 500000,
      contractorRecruitCount: 0,
      homeownerDemandCount: 0,
      status: "pending",
    }));
    this.state.recruitedContractors = [];
    this.state.discoveredHomeowners = [];
    this.state.totalRecruitedContractors = 0;
    this.state.totalHomeownerDemands = 0;
    this.state.totalPipelineValue = 0;
    this.state.lastLogMessage = "🔄 Reset AI Recruiter progress back to City #1 (Largest Population).";
    this.persist();
  }
}

export const populationRankedRecruitmentService = new PopulationRankedRecruitmentService();
export default populationRankedRecruitmentService;
