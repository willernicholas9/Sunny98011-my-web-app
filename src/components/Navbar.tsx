import React, { useState, useEffect } from "react";
import { Hammer, CircleAlert, Mail, LogOut, LogIn, HardHat, Bot, Wifi, WifiOff, Cloud, RefreshCw, Crown, Smartphone, Apple, Flame, Target, Briefcase, Gift, Gauge } from "lucide-react";
import { persistenceCheck } from "../services/persistenceCheck";
import { PersistenceState } from "../types/persistenceTypes";
import { acquisitionSprintService } from "../services/acquisitionSprintService";

export type TabType = "spiral_game" | "projects" | "contractors" | "rebates" | "my_dashboard" | "stripe_hub" | "outreach" | "ai_agent" | "owner_suite" | "monetize";

interface NavbarProps {
  currentUser: any;
  onTriggerLogin: () => void;
  onLogout: () => void;
  activeTab: TabType;
  onChangeTab: (tab: TabType) => void;
  onToggleEmailLog: () => void;
  emailCount: number;
  onOpenAppStoreModal?: () => void;
  onOpenSprintModal?: () => void;
  onOpenAreaJobsBoard?: () => void;
  onOpenDailyPerformanceModal?: () => void;
  onOpenReferralModal?: () => void;
  onOpenSyncStatusModal?: () => void;
}

export default function Navbar({
  currentUser,
  onTriggerLogin,
  onLogout,
  activeTab,
  onChangeTab,
  onToggleEmailLog,
  emailCount,
  onOpenAppStoreModal,
  onOpenSprintModal,
  onOpenAreaJobsBoard,
  onOpenDailyPerformanceModal,
  onOpenReferralModal,
  onOpenSyncStatusModal,
}: NavbarProps) {
  const [persistenceState, setPersistenceState] = useState<PersistenceState>(persistenceCheck.getState());
  const [sprintTotal, setSprintTotal] = useState<number>(() => acquisitionSprintService.getState().totalAcquired);

  useEffect(() => {
    const unsubPersistence = persistenceCheck.subscribe((st) => {
      setPersistenceState(st);
    });
    const unsubSprint = acquisitionSprintService.subscribe((st) => {
      setSprintTotal(st.totalAcquired);
    });

    const handleNetworkChange = () => {
      setPersistenceState(persistenceCheck.getState());
    };

    window.addEventListener("online", handleNetworkChange);
    window.addEventListener("offline", handleNetworkChange);

    return () => {
      unsubPersistence();
      unsubSprint();
      window.removeEventListener("online", handleNetworkChange);
      window.removeEventListener("offline", handleNetworkChange);
    };
  }, []);
  return (
    <header className="bg-white border-b border-zinc-200 sticky top-0 z-40" id="platform-navbar">
      {/* Subtle Offline Trust Indicator Bar at Top of Navbar */}
      {!persistenceState.isOnline && (
        <div 
          className="bg-amber-50/95 border-b border-amber-200/80 px-4 py-1.5 text-center text-xs text-amber-900 flex items-center justify-center gap-2 transition-all shadow-2xs"
          id="navbar-offline-status-bar"
        >
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
          </span>
          <WifiOff className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          <span className="font-medium text-[11px] sm:text-xs">
            <strong className="font-bold text-amber-950">Offline: Changes Queued</strong> — No internet connection detected. Edits, bids, and updates are safely cached locally and will sync automatically once restored.
          </span>
          <button
            type="button"
            onClick={onOpenSyncStatusModal || (() => persistenceCheck.toggleSimulatedOffline())}
            className="text-[10px] font-bold text-amber-900 bg-amber-200/90 hover:bg-amber-300 px-2 py-0.5 rounded-md transition cursor-pointer shrink-0 ml-1 border border-amber-300"
            title="Open Sync Status history modal to see queued local actions"
            id="offline-banner-view-sync-btn"
          >
            {persistenceState.pendingCount > 0 ? `View ${persistenceState.pendingCount} Queued Action(s)` : "Sync Status"}
          </button>
        </div>
      )}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          
          {/* Logo Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center text-white font-extrabold shadow-sm">
              <Hammer className="w-5 h-5 text-white transform -rotate-12" />
            </div>
            <div>
              <span className="font-display font-extrabold text-base tracking-tight text-zinc-900 block leading-none">
                Hot Spot Work Shop
              </span>
              <span className="text-[9px] text-zinc-400 font-mono tracking-widest uppercase block mt-1.5 font-bold">
                Local Contractors Marketplace
              </span>
            </div>
          </div>

          {/* Navigation Links Tabs */}
          <nav className="hidden md:flex space-x-1" aria-label="Global Navigation">
            <button
              onClick={() => onChangeTab("projects")}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition duration-150 ${
                activeTab === "projects"
                  ? "bg-amber-100 text-amber-900 shadow-3xs font-extrabold"
                  : "text-zinc-650 hover:bg-zinc-50 hover:text-zinc-900"
              }`}
              id="nav-tab-projects"
            >
              🏢 Active Projects Forum
            </button>
            <button
              onClick={() => onChangeTab("contractors")}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition duration-150 ${
                activeTab === "contractors"
                  ? "bg-amber-100 text-amber-900 shadow-3xs font-extrabold"
                  : "text-zinc-650 hover:bg-zinc-50 hover:text-zinc-900"
              }`}
              id="nav-tab-contractors"
            >
              👨‍🔧 Contractors Directory
            </button>
            <button
              onClick={() => onChangeTab("rebates")}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition duration-150 flex items-center gap-1 ${
                activeTab === "rebates"
                  ? "bg-emerald-100 text-emerald-950 shadow-3xs font-extrabold border border-emerald-300"
                  : "text-zinc-650 hover:bg-zinc-50 hover:text-zinc-900"
              }`}
              id="nav-tab-rebates"
              title="Material Supply Discounts, Wholesale Partners & Government Rebates"
            >
              <span>🌿 Material & Rebates</span>
            </button>
            <button
              onClick={() => onChangeTab("my_dashboard")}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition duration-150 ${
                activeTab === "my_dashboard"
                  ? "bg-amber-100 text-amber-900 shadow-3xs font-extrabold"
                  : "text-zinc-650 hover:bg-zinc-50 hover:text-zinc-900"
              }`}
              id="nav-tab-dashboard"
            >
              🛠️ My Dashboard Console
            </button>
            {(currentUser?.role === "owner" || currentUser?.isPlatformOwner || currentUser?.username === "nwiller9185" || currentUser?.email?.toLowerCase().includes("willernicholas")) && (
              <button
                onClick={() => onChangeTab("owner_suite")}
                className={`px-4 py-2 text-xs font-black rounded-xl transition duration-150 flex items-center gap-1.5 ${
                  activeTab === "owner_suite"
                    ? "bg-amber-500 text-zinc-950 shadow-md ring-2 ring-amber-300 font-extrabold"
                    : "bg-amber-100/80 text-amber-950 hover:bg-amber-200 border border-amber-300"
                }`}
                id="nav-tab-owner-suite"
                title="Platform Creator & Owner Executive Suite (Revenue, AI Agents & Tasks)"
              >
                <Crown className="w-3.5 h-3.5 text-amber-700" />
                <span>👑 Owner Suite</span>
              </button>
            )}
            <button
              onClick={() => onChangeTab("monetize")}
              className={`px-4 py-2 text-xs font-black rounded-xl transition duration-150 flex items-center gap-1.5 ${
                activeTab === "monetize"
                  ? "bg-gradient-to-r from-amber-500 to-amber-600 text-white shadow-md ring-2 ring-amber-300 font-extrabold"
                  : "bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200"
              }`}
              id="nav-tab-monetize"
              title="Monetization Hub, Subscriptions, Boosts & Revenue Ledger"
            >
              <Crown className="w-3.5 h-3.5 text-amber-600" />
              <span>💰 Go Pro / Monetize</span>
            </button>
            <button
              onClick={() => onChangeTab("spiral_game")}
              className={`px-3 py-2 text-xs font-bold rounded-xl transition duration-150 flex items-center gap-1.5 ${
                activeTab === "spiral_game"
                  ? "bg-gradient-to-r from-cyan-400 via-amber-400 to-rose-500 text-slate-950 shadow-md font-black"
                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 border border-zinc-250 font-semibold"
              }`}
              id="nav-tab-spiral-game"
              title="Bonus 3D Arcade Tower Climber Game"
            >
              <span>🌀 Arcade Game</span>
            </button>
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Share to Facebook Page Button */}
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                typeof window !== "undefined" && window.location.origin
                  ? window.location.origin
                  : "https://hotspotworkshop.com"
              )}&quote=${encodeURIComponent(
                "Check out Hot Spot Workshop! Connect with verified local contractors and homeowners with 100% free bidding."
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              title="Share Hot Spot Workshop to your Facebook page"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-[#1877F2] hover:bg-[#166fe5] text-white shadow-2xs border border-blue-600 transition duration-150 active:scale-95 cursor-pointer shrink-0"
              id="navbar-facebook-share-btn"
            >
              <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
              <span className="hidden sm:inline">Share on Facebook</span>
              <span className="sm:hidden inline">Share</span>
            </a>

            {/* Area Jobs Board Pop-up Trigger Button */}
            {onOpenAreaJobsBoard && (
              <button
                type="button"
                onClick={onOpenAreaJobsBoard}
                title="Open Area Jobs Board"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs transition duration-150 active:scale-95 cursor-pointer shrink-0"
                id="navbar-area-jobs-btn"
              >
                <Briefcase className="w-3.5 h-3.5 text-amber-700" />
                <span className="hidden sm:inline">Area Jobs</span>
                <span className="sm:hidden inline">Jobs</span>
              </button>
            )}

            {/* 1,000 Users Month-End Sprint Button */}
            <button
              type="button"
              onClick={onOpenSprintModal}
              title="First 1,000 Signups Enjoy 1 Month Free Use (Contractors & Homeowners) • Runs until October 28th, 2026"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-gradient-to-r from-amber-500 via-amber-400 to-emerald-400 text-zinc-950 shadow-xs border border-amber-300 hover:brightness-105 active:scale-95 transition cursor-pointer shrink-0"
              id="navbar-sprint-btn"
            >
              <Flame className="w-3.5 h-3.5 fill-zinc-950 text-zinc-950 animate-pulse" />
              <span className="font-black tracking-tight">1k Users (1 Mo Free)</span>
              <span className="bg-zinc-950/85 text-amber-300 px-1.5 py-0.5 rounded text-[10px] font-mono font-black hidden sm:inline">
                {sprintTotal}/1k
              </span>
            </button>

            {/* $25 Referral Credit Button */}
            {onOpenReferralModal && (
              <button
                type="button"
                onClick={onOpenReferralModal}
                title="Get & Give $25.00 Referral Credit to Neighbors"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-amber-500 hover:bg-amber-600 text-white shadow-xs transition duration-150 active:scale-95 cursor-pointer shrink-0"
                id="navbar-referral-credit-btn"
              >
                <Gift className="w-3.5 h-3.5 animate-bounce" />
                <span className="hidden sm:inline">$25 Referral</span>
                <span className="sm:hidden inline">$25</span>
              </button>
            )}

            {/* Daily Speed & Performance Check Diagnostic Button */}
            {onOpenDailyPerformanceModal && (
              <button
                type="button"
                onClick={onOpenDailyPerformanceModal}
                title="Daily Speed & Peak Performance Diagnostic (60-120 FPS • Sub-millisecond Latency)"
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-zinc-100 hover:bg-zinc-200 text-zinc-800 border border-zinc-300 transition duration-150 active:scale-95 cursor-pointer shrink-0"
                id="navbar-speed-audit-btn"
              >
                <Gauge className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
                <span className="font-mono font-bold text-[11px]">60+ FPS</span>
                <span className="hidden sm:inline text-[10px] text-emerald-700 font-black uppercase">Peak</span>
              </button>
            )}

            {/* Apple App Store & iOS Install Button */}
            <button
              type="button"
              onClick={onOpenAppStoreModal}
              title="Download on Apple App Store & iOS Home Screen"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-700 shadow-xs transition duration-150 active:scale-95 cursor-pointer shrink-0"
              id="navbar-appstore-btn"
            >
              <Apple className="w-4 h-4 text-white" />
              <span className="hidden sm:inline">App Store</span>
              <span className="sm:hidden inline">iOS</span>
            </button>

            {/* Persistence & Connectivity Status Badge */}
            <button
              type="button"
              onClick={() => {
                if (onOpenSyncStatusModal) {
                  onOpenSyncStatusModal();
                } else {
                  persistenceCheck.toggleSimulatedOffline();
                }
              }}
              title={
                persistenceState.isOnline
                  ? "Connection Status: Online & Cloud Synced. Click to open Sync Status & History."
                  : `Offline: Changes Queued (${persistenceState.pendingCount} update(s) stored locally). Click to open Sync Status history.`
              }
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer shrink-0 ${
                persistenceState.isOnline
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                  : "bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100 shadow-xs"
              }`}
              id="navbar-persistence-status-pill"
            >
              {persistenceState.isOnline ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                  <Wifi className="w-3.5 h-3.5 text-emerald-600 hidden sm:inline" />
                  <span className="hidden sm:inline">Sync Status</span>
                  {persistenceState.pendingCount > 0 && (
                    <span className="bg-amber-200 text-amber-950 px-1.5 py-0.2 rounded font-mono text-[10px] font-black ml-0.5">
                      {persistenceState.pendingCount}
                    </span>
                  )}
                </>
              ) : (
                <>
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                  </span>
                  <WifiOff className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                  <span className="whitespace-nowrap font-bold text-amber-950">
                    Sync Status
                  </span>
                  <span className="bg-amber-200 text-amber-950 px-1.5 py-0.2 rounded font-mono text-[10px] font-black ml-0.5">
                    {persistenceState.pendingCount}
                  </span>
                </>
              )}
            </button>

            {/* Quick Email logs toggle */}
            <button
              onClick={onToggleEmailLog}
              title="SMTP Email tracker logs debugger drawer"
              className="relative p-2 rounded-xl text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition duration-150"
            >
              <Mail className="w-4 h-4 text-zinc-500" />
              {emailCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-amber-600 text-white font-bold rounded-full w-4 h-4 flex items-center justify-center text-[8px] border-2 border-white animate-pulse">
                  {emailCount}
                </span>
              )}
            </button>

            {/* Profile controller */}
            {currentUser ? (
              <div className="flex items-center gap-2.5">
                <div className="text-right hidden sm:block">
                  <span className="text-[10px] text-zinc-500 block leading-tight font-semibold">Logged in:</span>
                  <span className="text-xs font-bold text-zinc-800 block max-w-[130px] truncate">
                    {currentUser.fullName}
                  </span>
                </div>
                
                {currentUser.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.fullName}
                    className="w-8 h-8 rounded-lg object-cover border border-zinc-200"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-lg bg-zinc-100 flex items-center justify-center border border-zinc-200" title={currentUser.fullName}>
                    <HardHat className="w-4 h-4 text-zinc-600" />
                  </div>
                )}

                <button
                  onClick={onLogout}
                  title="Sign out of workspace session"
                  className="p-2 text-zinc-400 hover:text-red-650 rounded-xl hover:bg-zinc-50 transition"
                  id="nav-logout-btn"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={onTriggerLogin}
                className="bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-xs flex items-center gap-1.5"
                id="nav-login-btn"
              >
                <LogIn className="w-3.5 h-3.5" /> Sign In / Register
              </button>
            )}
          </div>

        </div>

        {/* Mobile Nav bar (secondary row since we are responsive) */}
        <div className="flex md:hidden justify-center gap-1.5 pb-2 border-t border-zinc-100 pt-2 flex-wrap" role="group">
          <button
            onClick={() => onChangeTab("projects")}
            className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition ${
              activeTab === "projects" ? "bg-amber-100 text-amber-900" : "text-zinc-600"
            }`}
          >
            🏢 Projects Board
          </button>
          <button
            onClick={() => onChangeTab("contractors")}
            className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition ${
              activeTab === "contractors" ? "bg-amber-100 text-amber-900" : "text-zinc-600"
            }`}
          >
            👨‍🔧 Contractors
          </button>
          <button
            onClick={() => onChangeTab("rebates")}
            className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition ${
              activeTab === "rebates" ? "bg-emerald-100 text-emerald-950 font-extrabold border border-emerald-300" : "text-zinc-600"
            }`}
          >
            🌿 Rebates
          </button>
          <button
            onClick={() => onChangeTab("my_dashboard")}
            className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition ${
              activeTab === "my_dashboard" ? "bg-amber-100 text-amber-900" : "text-zinc-600"
            }`}
          >
            🛠️ Dashboard
          </button>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
              typeof window !== "undefined" && window.location.origin
                ? window.location.origin
                : "https://hotspotworkshop.com"
            )}&quote=${encodeURIComponent(
              "Check out Hot Spot Workshop! Connect with verified local contractors and homeowners with 100% free bidding."
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            title="Share Hot Spot Workshop to your Facebook page"
            className="px-2.5 py-1 text-[10px] font-extrabold rounded-lg transition bg-[#1877F2] text-white flex items-center gap-1 shadow-2xs cursor-pointer"
            id="mobile-nav-facebook-btn"
          >
            <svg className="w-3 h-3 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
            <span>Share</span>
          </a>
          <button
            onClick={onOpenAppStoreModal}
            className="px-2.5 py-1 text-[10px] font-extrabold rounded-lg transition bg-zinc-950 text-white flex items-center gap-1"
            id="mobile-nav-appstore-btn"
          >
            <Apple className="w-3 h-3 text-white" />
            <span>App Store</span>
          </button>
          {onOpenDailyPerformanceModal && (
            <button
              onClick={onOpenDailyPerformanceModal}
              className="px-2.5 py-1 text-[10px] font-extrabold rounded-lg transition bg-emerald-50 text-emerald-950 border border-emerald-300 flex items-center gap-1"
              id="mobile-nav-speed-btn"
            >
              <Gauge className="w-3 h-3 text-emerald-600 animate-pulse" />
              <span>Speed: Peak</span>
            </button>
          )}
          {onOpenSyncStatusModal && (
            <button
              onClick={onOpenSyncStatusModal}
              className={`px-2.5 py-1 text-[10px] font-extrabold rounded-lg transition flex items-center gap-1 ${
                persistenceState.isOnline
                  ? "bg-zinc-100 text-zinc-800 border border-zinc-300"
                  : "bg-amber-100 text-amber-950 border border-amber-400 animate-pulse font-black"
              }`}
              id="mobile-nav-sync-status-btn"
            >
              {persistenceState.isOnline ? (
                <Wifi className="w-3 h-3 text-emerald-600" />
              ) : (
                <WifiOff className="w-3 h-3 text-amber-700" />
              )}
              <span>Sync {persistenceState.pendingCount > 0 ? `(${persistenceState.pendingCount})` : "Status"}</span>
            </button>
          )}
          {(currentUser?.role === "owner" || currentUser?.isPlatformOwner || currentUser?.username === "nwiller9185" || currentUser?.email?.toLowerCase().includes("willernicholas")) && (
            <button
              onClick={() => onChangeTab("owner_suite")}
              className={`px-2.5 py-1 text-[10px] font-extrabold rounded-lg transition ${
                activeTab === "owner_suite" ? "bg-amber-500 text-zinc-950 font-black shadow-xs" : "bg-amber-100 text-amber-950 border border-amber-300"
              }`}
            >
              👑 Owner Suite
            </button>
          )}
        </div>

      </div>
    </header>
  );
}
