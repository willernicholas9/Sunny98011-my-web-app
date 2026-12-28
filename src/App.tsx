import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import SafeStorage from "./utils/browserCompat";
import { UserRole, Project, Bid, ContractorUser, CustomerUser, EmailLog, CityData, TRADE_OPTIONS, PrivateChatMessage, BeforeAfterPair, HomepageAd, ProjectMilestone } from "./types";
import { CITIES, getDistance } from "./data/cities";
import { INITIAL_PROJECTS, INITIAL_CONTRACTORS, INITIAL_CUSTOMERS, INITIAL_BIDS, OWNER_USER } from "./data/mockData";
import Navbar, { TabType } from "./components/Navbar";
import ProjectCard from "./components/ProjectCard";
import ContractorProfileCard from "./components/ContractorProfileCard";
import ContractorCompareModal from "./components/ContractorCompareModal";
import { computeContractorTradeSkills } from "./utils/tradeSkillMetrics";
import ProjectForm from "./components/ProjectForm";
import MaterialPartnerRebateHub from "./components/MaterialPartnerRebateHub";
import AuthModal from "./components/AuthModal";
import EmailSimulator from "./components/EmailSimulator";
import DashboardStats from "./components/DashboardStats";
import PrivateChat from "./components/PrivateChat";
import StripeHub from "./components/StripeHub";
import GoogleMapsDirectory from "./components/GoogleMapsDirectory";
import OutreachCampaignsHub from "./components/OutreachCampaignsHub";
import AutonomousAdInstallerAgent from "./components/AutonomousAdInstallerAgent";
import UserAcquisitionSprintHub from "./components/outreach/UserAcquisitionSprintHub";
import OwnerSuite from "./components/OwnerSuite";
import InstantQuoteCalculator from "./components/InstantQuoteCalculator";
import ProjectCalendarView from "./components/ProjectCalendarView";
import MonetizationHub from "./components/MonetizationHub";
import { monetizationService } from "./services/monetizationService";
import AppStoreDownloadModal from "./components/AppStoreDownloadModal";
import { SpiralFrenzyGame } from "./components/game/SpiralFrenzyGame";
import PersistenceCheckToast from "./components/PersistenceCheckToast";
import SyncStatusModal from "./components/SyncStatusModal";
import HomepageAdvertisementBanner from "./components/HomepageAdvertisementBanner";
import AdvertiseWithUsModal from "./components/AdvertiseWithUsModal";
import { persistenceCheck } from "./services/persistenceCheck";
import { acquisitionSprintService } from "./services/acquisitionSprintService";
import RealtimeSyncBar from "./components/RealtimeSyncBar";
import DynamicPageSeo from "./components/DynamicPageSeo";
import { realtimeSync } from "./services/realtimeSync";
import LiveMarketplaceTicker from "./components/LiveMarketplaceTicker";
import InstantRepairPricingWidget from "./components/InstantRepairPricingWidget";
import ContractorProModal from "./components/ContractorProModal";
import BidOpportunityRadar from "./components/project-board/BidOpportunityRadar";
import ProjectOpportunityTable from "./components/project-board/ProjectOpportunityTable";
import EmergencyDispatchModal from "./components/EmergencyDispatchModal";
import BeforeAfterShowcaseModal from "./components/BeforeAfterShowcaseModal";
import InvoiceEstimateGeneratorModal from "./components/InvoiceEstimateGeneratorModal";
import MaterialAndPermitEstimatorModal from "./components/MaterialAndPermitEstimatorModal";
import SubcontractorCrewBoardModal from "./components/SubcontractorCrewBoardModal";
import ActiveTradesInsights from "./components/ActiveTradesInsights";
import MobileBottomNav from "./components/MobileBottomNav";
import HomeFocusSectionSelector, { HomeFocusMode } from "./components/HomeFocusSectionSelector";
import QuickJobPostTemplateBar from "./components/QuickJobPostTemplateBar";
import MonetizationQuickCheckoutModal, { MonetizationProductKind } from "./components/MonetizationQuickCheckoutModal";
import AreaJobsBoardModal from "./components/AreaJobsBoardModal";
import FloatingScrollTopButton from "./components/FloatingScrollTopButton";
import DailyPerformanceModal from "./components/DailyPerformanceModal";
import ReferralCreditModal from "./components/ReferralCreditModal";
import { getFavoriteProjectIds, toggleFavoriteProject, FAVORITES_EVENT } from "./utils/favoritesStorage";
import CityHubSearchBox from "./components/CityHubSearchBox";
import KeywordSearchInput from "./components/KeywordSearchInput";
import PopulationRankedAiRecruiterModal from "./components/outreach/PopulationRankedAiRecruiterModal";
import {
  getMemoizedCitySpatialProjects,
  getMemoizedCityDistance,
  areProjectListsIdentical,
  clearCityFilterMemoizationCache,
} from "./utils/cityFilterMemoization";
import { MapPin, Search, Mail, HelpCircle, HardHat, Hammer, Sparkles, Plus, AlertCircle, RefreshCw, CheckCircle2, DollarSign, ArrowRight, ArrowUp, ShieldCheck, Star, MessageSquare, Compass, Crown, LayoutGrid, List, Calculator, Calendar as CalendarIcon, Apple, Smartphone, Download, Zap, Flame, Shield, TrendingUp, Clock, Phone, Heart, Scale } from "lucide-react";
import { onAuthStateChanged, signOut, type User as FirebaseUser } from "firebase/auth";
import { auth } from "./firebase";
import {
  deleteProjectMilestoneFromFirestore,
  fetchProjectPrivateContactFromFirestore,
  fetchUserProfileFromFirestore,
  isPlatformAdminUser,
  isVerifiedFirebaseUser,
  OWNER_ADMIN_EMAIL,
  saveBidToFirestore,
  saveContractorToFirestore,
  saveProjectMilestoneToFirestore,
  saveProjectToFirestore,
  subscribeAuthorizedProjectBidsFirestore,
  subscribeContractorsFirestore,
  subscribeProjectMilestonesFirestore,
  subscribeProjectsFirestore,
  syncUserProfileToFirestore,
  updateBidInFirestore,
  updateContractorInFirestore,
  updateProjectInFirestore,
} from "./services/firestoreSync";

const EMPTY_BIDS: Bid[] = [];

export default function App() {
  // --- Persistent State Initialization ---
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isFirebaseAuthReady, setIsFirebaseAuthReady] = useState(false);
  const firestoreProjectIdsRef = useRef<Set<string>>(new Set());
  const firestoreContractorIdsRef = useRef<Set<string>>(new Set());
  const firestoreBidIdsRef = useRef<Set<string>>(new Set());
  const fetchedPrivateContactIdsRef = useRef<Set<string>>(new Set());

  const [currentUser, setCurrentUser] = useState<any | null>(() => {
    try {
      const saved = localStorage.getItem("hsws_currentUser");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [activePushNotification, setActivePushNotification] = useState<{
    id: string;
    title: string;
    body: string;
  } | null>(null);

  const [projects, setProjects] = useState<Project[]>(() => {
    try {
      const saved = localStorage.getItem("hsws_projects");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const hydrated = parsed.map((p: any) => ({
            ...p,
            id: p.id || `proj-${Math.random().toString(36).slice(2, 8)}`,
            title: typeof p.title === "string" ? p.title : "Home Repair Project",
            description: typeof p.description === "string" ? p.description : "",
            city: p.city || "Austin",
            state: p.state || "TX",
            budget: typeof p.budget === "number" && !isNaN(p.budget) ? p.budget : (typeof p.estimatedBudget === "number" ? p.estimatedBudget : 1500),
            images: Array.isArray(p.images) ? p.images : [],
            status: p.status || "open",
            type: p.type || "home",
            agreedByCustomer: Boolean(p.agreedByCustomer),
            agreedByContractor: Boolean(p.agreedByContractor),
            serviceFeeCharge: typeof p.serviceFeeCharge === "number" ? p.serviceFeeCharge : 7.99,
          }));
          const projMap = new Map();
          INITIAL_PROJECTS.forEach((p) => projMap.set(p.id, p));
          hydrated.forEach((p: any) => projMap.set(p.id, p));
          return Array.from(projMap.values());
        }
      }
      return INITIAL_PROJECTS;
    } catch {
      return INITIAL_PROJECTS;
    }
  });

  const [bids, setBids] = useState<Bid[]>(() => {
    try {
      const saved = localStorage.getItem("hsws_bids");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return Array.from(new Map(parsed.map((b: any) => [b.id, b])).values());
        }
      }
      return INITIAL_BIDS;
    } catch {
      return INITIAL_BIDS;
    }
  });

  const [contractors, setContractors] = useState<ContractorUser[]>(() => {
    try {
      const saved = localStorage.getItem("hsws_contractors");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return Array.from(new Map(parsed.map((c: any) => [c.id, c])).values());
        }
      }
      return INITIAL_CONTRACTORS;
    } catch {
      return INITIAL_CONTRACTORS;
    }
  });

  const [emailLogs, setEmailLogs] = useState<EmailLog[]>(() => {
    try {
      const saved = localStorage.getItem("hsws_emailLogs");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // --- Filtering & Visual Controls ---
  const [activeTab, setActiveTab] = useState<TabType>("projects");
  const [deepLinkedProjectId, setDeepLinkedProjectId] = useState<string | null>(null);
  const [deepLinkedContractorId, setDeepLinkedContractorId] = useState<string | null>(null);
  const [seniorMode, setSeniorMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("hsws_seniorMode");
      return saved ? JSON.parse(saved) : false;
    } catch {
      return false;
    }
  });
  const [allCities, setAllCities] = useState<CityData[]>(() => {
    try {
      const saved = localStorage.getItem("hsws_allCities");
      if (saved) {
        const parsed = JSON.parse(saved);
        // Ensure all master cities from CITIES are included alongside any custom cities
        const cityMap = new Map<string, CityData>();
        CITIES.forEach((c) => cityMap.set(`${c.name.toLowerCase()}-${c.state.toLowerCase()}`, c));
        if (Array.isArray(parsed)) {
          parsed.forEach((c: CityData) => {
            if (c && c.name && c.state) {
              const key = `${c.name.toLowerCase()}-${c.state.toLowerCase()}`;
              if (!cityMap.has(key)) {
                cityMap.set(key, c);
              }
            }
          });
        }
        return Array.from(cityMap.values());
      }
      return CITIES;
    } catch {
      return CITIES;
    }
  });
  const [currentCityName, setCurrentCityName] = useState("Austin");
  const [currentCityState, setCurrentCityState] = useState("TX");
  const [radiusLimit, setRadiusLimit] = useState(70); // Miles slider
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 120);
    return () => clearTimeout(timer);
  }, [searchTerm]);
  const [selectedTradeFilter, setSelectedTradeFilter] = useState("");
  const [availableOnlyFilter, setAvailableOnlyFilter] = useState(false);
  const [contractorSortBy, setContractorSortBy] = useState<"availability" | "skill_score" | "completed_jobs" | "highest_rated">("skill_score");
  const [compareContractorIds, setCompareContractorIds] = useState<string[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [jobsLayoutMode, setJobsLayoutMode] = useState<"grid" | "list" | "table" | "calendar">("grid");
  const [quickFilterMode, setQuickFilterMode] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("least_bids");
  const [showEstimatorWidget, setShowEstimatorWidget] = useState(false);
  const [favoriteProjectIds, setFavoriteProjectIds] = useState<string[]>(() => getFavoriteProjectIds());

  useEffect(() => {
    const handleFavoritesChange = (e: any) => {
      if (e?.detail?.allFavorites) {
        setFavoriteProjectIds(e.detail.allFavorites);
      } else {
        setFavoriteProjectIds(getFavoriteProjectIds());
      }
    };
    window.addEventListener(FAVORITES_EVENT, handleFavoritesChange);
    return () => {
      window.removeEventListener(FAVORITES_EVENT, handleFavoritesChange);
    };
  }, []);

  const handleToggleFavoriteProject = (projectId: string) => {
    const isNowFav = toggleFavoriteProject(projectId);
    setFavoriteProjectIds(getFavoriteProjectIds());
    setQuickToastMessage(isNowFav ? "Project saved to your Favorites! ❤️" : "Project removed from Favorites");
    setTimeout(() => {
      setQuickToastMessage(null);
    }, 2000);
  };

  const [homeFocusMode, setHomeFocusMode] = useState<HomeFocusMode>("feed");
  const [monetizationModalState, setMonetizationModalState] = useState<{
    isOpen: boolean;
    kind: MonetizationProductKind;
    targetProject?: Project | null;
  }>({
    isOpen: false,
    kind: "contractor_pro",
    targetProject: null,
  });
  const [quickToastMessage, setQuickToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string, durationMs: number = 3500) => {
    setQuickToastMessage(msg);
    setTimeout(() => {
      setQuickToastMessage((prev) => (prev === msg ? null : prev));
    }, durationMs);
  }, []);

  useEffect(() => {
    const handleGlobalToast = (e: any) => {
      if (e?.detail?.message) {
        showToast(e.detail.message, e.detail.duration || 4000);
      }
    };
    window.addEventListener("hsws_toast", handleGlobalToast);
    return () => window.removeEventListener("hsws_toast", handleGlobalToast);
  }, [showToast]);

  // Modals Controller
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [initialProjectFormData, setInitialProjectFormData] = useState<any>(null);
  const [showContractorProModal, setShowContractorProModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showEmailTracker, setShowEmailTracker] = useState(false);
  const [showMapsDirectory, setShowMapsDirectory] = useState(false);
  const [selectedMapProjectId, setSelectedMapProjectId] = useState<string | null>(null);
  const [mapFilterProjectIds, setMapFilterProjectIds] = useState<string[] | null>(null);
  const [mapFilterProjectLabel, setMapFilterProjectLabel] = useState<string | null>(null);
  const [mapFilterContractorIds, setMapFilterContractorIds] = useState<string[] | null>(null);
  const [mapFilterContractorLabel, setMapFilterContractorLabel] = useState<string | null>(null);
  const [showQuoteCalculatorModal, setShowQuoteCalculatorModal] = useState(false);
  const [showAppStoreModal, setShowAppStoreModal] = useState(false);
  const [showEmergencyDispatchModal, setShowEmergencyDispatchModal] = useState(false);
  const [showGlobalBeforeAfterModal, setShowGlobalBeforeAfterModal] = useState(false);
  const [showGlobalInvoiceModal, setShowGlobalInvoiceModal] = useState(false);
  const [showGlobalPermitModal, setShowGlobalPermitModal] = useState(false);
  const [showGlobalCrewBoardModal, setShowGlobalCrewBoardModal] = useState(false);
  const [showSprintModal, setShowSprintModal] = useState(false);
  const [showAreaJobsBoardModal, setShowAreaJobsBoardModal] = useState(true);
  const [showDailyPerformanceModal, setShowDailyPerformanceModal] = useState(false);
  const [showReferralModal, setShowReferralModal] = useState(false);
  const [showSyncStatusModal, setShowSyncStatusModal] = useState(false);
  const [showAdvertiseModal, setShowAdvertiseModal] = useState(false);
  const [showPopulationRecruiterModal, setShowPopulationRecruiterModal] = useState(false);
  const [customAds, setCustomAds] = useState<HomepageAd[]>(() => {
    try {
      const saved = SafeStorage.getItem("hsws_homepage_ads");
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn("Failed to parse custom ads", e);
    }
    return [];
  });

  const handleAdPurchased = (newAd: HomepageAd) => {
    const updated = [newAd, ...customAds];
    setCustomAds(updated);
    try {
      SafeStorage.setItem("hsws_homepage_ads", JSON.stringify(updated));
    } catch {}

    // Record ad revenue on platform monetization ledger
    try {
      monetizationService.recordTransaction({
        userId: currentUser?.id || "advertiser",
        userRole: "contractor",
        userName: newAd.companyName,
        productType: "sponsored_category_banner",
        title: `Homepage Ad: ${newAd.companyName} (${newAd.durationDays}d)`,
        amount: newAd.pricePaid,
        currency: "USD",
        status: "succeeded",
        paymentMethod: "stripe_card",
        referenceId: newAd.id,
      });
    } catch {}

    setQuickToastMessage(`🎉 Ad for "${newAd.companyName}" is now active on the homepage!`);
    setTimeout(() => setQuickToastMessage(null), 4000);
  };
  const [dismissedAppStoreBanner, setDismissedAppStoreBanner] = useState(() => {
    try {
      return SafeStorage.getItem("hsws_dismiss_universal_banner") === "true";
    } catch {
      return false;
    }
  });

  // Private Chat States
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [activeChatRecipientId, setActiveChatRecipientId] = useState<string | null>(null);
  const [privateMessages, setPrivateMessages] = useState<PrivateChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem("hsws_private_messages");
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn("Failed to parse private messages", e);
    }

    // Seed beautiful initial mock messages to make the UI immediately high-fidelity!
    const now = new Date();
    const seed1Time = new Date(now.getTime() - 3600000 * 3).toISOString(); // 3 hours ago
    const seed2Time = new Date(now.getTime() - 3600000 * 2.8).toISOString(); // 2 hours 48 mins ago

    return [
      {
        id: "msg-seed-1",
        senderId: "cust-1",
        senderName: "John Doe",
        senderRole: "customer",
        recipientId: "contractor-1",
        recipientName: "Michael Smith",
        recipientRole: "contractor",
        text: "Hi Michael, I saw your landscaping bid for our Round Rock project. Are you available to start this coming weekend?",
        createdAt: seed1Time
      },
      {
        id: "msg-seed-2",
        senderId: "contractor-1",
        senderName: "Michael Smith",
        senderRole: "contractor",
        recipientId: "cust-1",
        recipientName: "John Doe",
        recipientRole: "customer",
        text: "Hi John! Yes, absolutely. We can haul the black mulch and install the gutter guards this Saturday morning.",
        createdAt: seed2Time
      }
    ];
  });

  // Sync to LocalStorage
  // Debounced & Idle-scheduled LocalStorage Sync to eliminate main-thread blocking and mouse freezing
  useEffect(() => {
    let idleHandle: number | null = null;
    const timer = setTimeout(() => {
      const commitSync = () => {
        try {
          localStorage.setItem("hsws_currentUser", JSON.stringify(currentUser));
          localStorage.setItem("hsws_projects", JSON.stringify(projects));
          localStorage.setItem("hsws_bids", JSON.stringify(bids));
          localStorage.setItem("hsws_contractors", JSON.stringify(contractors));
          localStorage.setItem("hsws_emailLogs", JSON.stringify(emailLogs));
          localStorage.setItem("hsws_private_messages", JSON.stringify(privateMessages));
          localStorage.setItem("hsws_allCities", JSON.stringify(allCities));
          localStorage.setItem("hsws_seniorMode", JSON.stringify(seniorMode));
        } catch {}
      };

      if (typeof window !== "undefined" && "requestIdleCallback" in window) {
        idleHandle = (window as any).requestIdleCallback(commitSync, { timeout: 1000 });
      } else {
        commitSync();
      }
    }, 600);

    return () => {
      clearTimeout(timer);
      if (idleHandle !== null && typeof window !== "undefined" && "cancelIdleCallback" in window) {
        (window as any).cancelIdleCallback(idleHandle);
      }
    };
  }, [currentUser, projects, bids, contractors, emailLogs, privateMessages, allCities, seniorMode]);

  // Push notifications automatic dismissal timer
  useEffect(() => {
    if (activePushNotification) {
      const timer = setTimeout(() => {
        setActivePushNotification(null);
      }, 6500);
      return () => clearTimeout(timer);
    }
  }, [activePushNotification]);

  // Register Persistence-Check automated background sync handler
  useEffect(() => {
    persistenceCheck.registerSyncHandler(async (update) => {
      // Reconcile and commit update locally & to mock backend
      console.log(`[Persistence-Check] Reconciling queued update "${update.title}" (${update.type})`);
      // Simulate network round-trip validation
      await new Promise((resolve) => setTimeout(resolve, 350));
      return true;
    });
  }, []);

  // Universal Real-Time Synchronizer connecting Website & Mobile App
  useEffect(() => {
    realtimeSync.connect();

    const unsubscribe = realtimeSync.subscribe((syncEvent) => {
      if (syncEvent.type === "INIT" && (syncEvent as any).data) {
        const serverData = (syncEvent as any).data;
        if (serverData.projects && serverData.projects.length > 0) {
          setProjects(serverData.projects);
        }
        if (serverData.bids && serverData.bids.length > 0) {
          setBids(serverData.bids);
        }
        if (serverData.contractors && serverData.contractors.length > 0) {
          setContractors(serverData.contractors);
        }
        if (serverData.chatMessages && serverData.chatMessages.length > 0) {
          setPrivateMessages(serverData.chatMessages);
        }
        if (serverData.emailLogs && serverData.emailLogs.length > 0) {
          setEmailLogs(serverData.emailLogs);
        }
      } else if (syncEvent.type === "UPDATE") {
        if (syncEvent.entity === "projects") {
          if (Array.isArray(syncEvent.payload)) {
            setProjects(syncEvent.payload);
          } else if (syncEvent.action === "upsert") {
            setProjects((prev) => {
              const idx = prev.findIndex((p) => p.id === syncEvent.payload.id);
              if (idx >= 0) {
                const next = [...prev];
                next[idx] = { ...next[idx], ...syncEvent.payload };
                return next;
              }
              return [syncEvent.payload, ...prev];
            });
          } else if (syncEvent.action === "delete") {
            setProjects((prev) => prev.filter((p) => p.id !== syncEvent.payload.id));
          }
        } else if (syncEvent.entity === "bids") {
          if (Array.isArray(syncEvent.payload)) {
            setBids(syncEvent.payload);
          } else if (syncEvent.action === "upsert") {
            setBids((prev) => {
              const idx = prev.findIndex((b) => b.id === syncEvent.payload.id);
              if (idx >= 0) {
                const next = [...prev];
                next[idx] = { ...next[idx], ...syncEvent.payload };
                return next;
              }
              return [...prev, syncEvent.payload];
            });
          } else if (syncEvent.action === "delete") {
            setBids((prev) => prev.filter((b) => b.id !== syncEvent.payload.id));
          }
        } else if (syncEvent.entity === "chatMessages") {
          if (Array.isArray(syncEvent.payload)) {
            setPrivateMessages(syncEvent.payload);
          } else if (syncEvent.action === "upsert") {
            setPrivateMessages((prev) => [...prev, syncEvent.payload]);
          }
        } else if (syncEvent.entity === "contractors") {
          if (Array.isArray(syncEvent.payload)) {
            setContractors(syncEvent.payload);
          } else if (syncEvent.action === "upsert") {
            setContractors((prev) => {
              const idx = prev.findIndex((c) => c.id === syncEvent.payload.id);
              if (idx >= 0) {
                const next = [...prev];
                next[idx] = { ...next[idx], ...syncEvent.payload };
                return next;
              }
              return [...prev, syncEvent.payload];
            });
          }
        } else if (syncEvent.entity === "emailLogs") {
          if (Array.isArray(syncEvent.payload)) {
            setEmailLogs(syncEvent.payload);
          } else if (syncEvent.action === "upsert") {
            setEmailLogs((prev) => [syncEvent.payload, ...prev]);
          }
        }
      } else if (syncEvent.type === "PING_TEST" || syncEvent.type === "BROADCAST") {
        playNotificationSound();
        setActivePushNotification({
          id: `broadcast-${Date.now()}`,
          title: (syncEvent.payload as any)?.title || "⚡ Real-Time Live Sync Alert",
          body: (syncEvent.payload as any)?.message || (syncEvent.payload as any)?.description || "Website and Mobile App synced successfully in real time!",
        });
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // --- Firebase Authentication State Listener ---
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      setIsFirebaseAuthReady(true);

      if (fbUser) {
        try {
          let hydrated = await fetchUserProfileFromFirestore(fbUser.uid);
          if (!hydrated) {
            const email = fbUser.email || `${fbUser.uid}@hotspotworkshop.com`;
            const isOwnerEmail = email.toLowerCase() === OWNER_ADMIN_EMAIL;
            await syncUserProfileToFirestore(fbUser.uid, {
              fullName: fbUser.displayName || email.split("@")[0] || "Hot Spot Member",
              email,
              role: isOwnerEmail ? "owner" : "customer",
              city: "Austin",
              state: "TX",
              zipCode: "78701",
            });
            hydrated = await fetchUserProfileFromFirestore(fbUser.uid);
          }

          if (hydrated) {
            setCurrentUser((prev: any) => {
              const merged = {
                ...(prev && prev.id === hydrated.id ? prev : {}),
                ...hydrated,
                avatarUrl: fbUser.photoURL || prev?.avatarUrl,
              };
              return merged;
            });
          }
        } catch (err) {
          console.error("[Firebase Auth] Profile sync notice:", err);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  // --- Authenticated-Only Firestore Real-Time Subscriptions ---
  useEffect(() => {
    if (!isFirebaseAuthReady || !firebaseUser) {
      firestoreProjectIdsRef.current.clear();
      firestoreContractorIdsRef.current.clear();
      firestoreBidIdsRef.current.clear();
      fetchedPrivateContactIdsRef.current.clear();
      return;
    }

    const bidUnsubs = new Map<string, () => void>();
    const milestoneUnsubs = new Map<string, () => void>();

    const unsubProjects = subscribeProjectsFirestore((fsProjects) => {
      const nextFsIds = new Set<string>(fsProjects.map((p) => p.id));
      firestoreProjectIdsRef.current = nextFsIds;

      setProjects((prev) => {
        const mergedMap = new Map<string, Project>();
        INITIAL_PROJECTS.forEach((p) => mergedMap.set(p.id, p));
        prev.forEach((p) => mergedMap.set(p.id, p));
        fsProjects.forEach((fp) => {
          const existing = mergedMap.get(fp.id);
          mergedMap.set(fp.id, {
            ...(existing || {}),
            ...fp,
            milestones: existing?.milestones || fp.milestones,
            customerLastName: existing?.customerLastName || fp.customerLastName,
            customerPhone: existing?.customerPhone || fp.customerPhone,
            customerAddress: existing?.customerAddress || fp.customerAddress,
            customerEmail: existing?.customerEmail || fp.customerEmail,
          });
        });
        return Array.from(mergedMap.values());
      });

      // Hydrate authorized private contact PII for owner, accepted contractor, or admin
      fsProjects.forEach((fp) => {
        const isAuthorizedForContact =
          isPlatformAdminUser() ||
          fp.customerId === firebaseUser.uid ||
          fp.acceptedContractorId === firebaseUser.uid;

        if (isAuthorizedForContact && !fetchedPrivateContactIdsRef.current.has(fp.id)) {
          fetchedPrivateContactIdsRef.current.add(fp.id);
          fetchProjectPrivateContactFromFirestore(fp.id)
            .then((contact) => {
              if (!contact) return;
              setProjects((prev) =>
                prev.map((p) =>
                  p.id === fp.id
                    ? {
                        ...p,
                        customerLastName: contact.customerLastName || p.customerLastName,
                        customerPhone: contact.customerPhone || p.customerPhone,
                        customerAddress: contact.customerAddress || p.customerAddress,
                        address: contact.customerAddress || p.address,
                        customerEmail: contact.customerEmail || p.customerEmail,
                      }
                    : p
                )
              );
            })
            .catch(() => {});
        }

        // Attach filtered per-project bid listener (authorized for owner or bidding contractor)
        if (!bidUnsubs.has(fp.id) && firebaseUser.emailVerified) {
          const isOwner = fp.customerId === firebaseUser.uid;
          const unsubBids = subscribeAuthorizedProjectBidsFirestore(
            fp.id,
            firebaseUser.uid,
            isOwner,
            (projId, fsBids) => {
              fsBids.forEach((b) => firestoreBidIdsRef.current.add(b.id));
              setBids((prev) => {
                const map = new Map<string, Bid>();
                prev.forEach((b) => map.set(b.id, b));
                fsBids.forEach((fb) => {
                  const existing = map.get(fb.id);
                  map.set(fb.id, { ...(existing || {}), ...fb });
                });
                return Array.from(map.values());
              });
            }
          );
          bidUnsubs.set(fp.id, unsubBids);
        }

        // Attach milestone subcollection listener for project owner or accepted contractor
        const isAuthorizedForMilestones =
          firebaseUser.emailVerified &&
          (fp.customerId === firebaseUser.uid || fp.acceptedContractorId === firebaseUser.uid);
        if (isAuthorizedForMilestones && !milestoneUnsubs.has(fp.id)) {
          const isOwner = fp.customerId === firebaseUser.uid;
          const unsubMs = subscribeProjectMilestonesFirestore(
            fp.id,
            firebaseUser.uid,
            isOwner,
            (projId, fsMilestones) => {
              if (fsMilestones.length === 0) return;
              setProjects((prev) =>
                prev.map((p) =>
                  p.id === projId ? { ...p, milestones: fsMilestones } : p
                )
              );
            }
          );
          milestoneUnsubs.set(fp.id, unsubMs);
        }
      });
    });

    const unsubContractors = subscribeContractorsFirestore((fsContractors) => {
      firestoreContractorIdsRef.current = new Set(fsContractors.map((c) => c.id));
      setContractors((prev) => {
        const mergedMap = new Map<string, ContractorUser>();
        INITIAL_CONTRACTORS.forEach((c) => mergedMap.set(c.id, c));
        prev.forEach((c) => mergedMap.set(c.id, c));
        fsContractors.forEach((fc) => {
          const existing = mergedMap.get(fc.id);
          mergedMap.set(fc.id, {
            ...(existing || {}),
            ...fc,
            reviews: existing?.reviews || fc.reviews || [],
          });
        });
        return Array.from(mergedMap.values());
      });
    });

    return () => {
      unsubProjects();
      unsubContractors();
      bidUnsubs.forEach((fn) => fn());
      milestoneUnsubs.forEach((fn) => fn());
      milestoneUnsubs.clear();
      bidUnsubs.clear();
    };
  }, [isFirebaseAuthReady, firebaseUser]);

  // Deep-Link & QR Code scan auto-focus handler & Universal URL parameter routing
  const hasHandledDeepLinkRef = useRef(false);
  useEffect(() => {
    if (hasHandledDeepLinkRef.current) return;
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const tabParam = urlParams.get("tab") as TabType | null;
      const actionParam = urlParams.get("action");
      const projectIdFromUrl = urlParams.get("project");
      const contractorIdFromUrl = urlParams.get("contractor");
      const installParam = urlParams.get("install");
      const hash = window.location.hash;
      const targetId = projectIdFromUrl || (hash && hash.startsWith("#project-card-") ? hash.replace("#project-card-", "") : null);
      const targetContractorId = contractorIdFromUrl || (hash && hash.startsWith("#contractor-card-") ? hash.replace("#contractor-card-", "") : null);

      if (tabParam && ["projects", "contractors", "rebates", "my_dashboard", "stripe_hub", "outreach", "ai_agent", "owner_suite", "monetize", "spiral_game"].includes(tabParam)) {
        setActiveTab(tabParam);
      }

      if (actionParam === "new_project" || actionParam === "post_job") {
        setShowProjectModal(true);
      }

      if (installParam === "true" || installParam === "app") {
        setShowAppStoreModal(true);
      }

      if (targetId) {
        hasHandledDeepLinkRef.current = true;
        setDeepLinkedProjectId(targetId);
        // Ensure projects tab and feed focus are selected
        setActiveTab("projects");
        setHomeFocusMode("feed");
        // Expand radius if needed so the item isn't hidden
        setRadiusLimit(120);
        setQuickFilterMode("all");
        setSelectedTradeFilter("");
        setSearchTerm("");

        // Scroll to card after render
        setTimeout(() => {
          const el = document.getElementById(`project-card-${targetId}`);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
            el.classList.add("ring-4", "ring-amber-500", "ring-offset-2");
            setTimeout(() => {
              el.classList.remove("ring-4", "ring-amber-500", "ring-offset-2");
            }, 3000);
          }

          if (actionParam === "bid" || actionParam === "quick_bid" || urlParams.get("bid") === "true") {
            setTimeout(() => {
              const bidBtn = document.getElementById(`quick-bid-btn-${targetId}`);
              if (bidBtn) {
                (bidBtn as HTMLButtonElement).click();
              }
            }, 300);
          }
        }, 600);
      } else if (targetContractorId) {
        hasHandledDeepLinkRef.current = true;
        setDeepLinkedContractorId(targetContractorId);
        setActiveTab("contractors");
        setSelectedTradeFilter("");
        setSearchTerm("");
        setAvailableOnlyFilter(false);

        setTimeout(() => {
          const el = document.getElementById(`contractor-card-${targetContractorId}`);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
            el.classList.add("ring-4", "ring-amber-500", "ring-offset-2");
            setTimeout(() => {
              el.classList.remove("ring-4", "ring-amber-500", "ring-offset-2");
            }, 3000);
          }
        }, 600);
      }
    } catch (e) {
      console.warn("Universal URL parameter auto-routing error", e);
    }
  }, []);

  // Automatically keep server sitemap.xml synced with all live project listings & contractor profiles
  const isInitialSitemapSyncRef = useRef(true);
  useEffect(() => {
    const delayMs = isInitialSitemapSyncRef.current ? 400 : 1200;
    const timer = setTimeout(() => {
      const reason = isInitialSitemapSyncRef.current
        ? "Client Boot Marketplace Sync"
        : "Auto-Sync on Project/Contractor Update";
      isInitialSitemapSyncRef.current = false;

      // Compact SEO-only payload (strips large base64 data URIs & heavy nested fields)
      const compactProjects = projects.map((p) => ({
        id: p.id,
        title: p.title,
        description: p.description ? p.description.slice(0, 180) : "",
        city: p.city,
        state: p.state,
        budget: p.budget,
        status: p.status,
        isEmergency: Boolean(p.isEmergency),
        isBoosted: Boolean(p.isBoosted),
        createdAt: p.createdAt,
        images: Array.isArray(p.images)
          ? p.images.filter((img) => typeof img === "string" && img.startsWith("http")).slice(0, 1)
          : [],
      }));

      const compactContractors = contractors.map((c) => ({
        id: c.id,
        fullName: c.fullName,
        company: c.company,
        city: c.city,
        state: c.state,
        trades: Array.isArray(c.trades) ? c.trades.slice(0, 5) : [],
        availableNow: Boolean(c.availableNow),
        verifiedProBadge: Boolean(c.verifiedProBadge),
        createdAt: c.createdAt,
        avatarUrl: typeof c.avatarUrl === "string" && c.avatarUrl.startsWith("http") ? c.avatarUrl : "",
      }));

      fetch("/api/seo/sitemap/regenerate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projects: compactProjects,
          contractors: compactContractors,
          reason,
        }),
      }).catch(() => {});
    }, delayMs);

    return () => clearTimeout(timer);
  }, [projects, contractors]);


  // Web Audio chime generator (runs completely local & offline with shared context)
  const sharedAudioCtxRef = useRef<AudioContext | null>(null);

  const playNotificationSound = () => {
    try {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtxClass) return;

      if (!sharedAudioCtxRef.current || sharedAudioCtxRef.current.state === "closed") {
        sharedAudioCtxRef.current = new AudioCtxClass();
      }

      const audioCtx = sharedAudioCtxRef.current;
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }

      const now = audioCtx.currentTime;
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      oscillator.type = "sine";
      // E6 to G6 high chime sound
      oscillator.frequency.setValueAtTime(1318.51, now); // E6
      oscillator.frequency.setValueAtTime(1567.98, now + 0.1); // G6
      
      gainNode.gain.setValueAtTime(0.08, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      
      oscillator.start(now);
      oscillator.stop(now + 0.35);
    } catch (e) {
      console.warn("Web Audio API notification was blocked or unsupported.", e);
    }
  };

  const triggerNotificationForProject = (proj: Project, bidAmount: number, contractorName: string, bypassUserCheck: boolean = false) => {
    const isOwnerLogged = currentUser && currentUser.role === "customer" && currentUser.id === proj.customerId;
    const notificationEnabled = currentUser?.pushNotificationsEnabled !== false;
    
    if (bypassUserCheck || (isOwnerLogged && notificationEnabled)) {
      const title = "🔔 Hot Spot Workspace Alert";
      const body = `New bid of $${bidAmount.toLocaleString()} submitted by ${contractorName} on your listing: "${proj.title}"`;
      
      if ("Notification" in window && Notification.permission === "granted") {
        try {
          new Notification(title, { body });
        } catch (err) {
          console.error("HTML5 Notification API failed:", err);
        }
      }
      
      setActivePushNotification({
        id: `push-${Date.now()}`,
        title,
        body,
      });
      
      playNotificationSound();
    }
  };

  // Find coordinate points for selected city filter with state and ZIP support
  const activeCityData = useMemo(() => {
    // 1. Direct match with state (disambiguates cities with same name e.g. Quincy IL vs Quincy MA)
    if (currentCityState) {
      const matchWithState = allCities.find(
        (c) =>
          c.name.toLowerCase() === currentCityName.toLowerCase() &&
          c.state.toLowerCase() === currentCityState.toLowerCase()
      );
      if (matchWithState) return matchWithState;
    }

    // 2. Direct ZIP code match (e.g. 62301, 62305, 78701)
    const zipMatch = allCities.find(
      (c) => c.zipCode === currentCityName || c.additionalZips?.includes(currentCityName)
    );
    if (zipMatch) return zipMatch;

    // 3. Name match with Central Time / Illinois preference
    const matches = allCities.filter((c) => c.name.toLowerCase() === currentCityName.toLowerCase());
    if (matches.length > 0) {
      const ctMatch = matches.find((c) => ["IL", "TX", "MO", "TN", "OK", "WI", "KS"].includes(c.state));
      return ctMatch || matches[0];
    }

    return allCities[0];
  }, [allCities, currentCityName, currentCityState]);


  // Helper: Reset application back to initial state
  const handleResetData = () => {
    if (confirm("Are you sure you want to reset all forum listings and users back to seed defaults?")) {
      localStorage.clear();
      clearCityFilterMemoizationCache();
      setProjects(INITIAL_PROJECTS);
      setContractors(INITIAL_CONTRACTORS);
      setBids(INITIAL_BIDS);
      setAllCities(CITIES);
      setEmailLogs([]);
      setCurrentUser(null);
      setPrivateMessages([]);
      showToast("Platform databases flushed back to defaults!");
    }
  };

  // --- Add New Project & Dynamic SMTP Email Alert Relay ---
  const handleAddProject = (projectData: Omit<Project, "id" | "customerId" | "customerFirstName" | "customerLastName" | "customerPhone" | "customerAddress" | "customerEmail" | "createdAt" | "status" | "agreedByCustomer" | "agreedByContractor" | "serviceFeeCharge">) => {
    if (!currentUser || currentUser.role !== "customer") {
      showToast("⚠️ Only registered home or business owners can post project vacancies.");
      return;
    }

    const serviceFeeCharge = projectData.budget <= 25000 ? 7.99 : 20;

    const newProject: Project = {
      ...projectData,
      id: `proj-${Date.now()}`,
      customerId: currentUser.id,
      customerFirstName: currentUser.fullName.split(" ")[0],
      customerLastName: currentUser.fullName.split(" ").slice(1).join(" "),
      customerPhone: currentUser.phone,
      customerAddress: currentUser.address,
      customerEmail: currentUser.email,
      createdAt: new Date().toISOString(),
      status: "open",
      agreedByCustomer: false,
      agreedByContractor: false,
      serviceFeeCharge,
    };

    setProjects((prev) => [newProject, ...prev.filter((p) => p.id !== newProject.id)]);
    realtimeSync.publishUpdate("projects", newProject, "upsert", `New Project: "${newProject.title}" in ${newProject.city}`);

    if (auth.currentUser && isVerifiedFirebaseUser()) {
      firestoreProjectIdsRef.current.add(newProject.id);
      saveProjectToFirestore(auth.currentUser.uid, {
        ...newProject,
        customerId: auth.currentUser.uid,
      }).catch((err) => console.error("[Firestore] saveProject failed:", err));
    }

    // Queue update if offline
    if (!persistenceCheck.isOnline()) {
      persistenceCheck.queueUpdate(
        "create_project",
        `New Project Post: ${newProject.title}`,
        newProject,
        `Budget: $${newProject.budget.toLocaleString()} • ${newProject.city}, ${newProject.state}`
      );
    }

    // TRIGGER EMAIL NOTIFICATION LAUNCH FOR RADIUS
    // "(new job post: send email to contractors who signup for this option)"
    const newProjectCity = CITIES.find((c) => c.name === newProject.city) || CITIES[0];
    const generatedLogs: EmailLog[] = [];

    contractors.forEach((contractor) => {
      // Rule 1: Must be signed up for email notification alerts
      if (contractor.emailNotificationsEnabled) {
        const contractorCity = CITIES.find((c) => c.name === contractor.city) || CITIES[0];
        
        // Calculate dynamic miles distance
        const miles = getDistance(
          newProjectCity.lat,
          newProjectCity.lng,
          contractorCity.lat,
          contractorCity.lng
        );

        // Rule 2: Must reside within the 70-mile radius boundaries
        if (miles <= 70) {
          const matchedTrades = contractor.trades.filter(t => 
            newProject.title.toLowerCase().includes(t.toLowerCase()) || 
            newProject.description.toLowerCase().includes(t.toLowerCase())
          );

          generatedLogs.push({
            id: `email-${Math.random().toString(36).substr(2, 9)}`,
            recipientEmail: contractor.email,
            recipientName: contractor.fullName,
            subject: `[RADIUS ALERT] New ${newProject.type === "business" ? "Business" : "Home"} job near ${newProject.city} (${miles} mi away!)`,
            body: `Hi ${contractor.fullName},\n\nWe picked up a new job post posted by ${newProject.customerFirstName} in your active matching radius (${miles} miles away from ${contractor.city}).\n\n🎯 JOB DETAILS:\nTitle: ${newProject.title}\nOffered Budget: $${newProject.budget.toLocaleString()}\nLocation: ${newProject.city}, ${newProject.state} (${newProject.zipCode})\n\nDescription: "${newProject.description}"\n\nTrades matching: ${matchedTrades.length > 0 ? matchedTrades.join(", ") : "General Maintenance"}\n\nThis customer is ready to hire. Log in to your Hot Spot Work Shop console now to place your bid of help!\n\nBest regards,\nHot Spot Workspace SMTP Relays`,
            timestamp: new Date().toISOString(),
          });
        }
      }
    });

    if (generatedLogs.length > 0) {
      setEmailLogs((prev) => [...generatedLogs, ...prev]);
      // Show toaster alert notification
      alert(`Project successfully posted! Coordinates triggered SMTP email logs to ${generatedLogs.length} matching contractors within a 70-mile radius.`);
    } else {
      alert("Project successfully posted! No contractors met the 70-mile radius trigger credentials for email bulletins.");
    }
  };

  // --- Place Bid on Projects (With 3-Bid Freemium Paywall) ---
  const handlePlaceBid = (projectId: string, amount: number, message: string) => {
    if (!currentUser || currentUser.role !== "contractor") {
      alert("Logging in as professional active contractor required to enter bids.");
      return;
    }

    const isPro = monetizationService.isContractorPro(currentUser.id) || currentUser.isPlatformOwner || currentUser.isPro;
    const existingBidsCount = bids.filter((b) => b.contractorId === currentUser.id).length;
    const targetProject = projects.find((p) => p.id === projectId);

    // Hard Freemium Paywall: Free contractors receive 3 trial bids. 4th bid onwards requires Pro ($29.99/mo) or Lead Unlock ($15)
    if (!isPro && existingBidsCount >= 3) {
      setMonetizationModalState({
        isOpen: true,
        kind: "contractor_pro",
        targetProject: targetProject || null,
      });
      setQuickToastMessage("🎯 3 Free Introductory Bids Used! Upgrade to Contractor Pro ($29.99/mo) to unlock unlimited bids.");
      setTimeout(() => setQuickToastMessage(null), 5000);
      return;
    }

    const newBid: Bid = {
      id: `bid-${Date.now()}`,
      projectId,
      contractorId: currentUser.id,
      contractorName: currentUser.fullName,
      contractorCompany: currentUser.company,
      amount,
      message,
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    setBids((prev) => [...prev, newBid]);
    realtimeSync.publishUpdate("bids", newBid, "upsert", `Bid of $${amount.toLocaleString()} placed on project`);

    if (
      auth.currentUser &&
      isVerifiedFirebaseUser() &&
      firestoreProjectIdsRef.current.has(projectId) &&
      targetProject?.customerId
    ) {
      firestoreBidIdsRef.current.add(newBid.id);
      saveBidToFirestore(projectId, targetProject.customerId, auth.currentUser.uid, newBid).catch((err) =>
        console.error("[Firestore] saveBid failed:", err)
      );
      if (targetProject.status === "open") {
        updateProjectInFirestore(projectId, { status: "bid_placed" }).catch((err) =>
          console.error("[Firestore] updateProject status failed:", err)
        );
      }
    }
    
    // Alert contractor of remaining free trial bids if not pro
    if (!isPro) {
      const remaining = Math.max(0, 2 - existingBidsCount);
      if (remaining > 0) {
        setQuickToastMessage(`🎉 Bid submitted! (${remaining} free trial bid${remaining > 1 ? "s" : ""} remaining)`);
      } else {
        setQuickToastMessage("🎉 Bid submitted! (You have used your final free trial bid — next bid requires Pro)");
      }
      setTimeout(() => setQuickToastMessage(null), 4500);
    } else {
      setQuickToastMessage(`⚡ Pro Bid submitted successfully at $${amount.toLocaleString()}!`);
      setTimeout(() => setQuickToastMessage(null), 3000);
    }

    // Update parent project status
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === projectId) {
          triggerNotificationForProject(proj, amount, currentUser.fullName);
          const updatedProj = { ...proj, status: "bid_placed" as const };
          realtimeSync.publishUpdate("projects", updatedProj, "upsert", `Project status updated to bid placed`);
          return updatedProj;
        }
        return proj;
      })
    );

    // Queue update if offline
    if (!persistenceCheck.isOnline()) {
      persistenceCheck.queueUpdate(
        "place_bid",
        `Bid Placed: $${amount.toLocaleString()}`,
        newBid,
        `Contractor: ${currentUser.fullName} • Project: ${projectId}`
      );
    }
  };

  // --- Simulation: Contractor places automated bid on a project (to test notifications) ---
  const handleSimulateContractorBid = (projectId: string) => {
    const proj = projects.find(p => p.id === projectId);
    if (!proj) return;

    const candidateContractors = contractors.length > 0 ? contractors : INITIAL_CONTRACTORS;
    const randomContractor = candidateContractors[Math.floor(Math.random() * candidateContractors.length)];
    
    const randomBidId = `bid-sim-${Date.now()}`;
    const competitiveAmount = Math.max(50, Math.round(proj.budget * (0.85 + Math.random() * 0.2)));
    
    const mockMessages = [
      "I am highly specialized in this work. Can start tomorrow morning with professional equipment!",
      "I have full general liability insurance on file. Ready to complete the project efficiently.",
      "Placed a competitive estimate based on the specifications. Message me if you have any questions!",
      "My team can handle this garden refurbishment in under 4 hours. Fully licensed and certified."
    ];
    const randomMessage = mockMessages[Math.floor(Math.random() * mockMessages.length)];

    const simBid: Bid = {
      id: randomBidId,
      projectId,
      contractorId: randomContractor.id,
      contractorName: randomContractor.fullName,
      contractorCompany: randomContractor.company || "Specialist Trades LLC",
      amount: competitiveAmount,
      message: randomMessage,
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    setBids((prev) => {
      const next = [...prev, simBid];
      realtimeSync.publishUpdate("bids", simBid, "upsert", `Simulated bid $${competitiveAmount} placed in ${proj.city}`);
      return next;
    });

    setProjects((prev) => {
      const next = prev.map((p) =>
        p.id === projectId ? { ...p, status: "bid_placed" as const } : p
      );
      realtimeSync.publishUpdate("projects", next, "batch", `Project ${projectId} updated with new bid`);
      return next;
    });

    triggerNotificationForProject(proj, competitiveAmount, randomContractor.fullName);
  };

  // --- Select Bidder (Customer accepts Contractor's offer) ---
  const handleAcceptBid = (projectId: string, bidId: string) => {
    const selectedBid = bids.find((b) => b.id === bidId);
    if (!selectedBid) return;

    const updatedBids = bids.map((b) =>
      b.projectId === projectId
        ? { ...b, status: b.id === bidId ? ("accepted" as const) : ("declined" as const) }
        : b
    );
    setBids(updatedBids);
    realtimeSync.publishUpdate("bids", updatedBids, "batch", `Bid ${bidId} accepted by customer`);

    const updatedProjects = projects.map((proj) =>
      proj.id === projectId
        ? {
            ...proj,
            status: "accepted" as const,
            acceptedContractorId: selectedBid.contractorId,
            budget: selectedBid.amount, // adjust budget to the accepted bid price
          }
        : proj
    );
    setProjects(updatedProjects);
    realtimeSync.publishUpdate("projects", updatedProjects, "batch", `Contractor ${selectedBid.contractorName} hired for project`);

    if (auth.currentUser && isVerifiedFirebaseUser() && firestoreProjectIdsRef.current.has(projectId)) {
      const proj = projects.find((p) => p.id === projectId);
      if (proj && (proj.customerId === auth.currentUser.uid || isPlatformAdminUser())) {
        updateProjectInFirestore(projectId, {
          status: "accepted",
          acceptedContractorUid: selectedBid.contractorId,
          budget: selectedBid.amount,
        }).catch((err) => console.error("[Firestore] acceptBid project update failed:", err));
        bids
          .filter((b) => b.projectId === projectId && firestoreBidIdsRef.current.has(b.id))
          .forEach((b) => {
            updateBidInFirestore(projectId, b.id, {
              status: b.id === bidId ? "accepted" : "declined",
            }).catch((err) => console.error("[Firestore] acceptBid bid update failed:", err));
          });
      }
    }

    // Dynamic Email dispatch log for Contractor
    const targetProject = projects.find((p) => p.id === projectId);
    const contractorObj = contractors.find((c) => c.id === selectedBid.contractorId);

    if (contractorObj && targetProject) {
      setEmailLogs((prev) => [
        {
          id: `email-accept-${Math.random().toString(36).substring(2, 9)}`,
          recipientEmail: contractorObj.email,
          recipientName: contractorObj.fullName,
          subject: `🎉 BID ACCEPTED! You were hired for "${targetProject.title}"!`,
          body: `Hi ${contractorObj.fullName},\n\nGreat news! ${targetProject.customerFirstName} has accepted your bid of $${selectedBid.amount.toLocaleString()} for the project "${targetProject.title}".\n\n🎯 JOB DETAILS:\nLocation: ${targetProject.city}, ${targetProject.state} (${targetProject.zipCode})\nAgreed Price: $${selectedBid.amount.toLocaleString()}\n\nLog in to your Hot Spot Work Shop dashboard now to unlock contact credentials and coordinate start dates!\n\nBest regards,\nHot Spot Workspace SMTP Relays`,
          timestamp: new Date().toISOString(),
          category: "bid_negotiation",
          senderName: "Hot Spot Bids Engine",
          senderEmail: "bids@hotspotworkshop.com",
          status: "dispatched"
        },
        ...prev,
      ]);
    }

    if (!persistenceCheck.isOnline()) {
      persistenceCheck.queueUpdate(
        "accept_bid",
        `Hired Contractor: ${selectedBid.contractorName}`,
        { projectId, bidId, contractorId: selectedBid.contractorId, amount: selectedBid.amount },
        `Project: ${targetProject?.title || projectId} • Agreed: $${selectedBid.amount.toLocaleString()}`
      );
    }

    alert("Contractor selected! The project status is now set to Active. SMTP email alert logged for contractor.");
  };

  // --- Customer sends a Counter-Offer to Contractor ---
  const handleCounterBid = (bidId: string, amount: number, message: string) => {
    if (!currentUser || currentUser.role !== "customer") {
      alert("Only project owners can send counter-offers.");
      return;
    }

    const targetBid = bids.find((b) => b.id === bidId);
    if (!targetBid) return;

    const previousStep = {
      id: `step-${Date.now()}-prev`,
      senderRole: "contractor" as const,
      amount: targetBid.amount,
      message: targetBid.message,
      createdAt: targetBid.createdAt,
    };

    const newStep = {
      id: `step-${Date.now()}`,
      senderRole: "customer" as const,
      amount,
      message,
      createdAt: new Date().toISOString(),
    };

    setBids((prev) =>
      prev.map((b) => {
        if (b.id === bidId) {
          const currentHistory = b.history || [previousStep];
          return {
            ...b,
            amount,
            message,
            status: "counter_by_customer" as const,
            history: [...currentHistory, newStep],
          };
        }
        return b;
      })
    );

    if (
      auth.currentUser &&
      isVerifiedFirebaseUser() &&
      firestoreBidIdsRef.current.has(bidId)
    ) {
      updateBidInFirestore(targetBid.projectId, bidId, {
        amount,
        status: "counter_by_customer",
      }).catch((err) => console.error("[Firestore] counterBid failed:", err));
    }

    if (!persistenceCheck.isOnline()) {
      persistenceCheck.queueUpdate(
        "counter_bid",
        `Counter-Offer Sent: $${amount.toLocaleString()}`,
        { bidId, amount, message, projectId: targetBid.projectId },
        `Customer counter proposal: $${amount.toLocaleString()}`
      );
    }

    // Dynamic Email simulator log for Contractor
    const targetProject = projects.find((p) => p.id === targetBid.projectId);
    const contractorObj = contractors.find((c) => c.id === targetBid.contractorId);

    if (contractorObj && targetProject) {
      setEmailLogs((prev) => [
        {
          id: `email-${Math.random().toString(36).substr(2, 9)}`,
          recipientEmail: contractorObj.email,
          recipientName: contractorObj.fullName,
          subject: `[NEGOTIATION] Counter-offer received from ${currentUser.fullName}!`,
          body: `Hi ${contractorObj.fullName},\n\n${currentUser.fullName} has responded with a counter-offer for your bid on the project "${targetProject.title}".\n\n💰 Proposing New Price: $${amount.toLocaleString()}\n💬 Message: "${message}"\n\nYou can accept this price, counter again, or decline the negotiation inside the app dashboard.\n\nBest regards,\nHot Spot Workspace SMTP Relays`,
          timestamp: new Date().toISOString(),
        },
        ...prev,
      ]);
    }

    alert(`Counter-offer of $${amount} sent to Contractor! SMTP notification log triggered.`);
  };

  // --- Contractor accepts Customer's Counter-Offer ---
  const handleContractorAcceptCounter = (bidId: string) => {
    if (!currentUser || currentUser.role !== "contractor") {
      alert("Only contractor bidders can accept counters.");
      return;
    }

    const targetBid = bids.find((b) => b.id === bidId);
    if (!targetBid) return;

    // Set bid status to accepted
    setBids((prev) =>
      prev.map((b) => {
        if (b.id === bidId) {
          return { ...b, status: "accepted" as const };
        }
        if (b.projectId === targetBid.projectId && b.id !== bidId) {
          return { ...b, status: "declined" as const };
        }
        return b;
      })
    );

    setProjects((prev) =>
      prev.map((proj) =>
        proj.id === targetBid.projectId
          ? {
              ...proj,
              status: "accepted" as const,
              acceptedContractorId: currentUser.id,
              budget: targetBid.amount, // adjust budget to the negotiated price
            }
          : proj
      )
    );

    if (
      auth.currentUser &&
      isVerifiedFirebaseUser() &&
      firestoreBidIdsRef.current.has(bidId) &&
      targetBid.contractorId === auth.currentUser.uid
    ) {
      updateBidInFirestore(targetBid.projectId, bidId, { status: "accepted" }).catch((err) =>
        console.error("[Firestore] contractorAcceptCounter failed:", err)
      );
    }

    // Find project owner to notify via email log
    const targetProject = projects.find((p) => p.id === targetBid.projectId);
    if (targetProject) {
      setEmailLogs((prev) => [
        {
          id: `email-${Math.random().toString(36).substr(2, 9)}`,
          recipientEmail: targetProject.customerEmail,
          recipientName: targetProject.customerFirstName,
          subject: `[AGREEMENT] Contractor ${currentUser.fullName} accepted your counter-offer!`,
          body: `Hi ${targetProject.customerFirstName},\n\nAccredited contractor ${currentUser.fullName} has accepted your counter-offer of $${targetBid.amount.toLocaleString()} for "${targetProject.title}"!\n\nThe project is now active! Please head over to your dashboard to complete final escrow agreement authorizations.\n\nBest regards,\nHot Spot Workspace SMTP Relays`,
          timestamp: new Date().toISOString(),
        },
        ...prev,
      ]);
    }

    alert("You accepted the customer's counter-offer! The project is now active. Coordinate details on your dashboard.");
  };

  // --- Contractor declines Customer's Counter-Offer ---
  const handleContractorDeclineCounter = (bidId: string) => {
    if (!currentUser || currentUser.role !== "contractor") {
      alert("Only contractor bidders can decline counters.");
      return;
    }

    const targetBid = bids.find((b) => b.id === bidId);
    if (!targetBid) return;

    setBids((prev) =>
      prev.map((b) => (b.id === bidId ? { ...b, status: "declined" as const } : b))
    );

    if (
      auth.currentUser &&
      isVerifiedFirebaseUser() &&
      firestoreBidIdsRef.current.has(bidId) &&
      targetBid.contractorId === auth.currentUser.uid
    ) {
      updateBidInFirestore(targetBid.projectId, bidId, { status: "declined" }).catch((err) =>
        console.error("[Firestore] contractorDeclineCounter failed:", err)
      );
    }

    const targetProject = projects.find((p) => p.id === targetBid.projectId);
    if (targetProject) {
      setEmailLogs((prev) => [
        {
          id: `email-${Math.random().toString(36).substr(2, 9)}`,
          recipientEmail: targetProject.customerEmail,
          recipientName: targetProject.customerFirstName,
          subject: `[NEGOTIATION] Contractor declined your counter-offer`,
          body: `Hi ${targetProject.customerFirstName},\n\nContractor ${currentUser.fullName} has declined your counter-offer for "${targetProject.title}".\n\nYou can chat with them directly or review other active bids in the forum.\n\nBest regards,\nHot Spot Workspace SMTP Relays`,
          timestamp: new Date().toISOString(),
        },
        ...prev,
      ]);
    }

    alert("Counter-offer declined.");
  };

  // --- Contractor sends Counter-Offer BACK to Customer ---
  const handleContractorCounter = (bidId: string, amount: number, message: string) => {
    if (!currentUser || currentUser.role !== "contractor") {
      alert("Only contractor bidders can submit counter-offers.");
      return;
    }

    const targetBid = bids.find((b) => b.id === bidId);
    if (!targetBid) return;

    const newStep = {
      id: `step-${Date.now()}`,
      senderRole: "contractor" as const,
      amount,
      message,
      createdAt: new Date().toISOString(),
    };

    setBids((prev) =>
      prev.map((b) => {
        if (b.id === bidId) {
          const currentHistory = b.history || [];
          return {
            ...b,
            amount,
            message,
            status: "counter_by_contractor" as const,
            history: [...currentHistory, newStep],
          };
        }
        return b;
      })
    );

    if (
      auth.currentUser &&
      isVerifiedFirebaseUser() &&
      firestoreBidIdsRef.current.has(bidId) &&
      targetBid.contractorId === auth.currentUser.uid
    ) {
      updateBidInFirestore(targetBid.projectId, bidId, {
        amount,
        message,
        status: "counter_by_contractor",
      }).catch((err) => console.error("[Firestore] contractorCounter failed:", err));
    }

    const targetProject = projects.find((p) => p.id === targetBid.projectId);
    if (targetProject) {
      setEmailLogs((prev) => [
        {
          id: `email-${Math.random().toString(36).substr(2, 9)}`,
          recipientEmail: targetProject.customerEmail,
          recipientName: targetProject.customerFirstName,
          subject: `[NEGOTIATION] New counter-offer from contractor ${currentUser.fullName}`,
          body: `Hi ${targetProject.customerFirstName},\n\nContractor ${currentUser.fullName} has submitted a counter-offer back to you for "${targetProject.title}".\n\n💰 New Price Proposed: $${amount.toLocaleString()}\n💬 Pitch: "${message}"\n\nPlease check your dashboard to review negotiation details.\n\nBest regards,\nHot Spot Workspace SMTP Relays`,
          timestamp: new Date().toISOString(),
        },
        ...prev,
      ]);
    }

    alert(`Counter-offer of $${amount} sent to Customer! SMTP email bulletin logged.`);
  };

  // --- Agree to Project Finalized ---
  // "not billed until job is accepted and both agree upon the project. Paid by the customer."
  const handleAgreeToProject = (projectId: string) => {
    const existingProj = projects.find((p) => p.id === projectId);
    if (
      existingProj &&
      auth.currentUser &&
      isVerifiedFirebaseUser() &&
      firestoreProjectIdsRef.current.has(projectId)
    ) {
      if (auth.currentUser.uid === existingProj.customerId) {
        updateProjectInFirestore(projectId, { agreedByCustomer: true }).catch((err) =>
          console.error("[Firestore] agreedByCustomer update failed:", err)
        );
      } else if (auth.currentUser.uid === existingProj.acceptedContractorId) {
        updateProjectInFirestore(projectId, { agreedByContractor: true }).catch((err) =>
          console.error("[Firestore] agreedByContractor update failed:", err)
        );
      }
    }

    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id === projectId) {
          const isCustomerOwner = currentUser && currentUser.id === proj.customerId;
          const isContractorMatch = currentUser && currentUser.id === proj.acceptedContractorId;

          const updatedCustomerAgreed = isCustomerOwner ? true : proj.agreedByCustomer;
          const updatedContractorAgreed = isContractorMatch ? true : proj.agreedByContractor;

          // If BOTH have now agreed: trigger payment simulation
          let alertMsg = "Your agreement status has been logged.";
          let actualFee = proj.budget <= 25000 ? 7.99 : 20.00;
          let promoApplied = false;
          let promoType: "neighbor_referral" | "first_1000_free_month" | null = null;

          if (updatedCustomerAgreed && updatedContractorAgreed) {
            const isFirst1000Eligible = Boolean(
              currentUser?.first1000Promo?.isEligible ||
              currentUser?.firstJobFeeWaived ||
              acquisitionSprintService.isFirst1000PromoActive()
            );

            // Check if the current homeowner/customer has First 1,000 promo or neighbor promo active
            if (currentUser && currentUser.role === "customer" && currentUser.id === proj.customerId) {
              if (isFirst1000Eligible) {
                actualFee = 0.00;
                promoApplied = true;
                promoType = "first_1000_free_month";
                setCurrentUser((prev: any) => (prev ? { ...prev, firstJobFeeWaived: true } : prev));
              } else if (currentUser.sharedWithFriend && !currentUser.firstJobFeeWaived) {
                actualFee = 0.00;
                promoApplied = true;
                promoType = "neighbor_referral";
                setCurrentUser((prev: any) => (prev ? { ...prev, firstJobFeeWaived: true } : prev));
              }
            }

            if (promoApplied && promoType === "first_1000_free_month") {
              alertMsg = `🎉 BOTH Parties have agreed! Contract is officially signed!\n\n🌟 FIRST 1,000 SIGNUPS 1-MONTH FREE PROMOTION ACTIVE!\nBecause you are an early adopter, your customer acceptance fee is 100% FREE ($0.00 billed instead of $${(proj.budget <= 25000 ? 7.99 : 20.00).toFixed(2)})!\n\nPromotion active through October 28th, 2026. Client/Contractor contact cards are now unlocked!`;
            } else if (promoApplied && promoType === "neighbor_referral") {
              alertMsg = `🎉 BOTH Parties have agreed! Contract is officially signed!\n\n🎁 NEIGHBOR REFERRAL SPECIAL ACTIVE!\nBecause you shared with a neighbor, your customer acceptance fee is 100% FREE ($0.00 billed instead of $${(proj.budget <= 25000 ? 7.99 : 20.00).toFixed(2)})!\n\nPlus, you and your neighbor have a $25.00 project credit applied to your balance! Client/Contractor contact cards are now unlocked!`;
            } else {
              alertMsg = `🎉 BOTH Parties have agreed! Contract is officially signed!\n\n🔒 Customer Acceptance Fee Billed: $${actualFee.toFixed(2)}. No further action needed until job completion! Client/Contractor contact cards are now unlocked.`;
            }

            // Record pending escrow funds in Stripe Ledger instantly!
            fetch("/api/stripe/mock-add-funds", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ amount: proj.budget, isPending: true })
            }).catch(e => console.error("Escrow ledger sync error:", e));

            if (!persistenceCheck.isOnline()) {
              persistenceCheck.queueUpdate(
                "agree_project",
                `Signed Project Contract: ${proj.title}`,
                { projectId, agreedByCustomer: updatedCustomerAgreed, agreedByContractor: updatedContractorAgreed },
                `Escrow: $${proj.budget.toLocaleString()} • Status: Active`
              );
            }
          }

          alert(alertMsg);

          return {
            ...proj,
            agreedByCustomer: updatedCustomerAgreed,
            agreedByContractor: updatedContractorAgreed,
            serviceFeeCharge: actualFee,
          };
        }
        return proj;
      })
    );
  };

  const handleCompleteProject = (projectId: string) => {
    const targetProject = projects.find((p) => p.id === projectId);

    setProjects((prev) =>
      prev.map((proj) =>
        proj.id === projectId ? { ...proj, status: "completed" } : proj
      )
    );

    if (
      auth.currentUser &&
      isVerifiedFirebaseUser() &&
      firestoreProjectIdsRef.current.has(projectId) &&
      targetProject &&
      (targetProject.customerId === auth.currentUser.uid ||
        targetProject.acceptedContractorId === auth.currentUser.uid ||
        isPlatformAdminUser())
    ) {
      updateProjectInFirestore(projectId, { status: "completed" }).catch((err) =>
        console.error("[Firestore] completeProject update failed:", err)
      );
    }

    if (targetProject) {
      // Record 3% automated platform escrow commission into monetization ledger
      const contractor = contractors.find(c => c.id === targetProject.acceptedContractorId);
      const contractorName = contractor?.company || contractor?.fullName || "Verified Contractor";
      monetizationService.recordEscrowCommission(targetProject, contractorName, 3);

      // Relocate funds from pending escrow to available wallet
      fetch("/api/stripe/mock-add-funds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: -targetProject.budget, isPending: true })
      }).then(() => {
        return fetch("/api/stripe/mock-add-funds", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount: targetProject.budget, isPending: false })
        });
      }).catch(e => console.error("Escrow release sync error:", e));
    }

    if (!persistenceCheck.isOnline()) {
      persistenceCheck.queueUpdate(
        "complete_project",
        `Completed Project: ${targetProject?.title || projectId}`,
        { projectId },
        `Funds released: $${targetProject ? targetProject.budget.toLocaleString() : "0"}`
      );
    }

    alert("Wonderful! Job declared complete. The contractor score statistics have been elevated and Stripe escrow reserves have been cleared to your Available Balance!");
  };

  const handleUpdateProjectImages = (projectId: string, images: string[]) => {
    setProjects((prev) =>
      prev.map((proj) => (proj.id === projectId ? { ...proj, images } : proj))
    );

    if (!persistenceCheck.isOnline()) {
      persistenceCheck.queueUpdate(
        "project_image_update",
        `Updated Project Photos`,
        { projectId, imagesCount: images.length },
        `Project: ${projectId} (${images.length} photos)`
      );
    }
  };

  const handleUpdateMilestones = (projectId: string, updatedMilestones: ProjectMilestone[]) => {
    const previousProject = projects.find((p) => p.id === projectId);
    const previousIds = new Set((previousProject?.milestones || []).map((m) => m.id));
    const nextIds = new Set(updatedMilestones.map((m) => m.id));
    const allReleased = updatedMilestones.length > 0 && updatedMilestones.every((m) => m.status === "approved_released");
    const nextProject: Project | undefined = previousProject
      ? {
          ...previousProject,
          milestones: updatedMilestones,
          status: allReleased ? ("completed" as const) : previousProject.status,
        }
      : undefined;

    setProjects((prev) => {
      const next = prev.map((proj) => {
        if (proj.id === projectId) {
          return {
            ...proj,
            milestones: updatedMilestones,
            status: allReleased ? ("completed" as const) : proj.status,
          };
        }
        return proj;
      });
      try {
        localStorage.setItem("hsws_projects", JSON.stringify(next));
      } catch {}
      return next;
    });

    if (nextProject) {
      realtimeSync
        .publishUpdate("projects", nextProject, "upsert", `Updated milestones on ${nextProject.title}`)
        .catch(() => {});
    }

    if (
      auth.currentUser &&
      isVerifiedFirebaseUser() &&
      previousProject &&
      firestoreProjectIdsRef.current.has(projectId)
    ) {
      const ownerUid = previousProject.customerId;
      const contractorUid = previousProject.acceptedContractorId;
      updatedMilestones.forEach((ms, idx) => {
        saveProjectMilestoneToFirestore(projectId, ownerUid, ms, contractorUid, idx).catch(() => {});
      });
      previousIds.forEach((oldId) => {
        if (!nextIds.has(oldId)) {
          deleteProjectMilestoneFromFirestore(projectId, oldId).catch(() => {});
        }
      });
    }
  };

  const handleUpdateProjectCompletionDate = (
    projectId: string,
    targetCompletionDate: string,
    estimatedDaysToComplete: number,
    complexityLevel: "Low" | "Medium" | "High" | "Major Renovation"
  ) => {
    setProjects((prev) =>
      prev.map((proj) =>
        proj.id === projectId
          ? {
              ...proj,
              targetCompletionDate,
              estimatedDaysToComplete,
              complexityLevel,
            }
          : proj
      )
    );
  };

  // --- Add Review for Contractor ---
  const handleAddReview = (contractorId: string, rating: number, comment: string) => {
    const freshReview = {
      id: `rev-${Date.now()}`,
      reviewerName: currentUser ? currentUser.fullName : "Verified Customer",
      rating,
      comment,
      date: new Date().toISOString().split("T")[0],
    };

    setContractors((prev) =>
      prev.map((con) =>
        con.id === contractorId
          ? { ...con, reviews: [freshReview, ...con.reviews] }
          : con
      )
    );

    if (!persistenceCheck.isOnline()) {
      persistenceCheck.queueUpdate(
        "review_submission",
        `New Review for Contractor (${rating}★)`,
        freshReview,
        `Rating: ${rating}★ • Contractor: ${contractorId}`
      );
    }

    alert("Thank you! Review left successfully on the professional's profile.");
  };

  // --- Toggle Contractor Availability Status ---
  const handleToggleContractorAvailability = (contractorId: string) => {
    const existing = contractors.find((c) => c.id === contractorId);
    const nextAvailable = !(existing?.availableNow);

    setContractors((prev) =>
      prev.map((c) =>
        c.id === contractorId ? { ...c, availableNow: !c.availableNow } : c
      )
    );
    setCurrentUser((prev: any) => {
      if (prev && prev.id === contractorId) {
        return { ...prev, availableNow: !prev.availableNow };
      }
      return prev;
    });

    if (
      auth.currentUser &&
      isVerifiedFirebaseUser() &&
      firestoreContractorIdsRef.current.has(contractorId) &&
      (contractorId === auth.currentUser.uid || isPlatformAdminUser())
    ) {
      updateContractorInFirestore(contractorId, { availableNow: nextAvailable }).catch((err) =>
        console.error("[Firestore] toggle availability failed:", err)
      );
    }
  };

  // --- Update Contractor Portfolio & Before/After Showcase ---
  const handleUpdateContractorPortfolio = (contractorId: string, beforeAfterPairs: BeforeAfterPair[], portfolioPhotos: string[]) => {
    setContractors((prev) => {
      const next = prev.map((c) =>
        c.id === contractorId
          ? {
              ...c,
              beforeAfterPairs,
              portfolioPhotos,
              completedProjectsCount: Math.max(c.completedProjectsCount || 0, beforeAfterPairs.length),
            }
          : c
      );
      try {
        localStorage.setItem("hsws_contractors", JSON.stringify(next));
      } catch (e) {
        console.error("Failed to save contractors portfolio", e);
      }
      realtimeSync.publishUpdate("contractors", next, "batch", `Contractor ${contractorId} updated verified portfolio`);
      return next;
    });

    if (currentUser && currentUser.id === contractorId) {
      setCurrentUser((prev: any) => {
        const updated = {
          ...prev,
          beforeAfterPairs,
          portfolioPhotos,
          completedProjectsCount: Math.max(prev.completedProjectsCount || 0, beforeAfterPairs.length),
        };
        try {
          localStorage.setItem("hsws_currentUser", JSON.stringify(updated));
        } catch {}
        return updated;
      });
    }

    if (!persistenceCheck.isOnline()) {
      persistenceCheck.queueUpdate(
        "contractor_portfolio_update",
        `Updated Showcase Portfolio`,
        { contractorId, pairsCount: beforeAfterPairs.length, photosCount: portfolioPhotos.length },
        `Verified Before/After Cases: ${beforeAfterPairs.length} • Photos: ${portfolioPhotos.length}`
      );
    }
  };

  // --- Trigger Launch Special Promo: Share with a Friend ---
  const handleShareWithFriend = () => {
    if (!currentUser) return;

    setCurrentUser((prev: any) => {
      if (!prev) return prev;
      const updated = { ...prev, sharedWithFriend: true };

      // Also persist back to localStorage so the app remembers this option!
      localStorage.setItem("hsws_currentUser", JSON.stringify(updated));
      return updated;
    });

    let alertMsg = "";
    if (currentUser.role === "customer") {
      alertMsg = "🎁 $25 Referral Credit & Link Shared Successfully!\n\nGive $25, Get $25: Your $25.00 Homeowner & Neighbor Referral Credit has been activated! When your neighbor joins and posts a project, you both receive a $25.00 project credit, plus your first customer acceptance fee ($7.99) is 100% waived ($0.00)!";
    } else {
      alertMsg = "🎁 Referral Link Shared Successfully!\n\nYour contractor network invite is active! Your $29.99 monthly Pro subscription is waived for your first month!";
    }
    alert(alertMsg);
  };

  // --- Send Private message and trigger smart automated answers ---
  const handleSendPrivateMessage = (
    recipientId: string,
    recipientName: string,
    recipientRole: "customer" | "contractor",
    text: string
  ) => {
    if (!currentUser) return;

    const newMessage: PrivateChatMessage = {
      id: `msg-${Date.now()}`,
      senderId: currentUser.id,
      senderName: currentUser.fullName,
      senderRole: currentUser.role,
      recipientId,
      recipientName,
      recipientRole,
      text,
      createdAt: new Date().toISOString(),
    };

    setPrivateMessages((prev) => {
      const next = [...prev, newMessage];
      realtimeSync.publishUpdate("chatMessages", newMessage, "upsert", `Chat message from ${currentUser.fullName}`);
      return next;
    });

    // Simulated Auto Responder answers after a slight timeout delay (1.5 seconds)
    setTimeout(() => {
      let replyText = "Thank you for reaching out! I'm reviewing the details and will get back to you shortly.";
      const lowStr = text.toLowerCase();

      if (recipientRole === "contractor") {
        if (lowStr.includes("price") || lowStr.includes("cost") || lowStr.includes("budget") || lowStr.includes("how much") || lowStr.includes("how-much")) {
          replyText = "My estimate offers are all-inclusive and include clean-up and tools. Let me review the requirements, and I'll send an update!";
        } else if (lowStr.includes("when") || lowStr.includes("start") || lowStr.includes("saturday") || lowStr.includes("sunday") || lowStr.includes("weekend")) {
          replyText = "I have a flexible opening this weekend or early next week. Let me write a note in my calendar. I am available and insured!";
        } else if (lowStr.includes("materials") || lowStr.includes("mulch") || lowStr.includes("glass") || lowStr.includes("tv")) {
          replyText = "I carry standard trade materials, heavy-duty anchors, specialized levels, and cleanup gear. I can provide options on-site.";
        } else {
          replyText = `Sounds great, ${currentUser.fullName.split(" ")[0]}! I've been doing specialized trades work around this state for over 6 years. Let me know if you would like me to finalize this slot!`;
        }
      } else {
        // Customer auto-reply
        if (lowStr.includes("completed") || lowStr.includes("done") || lowStr.includes("finished")) {
          replyText = "Excellent! Please mark the project as complete on your dashboard and I will release the feedback reviews. Highly appreciate your help!";
        } else if (lowStr.includes("offer") || lowStr.includes("bid") || lowStr.includes("price")) {
          replyText = "Thanks for the estimate. I am reviewing other bids in the 70-mile radius as well and will finalize my decision soon.";
        } else {
          replyText = "That works for my schedule. Let's stay in touch to guarantee we coordinate details safely!";
        }
      }

      const simulatedReply: PrivateChatMessage = {
        id: `msg-auto-${Date.now()}`,
        senderId: recipientId,
        senderName: recipientName,
        senderRole: recipientRole,
        recipientId: currentUser.id,
        recipientName: currentUser.fullName,
        recipientRole: currentUser.role,
        text: replyText,
        createdAt: new Date().toISOString(),
      };

      setPrivateMessages((prev) => [...prev, simulatedReply]);
    }, 1500);
  };

  // --- Initiate Chat Trigger ---
  const handleStartChat = (recipientId: string, recipientName: string, recipientRole: "customer" | "contractor") => {
    setActiveChatRecipientId(recipientId);
    setIsChatOpen(true);
  };

  // --- Fast Lookup Indexes for Performance & Zero-Lag Filtering ---
  const cityMap = useMemo(() => {
    const map = new Map<string, CityData>();
    for (const c of allCities) {
      map.set(c.name.toLowerCase(), c);
    }
    return map;
  }, [allCities]);

  // Indexed Bids Map for instant O(1) project bid lookups & stable array references
  const bidsByProjectId = useMemo(() => {
    const map = new Map<string, Bid[]>();
    for (const b of bids) {
      const list = map.get(b.projectId);
      if (list) {
        list.push(b);
      } else {
        map.set(b.projectId, [b]);
      }
    }
    return map;
  }, [bids]);

  // Dedicated Memoization Layer for City-Based Project Filtering & Distance Calculations
  // Prevents heavy trigonometric recalculations and array reallocation churn during scrolling
  const { spatialProjects, projectDistanceMap } = useMemo(() => {
    const defaultCity: CityData = allCities[0] || { name: "Austin", state: "TX", zipCode: "78701", lat: 30.2672, lng: -97.7431, population: 978908 };
    return getMemoizedCitySpatialProjects(
      projects,
      activeCityData,
      radiusLimit,
      cityMap,
      defaultCity
    );
  }, [projects, activeCityData, radiusLimit, cityMap, allCities]);

  // Stable reference cache for filtered projects to guarantee 60+ FPS scrolling
  const prevFilteredProjectsRef = useRef<Project[]>([]);

  // --- Filter Logic calculations ---
  // The forum can be seen by any user who is in the city and 70 mile radius.
  const filteredProjects = useMemo(() => {
    const searchLower = debouncedSearchTerm.trim().toLowerCase();
    const tradeLower = selectedTradeFilter.toLowerCase();

    // Deduplicate spatial projects by unique project ID to guarantee unique React keys across renders
    const sourcePool =
      mapFilterProjectIds && mapFilterProjectIds.length > 0 ? projects : spatialProjects;

    const uniqueSpatialProjects = Array.from(
      new Map<string, Project>(sourcePool.map((p) => [p.id, p])).values()
    );

    // Iterate over pre-filtered spatial projects (or full pool when filtered by map marker)
    const filtered = uniqueSpatialProjects.filter((project) => {
      // 0. Map Marker Selection Filter
      if (mapFilterProjectIds && mapFilterProjectIds.length > 0) {
        if (!mapFilterProjectIds.includes(project.id)) return false;
      }

      // 1. Search query matches title/description/city/zip/state
      if (searchLower) {
        const matchesSearch =
          project.title.toLowerCase().includes(searchLower) ||
          project.description.toLowerCase().includes(searchLower) ||
          project.city.toLowerCase().includes(searchLower) ||
          (project.zipCode && project.zipCode.toLowerCase().includes(searchLower)) ||
          (project.state && project.state.toLowerCase() === searchLower);
        if (!matchesSearch) return false;
      }

      // 2. Trade Category Filter
      if (tradeLower) {
        const matchesTrade =
          project.title.toLowerCase().includes(tradeLower) ||
          project.description.toLowerCase().includes(tradeLower);
        if (!matchesTrade) return false;
      }

      // 3. Quick Filter Modes for ultra-fast browsing & engagement
      const projectBids = bidsByProjectId.get(project.id) || EMPTY_BIDS;
      if (quickFilterMode === "zero_bids") {
        return projectBids.length === 0 && (project.status === "open" || project.status === "bid_placed");
      } else if (quickFilterMode === "urgent") {
        return Boolean(project.isEmergency || project.isBoosted);
      } else if (quickFilterMode === "high_budget") {
        return (project.budget || 0) >= 1000;
      } else if (quickFilterMode === "bidding") {
        return projectBids.length > 0 && (project.status === "bid_placed" || project.status === "open");
      } else if (quickFilterMode === "escrow_ready") {
        return project.status === "accepted" || Boolean(project.agreedByCustomer);
      } else if (quickFilterMode === "favorites") {
        return favoriteProjectIds.includes(project.id);
      }

      return true;
    });

    // Sort order
    const sorted = filtered.sort((a, b) => {
      if (sortBy === "least_bids") {
        const aBids = (bidsByProjectId.get(a.id) || EMPTY_BIDS).length;
        const bBids = (bidsByProjectId.get(b.id) || EMPTY_BIDS).length;
        if (aBids !== bBids) return aBids - bBids;
        return (b.budget || 0) - (a.budget || 0);
      }
      if (sortBy === "highest_budget") {
        return (b.budget || 0) - (a.budget || 0);
      }
      if (sortBy === "closest") {
        const aDist = projectDistanceMap.get(a.id) ?? 0;
        const bDist = projectDistanceMap.get(b.id) ?? 0;
        return aDist - bDist;
      }
      if (sortBy === "newest") {
        return (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0);
      }
      return 0;
    });

    // Memoization layer stability guard:
    // If the resulting sorted projects match the previous render, preserve array reference
    // so React doesn't reconcile or re-evaluate ProjectCards during scrolling.
    if (areProjectListsIdentical(prevFilteredProjectsRef.current, sorted)) {
      return prevFilteredProjectsRef.current;
    }
    prevFilteredProjectsRef.current = sorted;
    return sorted;
  }, [projects, spatialProjects, mapFilterProjectIds, bidsByProjectId, projectDistanceMap, debouncedSearchTerm, selectedTradeFilter, quickFilterMode, sortBy, favoriteProjectIds]);

  // Filter Contractors
  const filteredContractors = useMemo(() => {
    const searchLower = debouncedSearchTerm.trim().toLowerCase();
    const uniqueContractors = Array.from(
      new Map<string, ContractorUser>(contractors.map((c) => [c.id, c])).values()
    );
    return uniqueContractors
      .filter((con) => {
        if (mapFilterContractorIds && mapFilterContractorIds.length > 0) {
          if (!mapFilterContractorIds.includes(con.id)) return false;
        }
        const matchesSearch = !searchLower || con.fullName.toLowerCase().includes(searchLower) || (con.company && con.company.toLowerCase().includes(searchLower));
        const matchesTrade = selectedTradeFilter === "" || con.trades.includes(selectedTradeFilter);
        const matchesAvailable = !availableOnlyFilter || con.availableNow;
        return matchesSearch && matchesTrade && matchesAvailable;
      })
      .sort((a, b) => {
        if (contractorSortBy === "skill_score") {
          const diff = computeContractorTradeSkills(b).overallScore - computeContractorTradeSkills(a).overallScore;
          if (diff !== 0) return diff;
        } else if (contractorSortBy === "completed_jobs") {
          const diff = computeContractorTradeSkills(b).completedProjects - computeContractorTradeSkills(a).completedProjects;
          if (diff !== 0) return diff;
        } else if (contractorSortBy === "highest_rated") {
          const aRate = computeContractorTradeSkills(a).averageRating ?? 0;
          const bRate = computeContractorTradeSkills(b).averageRating ?? 0;
          if (bRate !== aRate) return bRate - aRate;
        }
        const aVal = a.availableNow ? 1 : 0;
        const bVal = b.availableNow ? 1 : 0;
        return bVal - aVal;
      });
  }, [contractors, mapFilterContractorIds, debouncedSearchTerm, selectedTradeFilter, availableOnlyFilter, contractorSortBy]);

  const handleToggleCompareContractor = useCallback((contractorId: string) => {
    setCompareContractorIds((prev) => {
      if (prev.includes(contractorId)) {
        return prev.filter((id) => id !== contractorId);
      }
      if (prev.length >= 3) {
        return prev;
      }
      return [...prev, contractorId];
    });
  }, []);

  const comparedContractors = useMemo(
    () =>
      compareContractorIds
        .map((id) => contractors.find((c) => c.id === id))
        .filter((c): c is ContractorUser => Boolean(c)),
    [compareContractorIds, contractors]
  );

  return (
    <div className={`min-h-screen bg-zinc-50 flex flex-col font-sans ${seniorMode ? "senior-mode" : ""}`} id="applet-main-container">
      {/* Dynamic OpenGraph & Local SEO Structured Data Controller */}
      <DynamicPageSeo
        activeTab={activeTab}
        cityName={currentCityName}
        cityState={currentCityState}
        selectedTradeFilter={selectedTradeFilter}
        activeProject={deepLinkedProjectId ? projects.find((p) => p.id === deepLinkedProjectId) || null : null}
        activeContractor={deepLinkedContractorId ? contractors.find((c) => c.id === deepLinkedContractorId) || null : null}
      />
      
      {/* Real-Time Live Synchronizer Bar */}
      <RealtimeSyncBar
        currentCityName={activeCityData.name}
        onPostProjectClick={() => setShowProjectModal(true)}
        onPlaceBidSimulation={() => {
          if (projects.length > 0) {
            handleSimulateContractorBid(projects[0].id);
          }
        }}
        onOpenSyncStatusModal={() => setShowSyncStatusModal(true)}
      />

      {/* Platform Navigation */}
      <Navbar
        currentUser={currentUser}
        onTriggerLogin={() => setShowAuthModal(true)}
        onLogout={() => {
          signOut(auth).catch(() => {});
          setCurrentUser(null);
          showToast("Signed out successfully.");
        }}
        activeTab={activeTab}
        onChangeTab={(tab) => {
          setActiveTab(tab);
          // Set tabs search resets
          setSearchTerm("");
        }}
        onToggleEmailLog={() => setShowEmailTracker(true)}
        emailCount={emailLogs.length}
        onOpenAppStoreModal={() => setShowAppStoreModal(true)}
        onOpenSprintModal={() => setShowSprintModal(true)}
        onOpenAreaJobsBoard={() => setShowAreaJobsBoardModal(true)}
        onOpenDailyPerformanceModal={() => setShowDailyPerformanceModal(true)}
        onOpenReferralModal={() => setShowReferralModal(true)}
        onOpenSyncStatusModal={() => setShowSyncStatusModal(true)}
      />

      {/* Universal 1-Click Web Access & Mobile Ready Banner */}
      {!dismissedAppStoreBanner && (
        <div 
          className="bg-gradient-to-r from-zinc-950 via-slate-900 to-zinc-900 text-white border-b border-zinc-800 px-4 py-2.5 shadow-sm"
          id="universal-access-smart-banner"
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 text-xs flex-wrap">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-400 shrink-0 p-1">
                <Zap className="w-4 h-4 text-amber-400" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-extrabold text-white text-xs">⚡ Universal 1-Click Access Active</span>
                  <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[9px] font-black px-1.5 py-0.2 rounded font-mono">
                    Works on All Devices (No Download Needed)
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 hidden sm:block">
                  Instantly access all verified trade directories, damage scanners, and escrow bids in your browser.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAppStoreModal(true)}
                className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 font-bold px-3 py-1 rounded-xl text-xs transition flex items-center gap-1.5 cursor-pointer"
                id="banner-mobile-options-btn"
              >
                <Smartphone className="w-3.5 h-3.5 text-amber-400" />
                <span>Mobile & App Info</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDismissedAppStoreBanner(true);
                  try {
                    SafeStorage.setItem("hsws_dismiss_universal_banner", "true");
                  } catch {}
                }}
                className="text-zinc-400 hover:text-white p-1 rounded-lg transition text-xs font-bold cursor-pointer"
                title="Dismiss banner"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Marketplace Activity Ticker with Real-Time FOMO & Social Proof */}
      <LiveMarketplaceTicker
        projects={projects}
        bids={bids}
        contractors={contractors}
        onSelectProject={(projectId) => {
          setActiveTab("projects");
          setTimeout(() => {
            const el = document.getElementById(`project-card-${projectId}`);
            if (el) {
              el.scrollIntoView({ behavior: "smooth", block: "center" });
              el.classList.add("ring-4", "ring-amber-500", "duration-500");
              setTimeout(() => el.classList.remove("ring-4", "ring-amber-500"), 3000);
            }
          }, 300);
        }}
        onOpenMonetization={() => {
          if (currentUser?.role === "contractor") {
            setShowContractorProModal(true);
          } else {
            setActiveTab("monetize");
          }
        }}
      />

      {/* Quick Interactive Role Switcher - RESTRICTED TO PLATFORM FOUNDER NICHOLAS WILLER ONLY */}
      {activeTab === "owner_suite" && (currentUser?.role === "owner" || currentUser?.isPlatformOwner || currentUser?.username === "nwiller9185" || currentUser?.email?.toLowerCase().includes("willernicholas")) && (
        <div className="bg-[#0c2340] border-b border-blue-900 py-2.5 px-4 text-xs font-semibold text-white flex flex-wrap gap-x-4 gap-y-2 items-center justify-between shadow-md">
          <span className="flex items-center gap-1.5 shrink-0 text-white font-bold">
            <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
            <span className="text-white">Owner Role Sandbox Controls:</span>
          </span>
          <div className="flex gap-2 flex-wrap items-center">
            <button
              onClick={() => {
                const custMock = INITIAL_CUSTOMERS[0];
                setCurrentUser(custMock);
                showToast("Switched role to John Doe (Homeowner). Ready to post projects and accept bids!");
              }}
              className="bg-blue-800 hover:bg-blue-700 border border-blue-600 text-white font-bold px-3 py-1.5 rounded-xl text-[11px] transition shadow-xs cursor-pointer"
            >
              Switch to Customer: John D.
            </button>
            <button
              onClick={() => {
                const conMock = INITIAL_CONTRACTORS.find(c => c.id === "contractor-1") || INITIAL_CONTRACTORS[1];
                setCurrentUser(conMock);
                showToast("Switched role to Michael Smith (Contractor). Ready to bid and accept jobs!");
              }}
              className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-3 py-1.5 rounded-xl text-[11px] transition shadow-xs cursor-pointer"
            >
              Switch to Contractor: Mike S.
            </button>
            <button
              onClick={() => {
                setCurrentUser(OWNER_USER);
                setActiveTab("owner_suite");
                showToast("👑 Switched to Platform Founder & Owner. Executive admin suite unlocked!");
              }}
              className="bg-amber-500 hover:bg-amber-600 text-white font-black px-3 py-1.5 rounded-xl text-[11px] transition shadow-xs flex items-center gap-1 cursor-pointer border border-amber-400"
            >
              <Crown className="w-3.5 h-3.5 text-white inline" />
              <span className="text-white">Switch to Platform Owner (Owner Suite)</span>
            </button>
            <button
              onClick={handleResetData}
              title="Wipes custom changes and starts over"
              className="bg-red-600 hover:bg-red-700 text-white font-bold px-2.5 py-1.5 rounded-xl text-[10px] transition shadow-xs flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3 text-white" /> <span className="text-white">Reset Seeds</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Forum View Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-4 py-4 sm:py-8 pb-32 sm:pb-16 space-y-5 sm:space-y-8">
        
        {/* Bright, Cheerful & Uplifting Hero Banner */}
        <section className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white p-6 sm:p-8 rounded-3xl shadow-xl text-center md:text-left relative overflow-hidden flex flex-col md:flex-row justify-between items-center gap-6 border-2 border-amber-300/60">
          <div className="absolute right-0 bottom-0 top-0 left-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.25)_0%,transparent_50%)] pointer-events-none" />
          
          <div className="space-y-3 relative z-10 max-w-2xl">
            <div className="flex items-center justify-center md:justify-start gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/20 backdrop-blur-md text-white text-[11px] sm:text-xs uppercase font-black tracking-wider rounded-full border border-white/40 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-300 animate-ping shrink-0" />
                <span>☀️ America's Friendly Trades Network</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-300/40 text-white font-extrabold text-[11px] rounded-full">
                <span>🎉 14 Jobs Ready for Bids</span>
              </span>
            </div>
            
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight font-display text-white drop-shadow-sm">
              Connect Home & Business Owners with Great Local Trades!
            </h1>
            <p className="text-amber-100 text-xs md:text-sm leading-relaxed font-medium max-w-xl">
              From mulch spreading, TV mounting, and door framing to complete renovations. Post a job in seconds, get fast fair bids, and work with verified local pros who love what they do!
            </p>
          </div>

          <div className="shrink-0 relative z-10 flex flex-col sm:flex-row md:flex-col lg:flex-row flex-wrap gap-2.5 w-full md:w-auto justify-center">
            <button
              onClick={() => {
                if (!currentUser) {
                  setShowAuthModal(true);
                  return;
                }
                if (currentUser.role !== "customer") {
                  showToast("⚠️ Please log in as a Customer (home/business owner) to post projects.");
                  return;
                }
                setShowProjectModal(true);
              }}
              className="px-5 py-3.5 bg-white hover:bg-amber-50 text-amber-950 font-display font-black text-sm rounded-2xl transition shadow-lg flex items-center justify-center gap-2 border border-white cursor-pointer active:scale-95"
              id="platform-main-action-btn"
            >
              <Plus className="w-5 h-5 text-amber-600" />
              <span>Post a Job (Free)</span>
            </button>

            <button
              onClick={() => setShowQuoteCalculatorModal(true)}
              className="px-4 py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-black text-xs rounded-2xl transition shadow-md flex items-center justify-center gap-2 border border-amber-300 cursor-pointer"
              id="open-quote-calculator-btn"
            >
              <Calculator className="w-4 h-4 text-slate-950" />
              <span>AI Price Estimator</span>
            </button>

            <button
              onClick={() => {
                setSelectedMapProjectId(null);
                setShowMapsDirectory(true);
              }}
              className="px-4 py-3 bg-white/20 hover:bg-white/30 text-white font-display font-black text-xs rounded-2xl transition shadow-md flex items-center justify-center gap-2 border border-white/30 cursor-pointer backdrop-blur-xs"
              id="open-maps-directory-hero-btn"
            >
              <Compass className="w-4 h-4 text-amber-200 animate-pulse" />
              <span>Map Directory</span>
            </button>
          </div>
        </section>

        {/* Small Homepage Advertisement Spot */}
        <HomepageAdvertisementBanner
          onOpenAdvertiseModal={() => setShowAdvertiseModal(true)}
          customAds={customAds}
          variant="top_strip"
        />

        {/* Global Location & Radius Controller Bar (for Marketplace & Contractor directory) */}
        {(activeTab === "projects" || activeTab === "contractors") && (
          <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            
            {/* Base Viewer City Location Selector with Instant 0-Lag Search & Autocomplete */}
            <CityHubSearchBox
              currentCityName={currentCityName}
              currentCityState={currentCityState}
              allCities={allCities}
              onSelectCity={(cityName, state) => {
                setCurrentCityName(cityName);
                if (state) setCurrentCityState(state);
              }}
              onAddCustomCity={(newCity) => {
                setAllCities((prev) => [...prev, newCity]);
                setCurrentCityName(newCity.name);
                if (newCity.state) setCurrentCityState(newCity.state);
              }}
              onNotify={(msg) => showToast(msg)}
            />

            {/* Haversine Miles Radius Slider & Fast Touch Presets */}
            <div className="space-y-1.5 md:col-span-1">
              <div className="flex justify-between items-center text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                <span>Active Radius Boundaries</span>
                <span className="text-amber-700 font-mono tracking-normal text-[11px] bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                  {radiusLimit} miles
                </span>
              </div>
              
              <div className="flex items-center gap-3 py-1">
                <span className="text-[10px] text-zinc-400 font-bold">5 mi</span>
                <input
                  type="range"
                  min="5"
                  max="120"
                  step="5"
                  value={radiusLimit}
                  onChange={(e) => setRadiusLimit(Number(e.target.value))}
                  className="flex-1 accent-amber-600 h-2 bg-zinc-200 rounded-lg appearance-none cursor-pointer"
                  id="distance-radius-slider"
                />
                <span className="text-[10px] text-zinc-400 font-bold">120 mi</span>
              </div>

              {/* Fast 1-Tap Touch Presets */}
              <div className="flex items-center justify-between gap-1 pt-0.5">
                {[15, 30, 60, 120].map((dist) => (
                  <button
                    key={dist}
                    type="button"
                    onClick={() => setRadiusLimit(dist)}
                    className={`flex-1 py-1 px-1.5 rounded-lg text-[10px] font-bold transition cursor-pointer min-h-[30px] flex items-center justify-center ${
                      radiusLimit === dist
                        ? "bg-amber-600 text-white shadow-xs font-black"
                        : "bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border border-zinc-200/70"
                    }`}
                  >
                    {dist === 120 ? "Max (120m)" : `${dist}m`}
                  </button>
                ))}
              </div>
            </div>

            {/* Keyword Search Input with Isolated Zero-Lag Typing */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block">
                Keyword Forum Filter
              </label>
              <KeywordSearchInput
                placeholder={activeTab === "contractors" ? "Search contractors by keyword..." : "Search matching lawn, gutters, TVs, glazing..."}
                initialValue={searchTerm}
                onSearchChange={(val) => {
                  setSearchTerm(val);
                  setDebouncedSearchTerm(val);
                }}
              />
            </div>

          </div>
        )}

        {/* Tab content router */}
        <section className="space-y-6">
          {activeTab === "spiral_game" && <SpiralFrenzyGame />}

          {activeTab === "projects" && (
            <div className="space-y-5">

              {/* Fast 15-Second Job Template Launcher */}
              <QuickJobPostTemplateBar
                onSelectTemplate={(template) => {
                  setInitialProjectFormData({
                    title: template.title,
                    description: template.description,
                    budget: template.budget,
                  });
                  if (!currentUser) {
                    setShowAuthModal(true);
                  } else {
                    setShowProjectModal(true);
                  }
                }}
                onOpenCustomPost={() => {
                  if (!currentUser) {
                    setShowAuthModal(true);
                  } else {
                    setShowProjectModal(true);
                  }
                }}
                onOpenRushDispatch={() => {
                  setMonetizationModalState({
                    isOpen: true,
                    kind: "rush_dispatch",
                    targetProject: null,
                  });
                }}
              />

              {/* Focus Section Switcher to De-congest Home Screen */}
              <HomeFocusSectionSelector
                currentMode={homeFocusMode}
                onChangeMode={setHomeFocusMode}
                filteredJobsCount={filteredProjects.length}
                activeCityName={currentCityName}
                onOpenQuickQuote={() => setShowQuoteCalculatorModal(true)}
                onOpenEmergencyModal={() => setShowEmergencyDispatchModal(true)}
                onOpenContractorProModal={() => {
                  setMonetizationModalState({
                    isOpen: true,
                    kind: "contractor_pro",
                    targetProject: null,
                  });
                }}
              />

              {/* FOCUS MODE: TOOLS & UTILITIES */}
              {(homeFocusMode === "tools" || homeFocusMode === "all") && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  {/* Pro Trade Tools & Emergency Dispatch Quick Command Strip */}
                  <div className="bg-white border border-zinc-200 rounded-3xl p-4 sm:p-5 shadow-xs space-y-3" id="pro-trade-command-strip">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
                        <h3 className="font-display font-black text-xs sm:text-sm text-zinc-900 uppercase tracking-wider">
                          Hot Spot Pro Tradesmen & Homeowner Toolkit
                        </h3>
                      </div>
                      <span className="text-[10px] font-bold text-zinc-500 bg-zinc-100 px-2.5 py-1 rounded-full">
                        5 Built-In Contractor & Client Utilities
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                      {/* Tool 1: 24/7 Emergency Dispatch */}
                      <button
                        type="button"
                        onClick={() => setShowEmergencyDispatchModal(true)}
                        className="p-3 rounded-2xl bg-rose-50 hover:bg-rose-100 border border-rose-200 hover:border-rose-300 text-left transition shadow-3xs cursor-pointer group flex flex-col justify-between"
                        id="command-strip-emergency-dispatch-btn"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs">🚨</span>
                          <span className="text-[9px] font-black uppercase tracking-wider text-rose-700 bg-rose-200/60 px-1.5 py-0.5 rounded-md">
                            24/7 Active
                          </span>
                        </div>
                        <div className="mt-2">
                          <h4 className="font-display font-black text-xs text-rose-950 group-hover:text-rose-700 transition">
                            Emergency Dispatch
                          </h4>
                          <p className="text-[10px] text-rose-700/80 leading-tight mt-0.5 font-medium">
                            Burst pipes, roof leaks & power outages
                          </p>
                        </div>
                      </button>

                      {/* Tool 2: Before & After Showcase */}
                      <button
                        type="button"
                        onClick={() => setShowGlobalBeforeAfterModal(true)}
                        className="p-3 rounded-2xl bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 hover:border-cyan-300 text-left transition shadow-3xs cursor-pointer group flex flex-col justify-between"
                        id="command-strip-before-after-btn"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs">📸</span>
                          <span className="text-[9px] font-black uppercase tracking-wider text-cyan-800 bg-cyan-200/60 px-1.5 py-0.5 rounded-md">
                            Interactive
                          </span>
                        </div>
                        <div className="mt-2">
                          <h4 className="font-display font-black text-xs text-cyan-950 group-hover:text-cyan-700 transition">
                            Before & After Gallery
                          </h4>
                          <p className="text-[10px] text-cyan-800/80 leading-tight mt-0.5 font-medium">
                            Compare verified transformations with sliders
                          </p>
                        </div>
                      </button>

                      {/* Tool 3: Invoicing & Estimates */}
                      <button
                        type="button"
                        onClick={() => setShowGlobalInvoiceModal(true)}
                        className="p-3 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200 hover:border-amber-300 text-left transition shadow-3xs cursor-pointer group flex flex-col justify-between"
                        id="command-strip-invoice-generator-btn"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs">📋</span>
                          <span className="text-[9px] font-black uppercase tracking-wider text-amber-800 bg-amber-200/60 px-1.5 py-0.5 rounded-md">
                            PDF Ready
                          </span>
                        </div>
                        <div className="mt-2">
                          <h4 className="font-display font-black text-xs text-amber-950 group-hover:text-amber-700 transition">
                            Invoice & Estimate PDF
                          </h4>
                          <p className="text-[10px] text-amber-800/80 leading-tight mt-0.5 font-medium">
                            Branded itemized bids with digital sign-off
                          </p>
                        </div>
                      </button>

                      {/* Tool 4: Material & Permit Calculator */}
                      <button
                        type="button"
                        onClick={() => setShowGlobalPermitModal(true)}
                        className="p-3 rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 hover:border-emerald-300 text-left transition shadow-3xs cursor-pointer group flex flex-col justify-between"
                        id="command-strip-material-permit-btn"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs">🧮</span>
                          <span className="text-[9px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-200/60 px-1.5 py-0.5 rounded-md">
                            City Guide
                          </span>
                        </div>
                        <div className="mt-2">
                          <h4 className="font-display font-black text-xs text-emerald-950 group-hover:text-emerald-700 transition">
                            Material & Permits
                          </h4>
                          <p className="text-[10px] text-emerald-800/80 leading-tight mt-0.5 font-medium">
                            Municipal codes & wholesale cost calculator
                          </p>
                        </div>
                      </button>

                      {/* Tool 5: Subcontractor Crew Board */}
                      <button
                        type="button"
                        onClick={() => setShowGlobalCrewBoardModal(true)}
                        className="p-3 rounded-2xl bg-slate-900 hover:bg-zinc-800 border border-zinc-700 text-white text-left transition shadow-3xs cursor-pointer group flex flex-col justify-between"
                        id="command-strip-crew-board-btn"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs">👷</span>
                          <span className="text-[9px] font-black uppercase tracking-wider text-amber-400 bg-amber-400/20 px-1.5 py-0.5 rounded-md">
                            B2B Trades
                          </span>
                        </div>
                        <div className="mt-2">
                          <h4 className="font-display font-black text-xs text-white group-hover:text-amber-400 transition">
                            Sub Crew Board
                          </h4>
                          <p className="text-[10px] text-zinc-300 leading-tight mt-0.5 font-medium">
                            Hire specialized crews & trade day-labor
                          </p>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Instant Home Repair Cost Estimator Widget */}
                  <div className="relative">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-black uppercase text-amber-700 tracking-wider flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 text-amber-600" /> Fast Quote & 1-Click Estimator Engine
                      </span>
                    </div>
                    <InstantRepairPricingWidget
                      onAutoCreateJob={(preset) => {
                        setInitialProjectFormData(preset);
                        if (!currentUser) {
                          setShowAuthModal(true);
                        } else {
                          setShowProjectModal(true);
                        }
                      }}
                      onOpenAppStoreModal={() => setShowAppStoreModal(true)}
                    />
                  </div>
                </div>
              )}

              {/* FOCUS MODE: TRENDS & DEMAND (ACTIVE TRADES INSIGHTS) */}
              {(homeFocusMode === "trends" || homeFocusMode === "all") && (
                <div className="animate-in fade-in duration-200">
                  <ActiveTradesInsights
                    projects={projects}
                    bids={bids}
                    contractors={contractors}
                    activeCityName={currentCityName}
                    activeCityData={activeCityData}
                    radiusLimit={radiusLimit}
                    currentUser={currentUser}
                    onSelectTradeFilter={(trade) => {
                      setSelectedTradeFilter(trade);
                      setHomeFocusMode("feed");
                      const radarEl = document.getElementById("bid-opportunity-radar-root");
                      if (radarEl) {
                        radarEl.scrollIntoView({ behavior: "smooth", block: "start" });
                      }
                    }}
                    onPostProjectInTrade={(trade) => {
                      setInitialProjectFormData({
                        title: `${trade} Needed`,
                        description: `Looking for experienced, licensed ${trade} specialist in ${currentCityName}. Please review job requirements and submit itemized bid proposal.`,
                        budget: 450,
                      });
                      if (!currentUser) {
                        setShowAuthModal(true);
                      } else {
                        setShowProjectModal(true);
                      }
                    }}
                    onOpenContractorProModal={() => {
                      setMonetizationModalState({
                        isOpen: true,
                        kind: "contractor_pro",
                        targetProject: null,
                      });
                    }}
                  />
                </div>
              )}

              {/* FOCUS MODE: PRO EARNINGS & MONETIZATION ACCELERATOR */}
              {(homeFocusMode === "pro_earnings" || homeFocusMode === "all") && (
                <div className="space-y-4 bg-gradient-to-br from-zinc-900 via-slate-900 to-zinc-950 border border-amber-500/30 rounded-3xl p-5 text-white shadow-xl animate-in fade-in duration-200">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="p-1 rounded-lg bg-amber-500 text-slate-950">
                          <Crown className="w-4 h-4" />
                        </span>
                        <h3 className="font-display font-black text-base text-white">
                          Contractor & Homeowner Revenue Accelerator
                        </h3>
                      </div>
                      <p className="text-xs text-zinc-400 mt-1">
                        High-speed lead monetization, 0% commission unlocks, and urgent repair broadcasts.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab("monetize")}
                      className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition cursor-pointer self-start sm:self-auto shrink-0 shadow-sm"
                    >
                      Open Full Earnings Suite →
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {/* Card 1: Contractor Pro */}
                    <div className="bg-white border-2 border-amber-300 rounded-2xl p-4 flex flex-col justify-between space-y-3 shadow-xs hover:shadow-md transition">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-amber-500 text-white shadow-2xs">
                            PRO TIER
                          </span>
                          <span className="text-base font-black font-mono text-amber-700">$29.99/mo</span>
                        </div>
                        <h4 className="font-display font-extrabold text-sm text-zinc-900 mt-2">
                          Contractor Pro Tier
                        </h4>
                        <p className="text-[11px] text-zinc-600 leading-tight mt-1">
                          15-min early notifications, verified gold badge & #1 city ranking.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setMonetizationModalState({
                            isOpen: true,
                            kind: "contractor_pro",
                            targetProject: null,
                          });
                        }}
                        className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs transition cursor-pointer shadow-xs active:scale-95"
                      >
                        Activate Pro Pass
                      </button>
                    </div>

                    {/* Card 2: Direct Lead Unlock */}
                    <div className="bg-white border-2 border-blue-200 rounded-2xl p-4 flex flex-col justify-between space-y-3 shadow-xs hover:shadow-md transition">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-blue-600 text-white shadow-2xs">
                            INSTANT CALL
                          </span>
                          <span className="text-base font-black font-mono text-blue-700">$15.00</span>
                        </div>
                        <h4 className="font-display font-extrabold text-sm text-zinc-900 mt-2">
                          Direct Lead Unlock
                        </h4>
                        <p className="text-[11px] text-zinc-600 leading-tight mt-1">
                          Reveal unmasked homeowner phone & email immediately to close fast.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setMonetizationModalState({
                            isOpen: true,
                            kind: "lead_unlock",
                            targetProject: filteredProjects[0] || null,
                          });
                        }}
                        className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs transition cursor-pointer shadow-xs active:scale-95"
                      >
                        Unlock Direct Lead ($15)
                      </button>
                    </div>

                    {/* Card 3: 15-Min Rush Dispatch */}
                    <div className="bg-white border-2 border-rose-200 rounded-2xl p-4 flex flex-col justify-between space-y-3 shadow-xs hover:shadow-md transition">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-rose-600 text-white shadow-2xs">
                            EMERGENCY
                          </span>
                          <span className="text-base font-black font-mono text-rose-700">$25.00</span>
                        </div>
                        <h4 className="font-display font-extrabold text-sm text-zinc-900 mt-2">
                          15-Min Rush Siren
                        </h4>
                        <p className="text-[11px] text-zinc-600 leading-tight mt-1">
                          SMS blast 20+ nearby licensed pros for guaranteed urgent repair response.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setMonetizationModalState({
                            isOpen: true,
                            kind: "rush_dispatch",
                            targetProject: null,
                          });
                        }}
                        className="w-full py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs transition cursor-pointer shadow-xs active:scale-95"
                      >
                        Launch Urgent Rush ($25)
                      </button>
                    </div>

                    {/* Card 4: Featured Project Boost */}
                    <div className="bg-white border-2 border-amber-300 rounded-2xl p-4 flex flex-col justify-between space-y-3 shadow-xs hover:shadow-md transition">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-amber-500 text-white shadow-2xs">
                            3X VIEWS
                          </span>
                          <span className="text-base font-black font-mono text-amber-700">$9.99</span>
                        </div>
                        <h4 className="font-display font-extrabold text-sm text-zinc-900 mt-2">
                          Featured 3x Boost
                        </h4>
                        <p className="text-[11px] text-zinc-600 leading-tight mt-1">
                          Pin job to #1 top position with gold border for maximum contractor bids.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setMonetizationModalState({
                            isOpen: true,
                            kind: "project_boost",
                            targetProject: filteredProjects[0] || null,
                          });
                        }}
                        className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-black text-xs transition cursor-pointer shadow-xs active:scale-95"
                      >
                        Boost Top Listing ($9.99)
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* FOCUS MODE: LIVE FEED (PRIMARY JOBS FORUM) */}
              {(homeFocusMode === "feed" || homeFocusMode === "all") && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  {/* Bright & Cheerful Contractor Pro Booster Bar */}
                  <div className="bg-gradient-to-r from-amber-100 via-orange-100 to-amber-100 border-2 border-amber-300 rounded-2xl p-4 text-amber-950 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3.5">
                    <div className="flex items-center gap-3 w-full sm:w-auto">
                      <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-black shrink-0 shadow-xs">
                        <Crown className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-black uppercase bg-amber-500 text-white px-2 py-0.2 rounded-full">
                            PRO CONTRACTOR NETWORK
                          </span>
                          <span className="text-xs font-black text-amber-900">
                            Get 15-Minute Early Job Alerts & #1 Verified Search Placement
                          </span>
                        </div>
                        <p className="text-[11px] text-amber-800/90 mt-0.5">
                          Pro Contractors win an average of $3,400+ more monthly projects with zero contact unlock fees.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0">
                      <button
                        onClick={() => {
                          setMonetizationModalState({
                            isOpen: true,
                            kind: "contractor_pro",
                            targetProject: null,
                          });
                        }}
                        className="w-full sm:w-auto bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-black text-xs px-4 py-2.5 rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                        id="projects-top-pro-upgrade-btn"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>Go Pro ($29.99/mo)</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Bid Opportunity Radar & Layout Switcher */}
                  <BidOpportunityRadar
                    projects={projects}
                    bids={bids}
                    filteredCount={filteredProjects.length}
                    quickFilterMode={quickFilterMode}
                    onChangeQuickFilter={setQuickFilterMode}
                    selectedTradeFilter={selectedTradeFilter}
                    onChangeTradeFilter={setSelectedTradeFilter}
                    sortBy={sortBy}
                    onChangeSortBy={setSortBy}
                    searchTerm={searchTerm}
                    onChangeSearchTerm={setSearchTerm}
                    layoutMode={jobsLayoutMode}
                    onChangeLayoutMode={setJobsLayoutMode}
                    availableTrades={TRADE_OPTIONS}
                    favoritesCount={favoriteProjectIds.length}
                  />

                  {mapFilterProjectIds && mapFilterProjectIds.length > 0 && (
                    <div
                      className="bg-amber-50 border border-amber-300 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs animate-in fade-in duration-150"
                      id="active-map-project-filter-banner"
                    >
                      <div className="flex items-center gap-2 text-xs text-amber-950 font-bold">
                        <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>
                          Filtered by Map Marker:{" "}
                          <strong className="font-black">{mapFilterProjectLabel || `${mapFilterProjectIds.length} Selected Project(s)`}</strong>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setMapFilterProjectIds(null);
                          setMapFilterProjectLabel(null);
                        }}
                        className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white text-[11px] font-black rounded-xl transition cursor-pointer"
                      >
                        Clear Map Filter (Show All)
                      </button>
                    </div>
                  )}

                  {/* View Router (Calendar / Table / Grid / Empty) */}
                  {jobsLayoutMode === "calendar" ? (
                    <ProjectCalendarView
                      projects={filteredProjects}
                      bids={bids}
                      currentUser={currentUser}
                      onSelectProject={(projectId) => {
                        setSelectedMapProjectId(projectId);
                      }}
                      onUpdateProjectCompletionDate={handleUpdateProjectCompletionDate}
                    />
                  ) : jobsLayoutMode === "table" ? (
                    <ProjectOpportunityTable
                      projects={filteredProjects}
                      bids={bids}
                      currentUser={currentUser}
                      currentCityName={currentCityName}
                      onPlaceBid={(projectId, amount, msg) => handlePlaceBid(projectId, amount, msg)}
                      onViewOnMap={(projectId) => {
                        setSelectedMapProjectId(projectId);
                        setShowMapsDirectory(true);
                      }}
                      onStartChat={handleStartChat}
                      onOpenMonetizationModal={(kind, targetProject) => setMonetizationModalState({ isOpen: true, kind, targetProject: targetProject || null })}
                    />
                  ) : filteredProjects.length === 0 ? (
                    quickFilterMode === "favorites" ? (
                      <div className="bg-white border border-rose-100 rounded-3xl p-12 text-center max-w-xl mx-auto space-y-4 shadow-xs">
                        <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-500 flex items-center justify-center mx-auto shadow-2xs">
                          <Heart className="w-7 h-7 fill-rose-500 text-rose-500" />
                        </div>
                        <div>
                          <h3 className="font-display font-black text-zinc-900 text-lg">No Saved Favorite Projects Yet</h3>
                          <p className="text-zinc-500 text-xs leading-relaxed max-w-md mx-auto mt-1">
                            Click the <strong>Heart icon (❤️)</strong> on any project card in the active job opportunities feed to bookmark it in your browser storage for instant quick access.
                          </p>
                        </div>
                        <div className="flex items-center justify-center gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => setQuickFilterMode("all")}
                            className="text-xs font-bold text-slate-900 bg-amber-400 hover:bg-amber-300 border border-amber-500/30 rounded-xl px-5 py-2.5 transition shadow-xs cursor-pointer active:scale-95"
                          >
                            Browse All Active Opportunities
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center max-w-xl mx-auto space-y-4 shadow-xs">
                        <span className="text-4xl">🔎</span>
                        <h3 className="font-display font-bold text-zinc-900 text-lg">No job opportunities match this filter</h3>
                        <p className="text-zinc-500 text-xs leading-relaxed">
                          Try expanding your radius past {radiusLimit} miles, switching your trade category, or clearing active filters to see all available local jobs.
                        </p>
                        <div className="flex items-center justify-center gap-2 pt-2">
                          <button
                            onClick={() => {
                              setQuickFilterMode("all");
                              setSelectedTradeFilter("");
                              setSearchTerm("");
                              setRadiusLimit(120);
                            }}
                            className="text-xs font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-xl px-4 py-2.5 transition cursor-pointer"
                          >
                            Reset All Filters & Maximize Radius (120 mi)
                          </button>
                        </div>
                      </div>
                    )
                  ) : (
                    <div className={jobsLayoutMode === "grid" ? "grid grid-cols-1 md:grid-cols-2 gap-4" : "grid grid-cols-1 gap-4"}>
                      {filteredProjects.map((project, index) => {
                        const dist = projectDistanceMap.get(project.id) ?? 0;
                        const projectBids = bidsByProjectId.get(project.id) || EMPTY_BIDS;

                        return (
                          <React.Fragment key={project.id}>
                            <ProjectCard
                              project={project}
                              bids={projectBids}
                              currentUser={currentUser}
                              currentCityName={currentCityName}
                              distanceToProject={dist}
                              isFavorite={favoriteProjectIds.includes(project.id)}
                              onToggleFavorite={handleToggleFavoriteProject}
                              onPlaceBid={(amount, msg) => handlePlaceBid(project.id, amount, msg)}
                              onAgreeToProject={() => handleAgreeToProject(project.id)}
                              onAcceptBid={(bidId) => handleAcceptBid(project.id, bidId)}
                              onCompleteProject={() => handleCompleteProject(project.id)}
                              onStartChat={handleStartChat}
                              onCounterBid={handleCounterBid}
                              onContractorAcceptCounter={handleContractorAcceptCounter}
                              onContractorDeclineCounter={handleContractorDeclineCounter}
                              onContractorCounter={handleContractorCounter}
                              onViewOnMap={(projectId) => { setSelectedMapProjectId(projectId); setShowMapsDirectory(true); }}
                              onSimulateContractorBid={handleSimulateContractorBid}
                              onUpdateProjectImages={handleUpdateProjectImages}
                              onUpdateMilestones={handleUpdateMilestones}
                              onOpenMonetizationModal={(kind, targetProject) => setMonetizationModalState({ isOpen: true, kind, targetProject: targetProject || null })}
                            />
                            {/* Inline Homepage Advertisement Card */}
                            {index === 1 && (
                              <div className={jobsLayoutMode === "grid" ? "col-span-1 md:col-span-2" : ""}>
                                <HomepageAdvertisementBanner
                                  variant="inline_card"
                                  onOpenAdvertiseModal={() => setShowAdvertiseModal(true)}
                                  customAds={customAds}
                                />
                              </div>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* FOCUS MODE: MAP VIEW */}
              {homeFocusMode === "map" && (
                <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-4 text-center animate-in fade-in duration-200">
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                    <Compass className="w-6 h-6 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="font-display font-black text-lg text-zinc-900">
                      Interactive Central Map Directory
                    </h3>
                    <p className="text-xs text-zinc-500 max-w-md mx-auto mt-1">
                      Explore all active local vacancies and licensed contractor headquarters across {currentCityName} within {radiusLimit} miles.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMapProjectId(null);
                      setShowMapsDirectory(true);
                    }}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-display font-black text-xs rounded-2xl transition shadow-md inline-flex items-center gap-2 cursor-pointer active:scale-95"
                  >
                    <Compass className="w-4 h-4 text-amber-300" />
                    <span>Launch Fullscreen Google Maps Directory</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === "contractors" && (
            <div className="space-y-6">
              {/* Pro Upgrade & Verified Contractor CTA */}
              <div className="bg-gradient-to-r from-zinc-950 via-slate-900 to-zinc-950 border border-amber-500/30 rounded-2xl p-4 text-white shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-black shrink-0">
                    <Crown className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-white">Are you a Licensed Trade Professional?</span>
                      <span className="bg-amber-500 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full uppercase">
                        Pro Tier
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Join the Top 1% of Contractors. Receive instant SMS lead dispatch, #1 profile ranking, and verified gold badges.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowContractorProModal(true)}
                  className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs px-4 py-2.5 rounded-xl shadow-md transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap active:scale-95"
                  id="contractors-tab-upgrade-pro-btn"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Boost Profile ($29.99/mo)</span>
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center bg-zinc-100/50 p-3 rounded-xl border border-zinc-200/50">
                <h2 className="font-display font-extrabold text-lg text-zinc-900 px-2 shrink-0">
                  Registered Specialized Contractors
                </h2>
                <div className="flex flex-wrap gap-2.5 items-center w-full sm:w-auto">
                  <div className="flex gap-2 items-center">
                    <span className="text-xs text-zinc-500 font-semibold shrink-0">Specialty trade:</span>
                    <select
                      value={selectedTradeFilter}
                      onChange={(e) => setSelectedTradeFilter(e.target.value)}
                      className="bg-white border border-zinc-200 text-xs px-2.5 py-1.5 rounded-lg font-semibold focus:outline-hidden"
                    >
                      <option value="">All Trade Specialties</option>
                      {TRADE_OPTIONS.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex gap-2 items-center">
                    <span className="text-xs text-zinc-500 font-semibold shrink-0">Sort by:</span>
                    <select
                      value={contractorSortBy}
                      onChange={(e) => setContractorSortBy(e.target.value as typeof contractorSortBy)}
                      className="bg-white border border-zinc-200 text-xs px-2.5 py-1.5 rounded-lg font-semibold focus:outline-hidden"
                      id="contractor-sort-select"
                    >
                      <option value="skill_score">Highest Trade Skill</option>
                      <option value="completed_jobs">Most Completed Jobs</option>
                      <option value="highest_rated">Highest Rated</option>
                      <option value="availability">Available Now First</option>
                    </select>
                  </div>

                  {/* Available Now Filter Toggle */}
                  <label className="inline-flex items-center gap-1.5 cursor-pointer bg-white px-2.5 py-1.5 rounded-lg border border-zinc-200 hover:bg-zinc-50 select-none shrink-0" id="filter-available-now-wrapper">
                    <input
                      type="checkbox"
                      checked={availableOnlyFilter}
                      onChange={(e) => setAvailableOnlyFilter(e.target.checked)}
                      className="w-3.5 h-3.5 rounded text-emerald-600 focus:ring-emerald-550 border-zinc-300 accent-emerald-600 cursor-pointer"
                    />
                    <span className="text-xs text-zinc-700 font-bold">
                      Only Available Now
                    </span>
                  </label>

                  {compareContractorIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowCompareModal(true)}
                      className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
                      id="open-contractor-compare-toolbar-btn"
                    >
                      <Scale className="w-3.5 h-3.5" />
                      <span>Compare ({compareContractorIds.length}/3)</span>
                    </button>
                  )}
                </div>
              </div>

              {mapFilterContractorIds && mapFilterContractorIds.length > 0 && (
                <div
                  className="bg-rose-50 border border-rose-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs animate-in fade-in duration-150"
                  id="active-map-contractor-filter-banner"
                >
                  <div className="flex items-center gap-2 text-xs text-rose-950 font-bold">
                    <MapPin className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>
                      Filtered by Map Marker:{" "}
                      <strong className="font-black">{mapFilterContractorLabel || `${mapFilterContractorIds.length} Selected Contractor(s)`}</strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMapFilterContractorIds(null);
                      setMapFilterContractorLabel(null);
                    }}
                    className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white text-[11px] font-black rounded-xl transition cursor-pointer"
                  >
                    Clear Map Filter (Show All)
                  </button>
                </div>
              )}

              {filteredContractors.length === 0 ? (
                <p className="text-xs text-zinc-400 italic text-center">No contractors match the current select specialty filters.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredContractors.map((con, idx) => (
                    <ContractorProfileCard
                      key={`${con.id}-${idx}`}
                      contractor={con}
                      currentUser={currentUser}
                      onAddReview={handleAddReview}
                      onToggleAvailability={handleToggleContractorAvailability}
                      onStartChat={handleStartChat}
                      onUpdatePortfolio={handleUpdateContractorPortfolio}
                      isSelectedForCompare={compareContractorIds.includes(con.id)}
                      onToggleCompare={handleToggleCompareContractor}
                      compareDisabled={compareContractorIds.length >= 3}
                    />
                  ))}
                </div>
              )}

              {comparedContractors.length > 0 && (
                <div
                  className="sticky bottom-16 md:bottom-4 z-30 mx-auto max-w-2xl bg-zinc-900 text-white rounded-2xl px-4 py-3 shadow-xl border border-zinc-800 flex items-center justify-between gap-4"
                  id="contractor-compare-bar"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold tabular-nums">
                      {comparedContractors.length} of 3 pros selected to compare
                    </p>
                    <p className="text-[11px] text-zinc-400 truncate">
                      {comparedContractors.map((c) => c.fullName).join(" · ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setCompareContractorIds([])}
                      className="px-3 py-1.5 text-xs font-semibold text-zinc-300 hover:text-white rounded-xl transition cursor-pointer"
                    >
                      Clear
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCompareModal(true)}
                      className="px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap"
                    >
                      Compare Side by Side
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "rebates" && (
            <div className="space-y-6">
              <MaterialPartnerRebateHub
                currentUser={currentUser}
                currentCityName={currentCityName}
                onSelectMaterialOffer={(offer) => {
                  alert(`✨ Offer Activated: ${offer.title} at ${offer.merchant}! Direct discount & rebate application ready.`);
                }}
              />
            </div>
          )}

          {activeTab === "my_dashboard" && (
            <div className="space-y-8">
              {!currentUser ? (
                <div className="bg-white border border-zinc-200 rounded-3xl p-12 text-center max-w-lg mx-auto space-y-4">
                  <HardHat className="w-12 h-12 mx-auto text-amber-500" />
                  <h3 className="font-display font-bold text-lg text-zinc-900">Sign Up / Authenticate Console</h3>
                  <p className="text-zinc-500 text-xs leading-relaxed">
                    You must sign in or register to manage your listings. Contractors can place bids and review transactions; customer homeowners can place free project requests.
                  </p>
                  <button
                    onClick={() => setShowAuthModal(true)}
                    className="bg-amber-600 hover:bg-amber-700 text-white font-bold p-3 px-6 rounded-xl text-xs transition shadow-sm"
                  >
                    Log In or Sign Up Now
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="bg-white border border-zinc-200 rounded-2xl p-6 shadow-xs relative overflow-hidden">
                    <div className="flex items-center gap-2.5 flex-wrap mb-1">
                      <h2 className="text-xl font-bold font-display text-zinc-900">
                        Welcome Back, {currentUser.fullName}!
                      </h2>
                      {(currentUser.sharedWithFriend || currentUser.id === "cust-1" || currentUser.id === "cont-1") && (
                        <span className="inline-flex items-center gap-1 bg-gradient-to-r from-amber-500 to-amber-600 text-white text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-3xs border border-amber-400/30" title="Top Connector Badge: Earned by referring friends and expanding our trade network!">
                          🌟 Top Connector
                        </span>
                      )}
                    </div>
                    <p className="text-zinc-505 text-xs">
                      Logged in as a <span className="font-bold text-amber-700 uppercase tracking-wider">{currentUser.role === "customer" ? "Homeowner Customer" : "Professional Contractor"}</span>
                    </p>
                    <div className="mt-4 flex flex-col md:flex-row md:items-center justify-between gap-4 pt-4 border-t border-zinc-100">
                      <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-zinc-650">
                        <p>📧 Email: <span className="text-zinc-900">{currentUser.email}</span></p>
                        <p>📞 Phone: <span className="text-zinc-900">{currentUser.phone}</span></p>
                        <p>📍 Location: <span className="text-zinc-900">{currentUser.address}, {currentUser.city}, {currentUser.zipCode}</span></p>
                      </div>
                      
                      <button
                        onClick={() => setActiveTab("stripe_hub")}
                        className="bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-950 font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 transition duration-150 self-start md:self-center shrink-0"
                        id="dashboard-open-stripe-btn"
                      >
                        💳 Stripe Banking Center
                      </button>
                    </div>

                    {currentUser.role === "contractor" && (
                      <div className="mt-5 pt-4 border-t border-zinc-150 flex items-center justify-between gap-4 flex-wrap bg-emerald-50/25 p-4 rounded-xl border border-emerald-100/70" id="contractor-dashboard-availability-banner">
                        <div className="space-y-0.5">
                          <span className="text-xs font-bold text-zinc-800 flex items-center gap-1.5">
                            Availability Indicator: 
                            {currentUser.availableNow ? (
                              <span className="inline-flex items-center gap-1.5 text-[11px] bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full border border-emerald-250">
                                <span className="relative flex h-1.5 w-1.5">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                                </span>
                                Available Now
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-[11px] bg-zinc-100 text-zinc-500 font-medium px-2.5 py-0.5 rounded-full border border-zinc-250">
                                Busy / Offline
                              </span>
                            )}
                          </span>
                          <p className="text-[10px] text-zinc-500">
                            Homeowners will see your active status indicator and your profile will rank at the very top of results.
                          </p>
                        </div>
                        <button
                          onClick={() => handleToggleContractorAvailability(currentUser.id)}
                          className={`text-xs font-bold px-4 py-2 rounded-xl border transition shadow-xs ${
                            currentUser.availableNow
                              ? "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 border-zinc-300"
                              : "bg-emerald-600 text-white hover:bg-emerald-700 border-emerald-600"
                          }`}
                        >
                          {currentUser.availableNow ? "Mark as Busy / Offline" : "Go 'Available Now'"}
                        </button>
                      </div>
                    )}

                    {currentUser.role === "customer" && (
                      <div className="mt-5 pt-4 border-t border-zinc-150 flex items-center justify-between gap-4 flex-wrap bg-amber-50/20 p-4 rounded-xl border border-amber-100/75" id="customer-dashboard-notifications-banner">
                        <div className="space-y-0.5">
                          <span className="text-xs font-bold text-zinc-800 flex items-center gap-1.5">
                            🔔 Real-Time Push Alerts: 
                            {currentUser.pushNotificationsEnabled !== false ? (
                              <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full border border-emerald-250">
                                Active & Enabled
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] bg-zinc-100 text-zinc-500 font-medium px-2.5 py-0.5 rounded-full border border-zinc-250">
                                Muted / Disabled
                              </span>
                            )}
                          </span>
                          <p className="text-[10px] text-zinc-500">
                            Receive real-time floating push banners and high-fidelity chimes when contractors place new bids on your active workspace requests.
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            const isCurrentlyEnabled = currentUser.pushNotificationsEnabled !== false;
                            const updated = { ...currentUser, pushNotificationsEnabled: !isCurrentlyEnabled };
                            setCurrentUser(updated);
                            
                            if (!isCurrentlyEnabled && "Notification" in window) {
                              Notification.requestPermission().then((perm) => {
                                if (perm === "granted") {
                                  alert("🔔 Browser-level notifications enabled! You will now receive alerts.");
                                } else {
                                  alert("🔔 Notifications enabled! (In-app sliding push-banners will show, browser native is blocked.)");
                                }
                              });
                            } else {
                              alert(`Real-time push alerts turned ${!isCurrentlyEnabled ? "ON" : "OFF"}.`);
                            }
                          }}
                          className={`text-xs font-bold px-4 py-2 rounded-xl border transition shadow-xs cursor-pointer ${
                            currentUser.pushNotificationsEnabled !== false
                              ? "bg-zinc-100 text-zinc-750 hover:bg-zinc-200 border-zinc-300"
                              : "bg-amber-600 text-white hover:bg-amber-700 border-amber-600"
                          }`}
                        >
                          {currentUser.pushNotificationsEnabled !== false ? "Mute Push Alerts" : "Enable Push Alerts"}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* PLATFORM LAUNCH SPECIAL REFERRAL WIDGET */}
                  <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/30 rounded-2xl p-5 shadow-xs relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-5" id="referral-launch-promo-card">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-amber-400 opacity-5 rounded-full blur-2xl pointer-events-none"></div>
                    <div className="space-y-1.5 flex-1 p-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm">🎁</span>
                        <h3 className="text-xs font-black text-amber-800 uppercase tracking-widest font-mono">Give $25, Get $25 • Neighbor Referral Program</h3>
                        <span className="bg-amber-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider animate-pulse">Active Special</span>
                      </div>
                      
                      <h4 className="text-sm font-black text-zinc-900 font-display">
                        {currentUser.role === "customer" 
                          ? "Offer $25.00 Referral Credit to Neighbors & Friends!" 
                          : "Invite Contractors: 1st Month Free & Full Pro Access!"
                        }
                      </h4>
                      <p className="text-xs text-zinc-650 max-w-2xl leading-normal">
                        {currentUser.role === "customer"
                          ? "Give $25, Get $25! When you share your invite link with a neighbor, you both receive a $25.00 credit toward your next home improvement contract, plus your customer acceptance fee ($7.99) is completely waived on your first project!"
                          : "Help grow the trade network! Invite fellow trade specialists. Once shared, your professional premium monthly subscription ($29.99/mo value) instantly drops to $0.00 for your first month."
                        }
                      </p>

                      {currentUser.sharedWithFriend && (
                        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 rounded-full py-1 px-3 border border-emerald-200 mt-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 animate-bounce" />
                          <span>Promo Status: Active & Applied! ({currentUser.role === 'customer' ? '$25 Neighbor Credit Applied + Acceptance Fee Waived!' : 'First Month $29.99 Subscription is $0.00!'})</span>
                        </div>
                      )}
                    </div>

                    <div className="shrink-0 space-y-2 w-full md:w-auto self-end md:self-center">
                      <button
                        onClick={handleShareWithFriend}
                        className="bg-amber-600 hover:bg-amber-700 text-white font-black text-xs px-5 py-2.5 rounded-xl transition duration-150 flex items-center justify-center gap-2 shadow-sm w-full md:w-auto"
                        id="share-invite-btn"
                      >
                        <span>🔗</span> {currentUser.sharedWithFriend ? "Invite Another Friend" : "Share with a Friend"}
                      </button>
                      <p className="text-[10px] text-zinc-400 text-center md:text-right font-medium">Invite Link: <span className="font-mono bg-zinc-100 text-zinc-800 px-1 py-0.5 rounded">{currentUser.username || 'user'}?promo=free</span></p>
                    </div>
                  </div>

                  {/* Top Connector Leaderboard Widget */}
                  <div className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-xs space-y-4" id="top-connector-leaderboard">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-150 pb-3">
                      <div className="flex items-center gap-2">
                        <span className="text-base">🏆</span>
                        <div>
                          <h3 className="font-display font-bold text-sm text-zinc-900 uppercase tracking-wider">Top Connectors Leaderboard</h3>
                          <p className="text-[11px] text-zinc-500">Top 5 community members who referred the most friends to the platform</p>
                        </div>
                      </div>
                      <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider self-start sm:self-center">
                        🌟 Badge Reward Active
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                      {[
                        { rank: 1, name: "Marcus Vance", role: "Contractor", referrals: 18, isCurrentUser: false },
                        { rank: 2, name: "Elena Rostova", role: "Homeowner", referrals: 14, isCurrentUser: false },
                        { rank: 3, name: currentUser.fullName, role: currentUser.role === "customer" ? "Homeowner" : "Contractor", referrals: currentUser.sharedWithFriend ? 12 : 9, isCurrentUser: true },
                        { rank: 4, name: "Dave 'The Wrench' Miller", role: "Contractor", referrals: 8, isCurrentUser: false },
                        { rank: 5, name: "Sarah Jenkins", role: "Homeowner", referrals: 6, isCurrentUser: false },
                      ].sort((a, b) => b.referrals - a.referrals).map((user, idx) => (
                        <div key={user.name} className={`p-3 rounded-xl border flex flex-col justify-between gap-2 transition ${user.isCurrentUser ? "bg-amber-50/60 border-amber-300 ring-1 ring-amber-400/50" : "bg-zinc-50/50 border-zinc-200 hover:border-zinc-300"}`}>
                          <div className="flex items-start justify-between gap-1">
                            <span className={`text-xs font-black px-2 py-0.5 rounded-md ${idx === 0 ? "bg-amber-500 text-white shadow-3xs" : idx === 1 ? "bg-zinc-300 text-zinc-800" : idx === 2 ? "bg-amber-700/80 text-white" : "bg-zinc-200 text-zinc-700"}`}>
                              #{idx + 1}
                            </span>
                            <span className="inline-flex items-center gap-0.5 bg-gradient-to-r from-amber-500 to-amber-600 text-white text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full shadow-3xs" title="Top Connector Badge">
                              🌟 Top Connector
                            </span>
                          </div>
                          <div>
                            <p className="text-xs font-bold text-zinc-900 truncate flex items-center gap-1">
                              {user.name}
                              {user.isCurrentUser && <span className="text-[9px] bg-amber-200 text-amber-900 px-1 py-0.5 rounded font-bold">YOU</span>}
                            </p>
                            <p className="text-[10px] text-zinc-500">{user.role}</p>
                          </div>
                          <div className="pt-2 border-t border-zinc-200/60 flex items-center justify-between text-[11px] font-bold text-zinc-700">
                            <span>Referrals:</span>
                            <span className="text-amber-700 bg-amber-100/80 px-2 py-0.5 rounded-md font-mono">{user.referrals}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Summary Stats Widget */}
                  <DashboardStats currentUser={currentUser} projects={projects} bids={bids} />

                  {currentUser.role === "customer" && (
                    <div className="space-y-6">
                      <div className="bg-zinc-150 p-2.5 rounded-xl">
                        <h3 className="text-sm font-bold text-zinc-800 uppercase tracking-wider px-2">Your Published Vacancies</h3>
                      </div>
                      
                      {projects.filter((p) => p.customerId === currentUser.id).length === 0 ? (
                        <p className="text-xs text-zinc-400 italic">You have not launched any job requests yet. Click "Post New Project" in the banner to launch a request!</p>
                      ) : (
                        <div className="grid grid-cols-1 gap-6">
                          {projects
                            .filter((p) => p.customerId === currentUser.id)
                            .map((project) => (
                              <ProjectCard
                                key={project.id}
                                project={project}
                                bids={bidsByProjectId.get(project.id) || EMPTY_BIDS}
                                currentUser={currentUser}
                                isFavorite={favoriteProjectIds.includes(project.id)}
                                onToggleFavorite={handleToggleFavoriteProject}
                                onAgreeToProject={() => handleAgreeToProject(project.id)}
                                onAcceptBid={(bidId) => handleAcceptBid(project.id, bidId)}
                                onCompleteProject={() => handleCompleteProject(project.id)}
                                onStartChat={handleStartChat}
                                onCounterBid={handleCounterBid}
                                onContractorAcceptCounter={handleContractorAcceptCounter}
                                onContractorDeclineCounter={handleContractorDeclineCounter}
                                onContractorCounter={handleCounterBid}
                                onViewOnMap={(projectId) => { setSelectedMapProjectId(projectId); setShowMapsDirectory(true); }}
                                onSimulateContractorBid={handleSimulateContractorBid}
                                onUpdateProjectImages={handleUpdateProjectImages}
                              />
                            ))}
                        </div>
                      )}
                    </div>
                  )}

                  {currentUser.role === "contractor" && (
                    <div className="space-y-6">
                      <div className="bg-zinc-150 p-2.5 rounded-xl">
                        <h3 className="text-sm font-bold text-zinc-800 uppercase tracking-wider px-2">Your Matched Active Work Jobs</h3>
                      </div>

                      {projects.filter((p) => p.acceptedContractorId === currentUser.id).length === 0 ? (
                        <p className="text-xs text-zinc-400 italic">You do not have any accepted matching jobs currently. Head to the main "Active Projects Forum Board" and place custom bids on open requests!</p>
                      ) : (
                        <div className="grid grid-cols-1 gap-6">
                          {projects
                            .filter((p) => p.acceptedContractorId === currentUser.id)
                            .map((project) => (
                              <ProjectCard
                                key={project.id}
                                project={project}
                                bids={bidsByProjectId.get(project.id) || EMPTY_BIDS}
                                currentUser={currentUser}
                                isFavorite={favoriteProjectIds.includes(project.id)}
                                onToggleFavorite={handleToggleFavoriteProject}
                                onAgreeToProject={() => handleAgreeToProject(project.id)}
                                onCompleteProject={() => handleCompleteProject(project.id)}
                                onStartChat={handleStartChat}
                                onCounterBid={handleCounterBid}
                                onContractorAcceptCounter={handleContractorAcceptCounter}
                                onContractorDeclineCounter={handleContractorDeclineCounter}
                                onContractorCounter={handleContractorCounter}
                                onViewOnMap={(projectId) => { setSelectedMapProjectId(projectId); setShowMapsDirectory(true); }}
                                onUpdateProjectImages={handleUpdateProjectImages}
                              />
                            ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === "stripe_hub" && (
            <StripeHub
              currentUser={currentUser}
              onAlert={(msg) => showToast(msg)}
              projects={projects}
              bids={bids}
              onAddEmailLog={(email, name, subject, body) => {
                setEmailLogs((prev) => [
                  {
                    id: `email-${Math.random().toString(36).substring(2, 11)}`,
                    recipientEmail: email,
                    recipientName: name,
                    subject,
                    body,
                    timestamp: new Date().toISOString(),
                  },
                  ...prev,
                ]);
              }}
            />
          )}

          {activeTab === "outreach" && (currentUser?.role === "owner" || currentUser?.isPlatformOwner || currentUser?.username === "nwiller9185" || currentUser?.email?.toLowerCase().includes("willernicholas")) && (
            <OutreachCampaignsHub
              currentUser={currentUser}
              onAlert={(msg) => showToast(msg)}
              seniorMode={seniorMode}
              setSeniorMode={setSeniorMode}
              onNavigateToAiAgent={() => setActiveTab("ai_agent")}
              onOpenSprintModal={() => setShowSprintModal(true)}
              onSendEmailCampaign={(subject, body) => {
                const newLog: EmailLog = {
                  id: `email-campaign-${Math.random().toString(36).substring(2, 9)}`,
                  recipientName: "Community Outreach Campaign List",
                  recipientEmail: "community.outreach@hotspotworkshop.com",
                  subject,
                  body,
                  timestamp: new Date().toISOString(),
                  category: "outreach",
                  senderName: "Outreach & Marketing",
                  senderEmail: "outreach@hotspotworkshop.com",
                  status: "dispatched"
                };
                setEmailLogs((prev) => [newLog, ...prev]);
                alert("✨ Campaign email logged to SMTP Email Simulator!");
              }}
            />
          )}

          {activeTab === "ai_agent" && (currentUser?.role === "owner" || currentUser?.isPlatformOwner || currentUser?.username === "nwiller9185" || currentUser?.email?.toLowerCase().includes("willernicholas")) && (
            <AutonomousAdInstallerAgent
              appUrl={window.location.origin}
              onNavigateToProjects={() => setActiveTab("projects")}
              onNavigateToContractors={() => setActiveTab("contractors")}
            />
          )}

          {activeTab === "owner_suite" && (currentUser?.role === "owner" || currentUser?.isPlatformOwner || currentUser?.username === "nwiller9185" || currentUser?.email?.toLowerCase().includes("willernicholas")) && (
            <OwnerSuite
              currentUser={currentUser}
              projects={projects}
              bids={bids}
              contractorsList={contractors}
              customersList={INITIAL_CUSTOMERS}
              seniorMode={seniorMode}
              setSeniorMode={setSeniorMode}
              onOpenPopulationRecruiter={() => setShowPopulationRecruiterModal(true)}
              onOpenStripeHub={() => setActiveTab("stripe_hub")}
              onOpenMonetizeHub={() => setActiveTab("monetize")}
              onOpenAuthModal={() => setShowAuthModal(true)}
              onOpenEmailLogs={() => setShowEmailTracker(true)}
              onOpenAppStoreModal={() => setShowAppStoreModal(true)}
              onOpenProjectsFeed={() => setActiveTab("projects")}
              onInjectContractor={(con) => {
                setContractors((prev) => [con, ...prev.filter((c) => c.id !== con.id)]);
                showToast(`⚡ Recruited ${con.company || con.fullName} in ${con.city}!`);
              }}
              onInjectProject={(proj) => {
                setProjects((prev) => [proj, ...prev.filter((p) => p.id !== proj.id)]);
                showToast(`🛠️ Discovered $${(proj.budget || 0).toLocaleString()} Homeowner Repair in ${proj.city}!`);
              }}
              onTriggerEmailLog={(log) => {
                setEmailLogs((prev) => [
                  {
                    id: `log-${Date.now()}`,
                    timestamp: new Date().toLocaleTimeString(),
                    recipient: log.recipient,
                    subject: log.subject,
                    body: log.body,
                  },
                  ...prev,
                ]);
                setActivePushNotification({
                  id: `push-${Date.now()}`,
                  title: `System Email Sent: ${log.subject}`,
                  body: `Recipient: ${log.recipient}`,
                });
              }}
              onUpdateProjectStatus={(projectId, newStatus) => {
                setProjects((prev) =>
                  prev.map((p) => (p.id === projectId ? { ...p, status: newStatus } : p))
                );
                if (
                  auth.currentUser &&
                  isVerifiedFirebaseUser() &&
                  firestoreProjectIdsRef.current.has(projectId) &&
                  isPlatformAdminUser()
                ) {
                  updateProjectInFirestore(projectId, { status: newStatus }).catch(() => {});
                }
              }}
            />
          )}

          {activeTab === "monetize" && (
            <MonetizationHub
              currentUser={currentUser}
              projects={projects}
              contractors={contractors}
              onAlert={(msg) => alert(msg)}
              onUpdateProject={(updatedProject) => {
                setProjects((prev) => {
                  const next = prev.map((p) => (p.id === updatedProject.id ? updatedProject : p));
                  try {
                    localStorage.setItem("hsws_projects", JSON.stringify(next));
                  } catch (e) {
                    console.error(e);
                  }
                  return next;
                });
              }}
              onUpdateContractor={(updatedContractor) => {
                setContractors((prev) => {
                  const next = prev.map((c) => (c.id === updatedContractor.id ? updatedContractor : c));
                  try {
                    localStorage.setItem("hsws_contractors", JSON.stringify(next));
                  } catch (e) {
                    console.error(e);
                  }
                  return next;
                });
                if (currentUser && currentUser.id === updatedContractor.id) {
                  setCurrentUser(updatedContractor);
                  try {
                    localStorage.setItem("hsws_currentUser", JSON.stringify(updatedContractor));
                  } catch (e) {
                    console.error(e);
                  }
                }
              }}
              onTriggerEmailLog={(email, name, subject, body) => {
                setEmailLogs((prev) => [
                  {
                    id: `email-${Date.now()}`,
                    recipientEmail: email,
                    recipientName: name,
                    subject,
                    body,
                    timestamp: new Date().toISOString(),
                    category: "outreach",
                    status: "dispatched"
                  },
                  ...prev,
                ]);
              }}
            />
          )}
        </section>
      </main>

      {/* Platform Footer with App Store and Mobile Links */}
      <footer className="bg-zinc-950 text-white border-t border-zinc-800 py-10 px-4 sm:px-6 lg:px-8 mt-12" id="platform-footer">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500 flex items-center justify-center text-slate-950 font-black shadow-sm">
              <Hammer className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display font-black text-base text-white block">
                Hot Spot Workshop
              </span>
              <span className="text-xs text-zinc-400">
                America's Peer-to-Peer Home Improvement & Trade Exchange
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap justify-center">
            {/* Apple App Store Download Badge Button */}
            <button
              type="button"
              onClick={() => setShowAppStoreModal(true)}
              className="bg-zinc-900 hover:bg-zinc-850 border border-zinc-700 text-white px-4 py-2.5 rounded-2xl flex items-center gap-3 transition cursor-pointer shadow-sm active:scale-95"
              id="footer-appstore-badge-btn"
            >
              <Apple className="w-6 h-6 text-white shrink-0" />
              <div className="text-left">
                <span className="text-[9px] text-zinc-400 uppercase tracking-widest block font-bold">Download on the</span>
                <span className="text-xs font-black tracking-tight text-white block leading-none">Apple App Store</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setShowQuoteCalculatorModal(true)}
              className="bg-zinc-900 hover:bg-zinc-850 border border-zinc-700 text-zinc-200 text-xs font-bold px-3.5 py-2.5 rounded-2xl transition cursor-pointer"
            >
              AI Price Estimator
            </button>

            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-zinc-900 hover:bg-zinc-850 border border-zinc-700 text-zinc-400 hover:text-zinc-200 text-xs font-medium px-3 py-2 rounded-2xl transition"
              title="View live search engine sitemap"
            >
              Sitemap.xml
            </a>

            <a
              href="/robots.txt"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-zinc-900 hover:bg-zinc-850 border border-zinc-700 text-zinc-400 hover:text-zinc-200 text-xs font-medium px-3 py-2 rounded-2xl transition"
              title="View search engine robots directives"
            >
              Robots.txt
            </a>
          </div>

          <div className="text-center md:text-right text-xs text-zinc-500 space-y-1">
            <p>&copy; 2026 Hot Spot Workshop Inc. All rights reserved.</p>
            <p className="text-[11px] text-zinc-400">
              🔍 Searchable as <strong>Hot Spot Workshop</strong> &bull; <strong>Hot Spot Work Shop</strong> &bull; <strong>HotSpot</strong>
            </p>
            <p className="text-[11px] text-zinc-500">⚡ 1-Click Universal Web App &bull; All iOS & Android Devices &bull; Escrow Protection</p>
          </div>
        </div>
      </footer>

      {/* Dynamic Private Chat Overlay Console */}
      <button
        type="button"
        onClick={() => setIsChatOpen(!isChatOpen)}
        className="fixed bottom-20 sm:bottom-6 left-3 sm:left-auto sm:right-72 bg-[#0c2340] border-2 border-blue-400 hover:bg-[#112d50] rounded-full px-3.5 py-2.5 sm:p-4 shadow-2xl transition duration-200 select-none flex items-center gap-2 font-bold text-white z-40 active:scale-95 cursor-pointer ring-2 ring-blue-500/30"
        id="chat-trigger-float-btn"
        title="Open Private Contractor & Homeowner Messages"
      >
        <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5 text-red-400 shrink-0" />
        <span className="text-[11px] sm:text-xs font-bold text-white tracking-tight whitespace-nowrap">
          Chat ({privateMessages.length})
        </span>
        {privateMessages.length > 0 && (
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0 animate-pulse border border-white" />
        )}
      </button>

      <PrivateChat
        currentUser={currentUser}
        contractors={contractors}
        customers={INITIAL_CUSTOMERS}
        messages={privateMessages}
        onSendMessage={handleSendPrivateMessage}
        activeRecipientId={activeChatRecipientId}
        setActiveRecipientId={setActiveChatRecipientId}
        isOpen={isChatOpen}
        setIsOpen={setIsChatOpen}
      />

      {/* Persistent Floating SMTP Email logs simulator bubble */}
      <button
        onClick={() => setShowEmailTracker(!showEmailTracker)}
        className="fixed bottom-20 sm:bottom-6 right-3 sm:right-6 bg-red-600 hover:bg-red-700 text-white border-2 border-white shadow-2xl rounded-full px-3.5 py-2.5 sm:p-4 transition duration-200 select-none flex items-center gap-2 font-mono z-40 active:scale-95 cursor-pointer ring-2 ring-red-500/50"
        id="email-trigger-float-btn"
        title="Open Tech Relay and Email Notification Logs"
        aria-label="Open Tech Relay and Email Notification Logs"
      >
        <Mail className="w-4 h-4 sm:w-5 sm:h-5 text-white shrink-0" />
        <span className="text-[11px] sm:text-xs font-black text-white tracking-tight whitespace-nowrap">
          Tech Relay logs ({emailLogs.length})
        </span>
        <span className="w-2.5 h-2.5 rounded-full bg-white shrink-0 animate-ping" />
      </button>

      {/* --- Overlay Modals routers --- */}
      {showProjectModal && (
        <ProjectForm
          onAddProject={handleAddProject}
          onClose={() => {
            setShowProjectModal(false);
            setInitialProjectFormData(null);
          }}
          currentUser={currentUser}
          initialData={initialProjectFormData}
        />
      )}

      {/* Contractor Pro Membership Upgrade Modal */}
      <ContractorProModal
        isOpen={showContractorProModal}
        onClose={() => setShowContractorProModal(false)}
        contractor={currentUser?.role === "contractor" ? currentUser : (contractors[0] || null)}
        onUpgradeSuccess={(updatedContractor) => {
          if (currentUser?.role === "contractor") {
            setCurrentUser(updatedContractor);
          }
          setContractors((prev) =>
            prev.map((c) => (c.id === updatedContractor.id ? updatedContractor : c))
          );
        }}
        onOpenStripeHub={() => {
          setShowContractorProModal(false);
          setActiveTab("monetize");
        }}
      />

      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onSuccess={(configuredUser) => {
            setCurrentUser(configuredUser);
            // If contractor is new, append and seed to active contractors list (unless already exists)
            if (configuredUser.role === "contractor") {
              setContractors((prev) => {
                if (prev.some(c => c.username === configuredUser.username || c.id === configuredUser.id)) return prev;
                const next = [configuredUser, ...prev];
                realtimeSync.publishUpdate("contractors", configuredUser, "upsert", `New Pro Contractor Registered: ${configuredUser.fullName} (${configuredUser.city}, ${configuredUser.state})`);
                return next;
              });
              if (auth.currentUser && isVerifiedFirebaseUser()) {
                firestoreContractorIdsRef.current.add(configuredUser.id);
                saveContractorToFirestore(auth.currentUser.uid, configuredUser).catch(() => {});
              }
            }
            setShowAuthModal(false);
            showToast(`Signed in as ${configuredUser.fullName}`);
          }}
        />
      )}

      {showEmailTracker && (
        <EmailSimulator
          logs={emailLogs}
          onClearLogs={() => {
            setEmailLogs([]);
            alert("Email simulator buffers wiped clean.");
          }}
          onAddLog={(newLog) => setEmailLogs((prev) => [newLog, ...prev])}
          onDeleteLog={(logId) => setEmailLogs((prev) => prev.filter((l) => l.id !== logId))}
          onClose={() => setShowEmailTracker(false)}
        />
      )}

      {showCompareModal && (
        <ContractorCompareModal
          contractors={comparedContractors}
          onRemove={(id) => setCompareContractorIds((prev) => prev.filter((item) => item !== id))}
          onClear={() => {
            setCompareContractorIds([]);
            setShowCompareModal(false);
          }}
          onClose={() => setShowCompareModal(false)}
          onStartChat={handleStartChat}
        />
      )}

      {showMapsDirectory && (
        <GoogleMapsDirectory
          projects={projects}
          bids={bids}
          contractors={contractors}
          currentCityName={currentCityName}
          allCities={allCities}
          initialSelectedProjectId={selectedMapProjectId}
          onClose={() => {
            setShowMapsDirectory(false);
            setSelectedMapProjectId(null);
          }}
          onSelectProject={(projectId) => {
            const matched = projects.find((p) => p.id === projectId);
            // Filter marketplace feed to this exact project and switch to feed view
            setMapFilterProjectIds([projectId]);
            setMapFilterProjectLabel(matched?.title || projectId);
            setMapFilterContractorIds(null);
            setMapFilterContractorLabel(null);
            setQuickFilterMode("all");
            setSelectedTradeFilter("");
            setSearchTerm("");
            setActiveTab("projects");
            setHomeFocusMode("feed");

            // Scroll to the project card on the homepage
            setTimeout(() => {
              const element = document.getElementById(`project-card-${projectId}`);
              if (element) {
                element.scrollIntoView({ behavior: "smooth", block: "center" });
                element.classList.add("ring-4", "ring-amber-500", "transition-all", "duration-1000");
                setTimeout(() => {
                  element.classList.remove("ring-4", "ring-amber-500");
                }, 3000);
              }
            }, 350);
          }}
          onSelectProjectCluster={(projectIds, label) => {
            setMapFilterProjectIds(projectIds);
            setMapFilterProjectLabel(label);
            setMapFilterContractorIds(null);
            setMapFilterContractorLabel(null);
            setQuickFilterMode("all");
            setSelectedTradeFilter("");
            setSearchTerm("");
            setActiveTab("projects");
            setHomeFocusMode("feed");
          }}
          onSelectContractor={(contractorIds, label) => {
            setMapFilterContractorIds(contractorIds);
            setMapFilterContractorLabel(label);
            setMapFilterProjectIds(null);
            setMapFilterProjectLabel(null);
            setSelectedTradeFilter("");
            setSearchTerm("");
            setAvailableOnlyFilter(false);
            setActiveTab("contractors");

            if (contractorIds.length === 1) {
              setTimeout(() => {
                const element = document.getElementById(`contractor-card-${contractorIds[0]}`);
                if (element) {
                  element.scrollIntoView({ behavior: "smooth", block: "center" });
                  element.classList.add("ring-4", "ring-rose-500", "transition-all", "duration-1000");
                  setTimeout(() => {
                    element.classList.remove("ring-4", "ring-rose-500");
                  }, 3000);
                }
              }, 350);
            }
          }}
        />
      )}

      {/* Standalone AI Price & Quote Calculator Modal */}
      {showQuoteCalculatorModal && (
        <div
          className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4 backdrop-blur-xs animate-fade-in"
          onClick={() => setShowQuoteCalculatorModal(false)}
        >
          <div
            className="relative max-w-3xl w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <InstantQuoteCalculator
              onApplyEstimateToForm={(trade, budget, title, desc) => {
                setShowQuoteCalculatorModal(false);
                if (!currentUser) {
                  setShowAuthModal(true);
                } else {
                  setShowProjectModal(true);
                }
              }}
              onClose={() => setShowQuoteCalculatorModal(false)}
            />
          </div>
        </div>
      )}

      {/* Sliding-down Real-time Web Push notification banner */}
      {activePushNotification && (
        <div
          className="fixed top-6 right-6 left-6 md:left-auto md:w-96 bg-zinc-900 border border-zinc-700/80 rounded-2xl p-4 shadow-2xl z-50 animate-in slide-in-from-top-4 duration-300 flex items-start gap-3.5 select-none"
          id="push-alert-notification-banner"
        >
          <div className="w-10 h-10 rounded-full bg-amber-500/15 flex items-center justify-center shrink-0 border border-amber-500/30">
            <span className="text-lg">🔔</span>
          </div>
          <div className="flex-1 space-y-1">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black font-display text-amber-500 tracking-wide uppercase">Real-Time Push Alert</h4>
              <button
                onClick={() => setActivePushNotification(null)}
                className="text-zinc-400 hover:text-white text-xs font-bold leading-none cursor-pointer"
              >
                ✕
              </button>
            </div>
            <h5 className="text-xs font-bold text-white font-display leading-tight">{activePushNotification.title}</h5>
            <p className="text-[11px] text-zinc-300 leading-normal">{activePushNotification.body}</p>
            <div className="flex justify-between items-center pt-1">
              <span className="text-[9px] text-zinc-500 font-semibold font-mono">Push Protocol: Active</span>
              <button
                onClick={() => {
                  setActiveTab("my_dashboard");
                  setActivePushNotification(null);
                }}
                className="text-[10px] text-amber-400 hover:text-amber-300 font-bold hover:underline cursor-pointer"
              >
                Open Dashboard →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Apple App Store Download & iOS Installation Hub Modal */}
      <AppStoreDownloadModal
        isOpen={showAppStoreModal}
        onClose={() => setShowAppStoreModal(false)}
        onAlert={(msg) => showToast(msg)}
      />

      {/* 24/7 Rapid Emergency Dispatch Modal */}
      {showEmergencyDispatchModal && (
        <EmergencyDispatchModal
          onClose={() => setShowEmergencyDispatchModal(false)}
          currentUser={currentUser}
          onDispatchSuccess={(emergencyProject) => {
            setProjects((prev) => [emergencyProject, ...prev.filter((p) => p.id !== emergencyProject.id)]);
            realtimeSync.publishUpdate("projects", emergencyProject, "upsert", `🚨 Emergency Dispatch Broadcast: ${emergencyProject.title}`);
            if (auth.currentUser && isVerifiedFirebaseUser()) {
              firestoreProjectIdsRef.current.add(emergencyProject.id);
              saveProjectToFirestore(auth.currentUser.uid, {
                ...emergencyProject,
                customerId: auth.currentUser.uid,
              }).catch(() => {});
            }
            setActiveTab("projects");
            setQuickFilterMode("urgent");
          }}
        />
      )}

      {/* Before & After Transformations Showcase Gallery Modal */}
      {showGlobalBeforeAfterModal && (
        <BeforeAfterShowcaseModal
          onClose={() => setShowGlobalBeforeAfterModal(false)}
          contractorName={currentUser?.company || currentUser?.fullName}
          currentUser={currentUser}
        />
      )}

      {/* Standalone Job Invoice & Estimate Generator Modal */}
      {showGlobalInvoiceModal && (
        <InvoiceEstimateGeneratorModal
          onClose={() => setShowGlobalInvoiceModal(false)}
          project={projects[0] || null}
          contractor={currentUser?.role === "contractor" ? currentUser : null}
          currentUser={currentUser}
        />
      )}

      {/* Regional Material Cost & Municipal Permit Estimator Modal */}
      {showGlobalPermitModal && (
        <MaterialAndPermitEstimatorModal
          onClose={() => setShowGlobalPermitModal(false)}
          initialCity={currentCityName}
        />
      )}

      {/* Subcontractor Crew & Day-Labor B2B Board Modal */}
      {showGlobalCrewBoardModal && (
        <SubcontractorCrewBoardModal
          onClose={() => setShowGlobalCrewBoardModal(false)}
          currentUser={currentUser}
          onOpenChat={handleStartChat}
        />
      )}

      {/* Central High-Converting Monetization Quick Checkout Modal */}
      <MonetizationQuickCheckoutModal
        isOpen={monetizationModalState.isOpen}
        productKind={monetizationModalState.kind}
        targetProject={monetizationModalState.targetProject}
        currentUser={currentUser}
        onClose={() => setMonetizationModalState({ isOpen: false, kind: "contractor_pro", targetProject: null })}
        onSuccessPurchase={(message) => {
          setQuickToastMessage(message);
          setTimeout(() => setQuickToastMessage(null), 4000);
        }}
      />

      {/* 1,000 New Users Month-End Acquisition Sprint Hub Modal */}
      {showSprintModal && (
        <div
          className="fixed inset-0 bg-zinc-950/80 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 backdrop-blur-xs overflow-y-auto animate-fade-in"
          onClick={() => setShowSprintModal(false)}
        >
          <div
            className="relative max-w-6xl w-full my-auto max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <UserAcquisitionSprintHub
              currentUser={currentUser}
              onClose={() => setShowSprintModal(false)}
              onTriggerEmailLog={(log) => {
                const newLog: EmailLog = {
                  id: `email-${Date.now()}`,
                  timestamp: new Date().toISOString(),
                  recipientEmail: log.recipient,
                  recipientName: log.recipient,
                  subject: log.subject,
                  body: log.body,
                  status: "delivered",
                  category: "outreach",
                  senderEmail: "sprint@hotspotworkshop.com",
                  senderName: "Sprint Growth Engine"
                };
                setEmailLogs((prev) => [newLog, ...prev]);
              }}
            />
          </div>
        </div>
      )}

      {/* Large Area Jobs Board Pop-up Modal (Pops up when entering app, with quick-save heart icons, money, and dates) */}
      <AreaJobsBoardModal
        isOpen={showAreaJobsBoardModal}
        onClose={() => setShowAreaJobsBoardModal(false)}
        projects={projects}
        currentCityName={currentCityName}
        onSelectCity={(cityName) => {
          setCurrentCityName(cityName);
        }}
        onSelectProject={(project) => {
          setActiveTab("projects");
          setQuickFilterMode("all");
          setSelectedTradeFilter("");
          setSearchTerm("");
          setShowAreaJobsBoardModal(false);
          setTimeout(() => {
            const el = document.getElementById(`project-${project.id}`) || document.getElementById(`project-card-${project.id}`);
            if (el) {
              el.scrollIntoView({ behavior: "smooth", block: "center" });
            }
          }, 350);
        }}
        favoriteProjectIds={favoriteProjectIds}
        onToggleFavorite={handleToggleFavoriteProject}
        currentUser={currentUser}
        onOpenPostJob={() => {
          if (!currentUser) {
            setShowAuthModal(true);
          } else {
            setShowProjectModal(true);
          }
        }}
      />

      {/* Floating Quick Action Toast Banner */}
      {quickToastMessage && (
        <div className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white font-bold text-xs px-5 py-3 rounded-2xl shadow-2xl border border-amber-500/50 flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-4 duration-300 max-w-sm sm:max-w-md text-center">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
          <span>{quickToastMessage}</span>
          <button
            type="button"
            onClick={() => setQuickToastMessage(null)}
            className="ml-auto text-zinc-400 hover:text-white text-xs pl-2 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Floating Modern Mobile Bottom Navigation Bar for Smart Viewport Adaptability */}
      <MobileBottomNav
        activeTab={activeTab}
        onChangeTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onOpenPostProjectModal={() => {
          if (!currentUser) {
            setShowAuthModal(true);
          } else {
            setShowProjectModal(true);
          }
        }}
        onOpenContractorProModal={() => {
          setMonetizationModalState({
            isOpen: true,
            kind: "contractor_pro",
            targetProject: null,
          });
        }}
        currentUser={currentUser}
        unreadCount={emailLogs.length}
      />

      {/* Floating 1-Tap Touch Scroll-to-Top Button */}
      <FloatingScrollTopButton />

      {/* Daily Speed & Peak Performance Diagnostic Modal */}
      <DailyPerformanceModal
        isOpen={showDailyPerformanceModal}
        onClose={() => setShowDailyPerformanceModal(false)}
      />

      {/* $25.00 Homeowner & Neighbor Referral Credit Program Modal */}
      <ReferralCreditModal
        isOpen={showReferralModal}
        onClose={() => setShowReferralModal(false)}
        currentUser={currentUser || { id: "guest-homeowner", fullName: "Homeowner", role: "customer" }}
        onCreditApplied={(amount) => {
          setQuickToastMessage(`🎉 $${amount.toFixed(2)} Referral Credit added to your wallet!`);
          setTimeout(() => setQuickToastMessage(null), 4000);
        }}
      />

      {/* Visual Sync Status & Offline Actions History Modal */}
      <SyncStatusModal
        isOpen={showSyncStatusModal}
        onClose={() => setShowSyncStatusModal(false)}
      />

      {/* Self-Service Homepage Advertisement Purchase Modal */}
      <AdvertiseWithUsModal
        isOpen={showAdvertiseModal}
        onClose={() => setShowAdvertiseModal(false)}
        onAdPurchased={handleAdPurchased}
      />

      {/* Autonomous Population-Ranked AI Recruiter & Demand Finder Modal (Strictly Restricted to Owner Suite) */}
      {(currentUser?.role === "owner" || currentUser?.isPlatformOwner || currentUser?.username === "nwiller9185" || currentUser?.email?.toLowerCase().includes("willernicholas")) && (
        <PopulationRankedAiRecruiterModal
          isOpen={showPopulationRecruiterModal}
          onClose={() => setShowPopulationRecruiterModal(false)}
          onInjectContractor={(con) => {
            setContractors((prev) => [con, ...prev.filter((c) => c.id !== con.id)]);
            showToast(`⚡ Recruited ${con.company || con.fullName} in ${con.city}!`);
          }}
          onInjectProject={(proj) => {
            setProjects((prev) => [proj, ...prev.filter((p) => p.id !== proj.id)]);
            showToast(`🛠️ Discovered $${(proj.budget || 0).toLocaleString()} Homeowner Repair in ${proj.city}!`);
          }}
          onSelectCity={(cityName) => {
            setCurrentCityName(cityName);
            setSelectedMapProjectId(null);
            showToast(`📍 Switched active market to ${cityName}!`);
          }}
        />
      )}

      {/* Offline Persistence Check and Automatic Sync Toaster */}
      <PersistenceCheckToast onOpenSyncStatusModal={() => setShowSyncStatusModal(true)} />
    </div>
  );
}
