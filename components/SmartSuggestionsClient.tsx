"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Star,
  Clock,
  Calendar,
  DollarSign,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import {
  getSmartSuggestions,
  dismissSuggestion,
  ISmartSuggestion,
  ISmartSuggestionsResponse,
} from "../app/api/client/smartSuggestions";
import { getCurrentUser, isGlobalAdmin, AuthUser } from "../app/utils/auth";
import { getSubAdminsClient, SubAdminData } from "../app/api/client/admin";

type FilterTab = "all" | "overdue" | "today" | "deals";

export default function SmartSuggestionsClient() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Loading & refresh states
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Main data state
  const [data, setData] = useState<ISmartSuggestionsResponse | null>(null);
  const [activeTab, setActiveTab] = useState<FilterTab>("all");

  // Admin Scope ("my" vs "team")
  const [viewMode, setViewMode] = useState<"my" | "team">("my");
  const [teamMembers, setTeamMembers] = useState<SubAdminData[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>("");

  useEffect(() => {
    const user = getCurrentUser();
    setCurrentUser(user);
    const adminCheck = isGlobalAdmin(user);
    setIsAdmin(adminCheck);

    if (adminCheck) {
      getSubAdminsClient()
        .then((res: any) => {
          if (Array.isArray(res?.data)) {
            setTeamMembers(res.data);
          } else if (Array.isArray(res)) {
            setTeamMembers(res);
          }
        })
        .catch(() => {});
    }
  }, []);

  // Fetch suggestions
  const fetchData = useCallback(
    async (isBackground = false) => {
      try {
        if (!isBackground) {
          setLoading(true);
        } else {
          setIsRefreshing(true);
        }

        const res = await getSmartSuggestions({
          viewMode,
          userId: viewMode === "team" && selectedUserId ? selectedUserId : undefined,
        });

        setData(res);

        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("smart-suggestions-refresh"));
        }
      } catch (err: any) {
        console.error("Failed to load smart suggestions:", err);
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [viewMode, selectedUserId]
  );

  useEffect(() => {
    fetchData(false);
  }, [fetchData]);

  // Handle Dismiss item
  const handleDismiss = async (suggestion: ISmartSuggestion, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await dismissSuggestion({
        sourceModule: suggestion.sourceModule,
        recordId: suggestion.recordId,
      });

      setData((prev) => {
        if (!prev) return prev;
        const filtered = prev.suggestions.filter((s) => s.id !== suggestion.id);
        const isOverdue = suggestion.timeframe === "overdue";
        const isToday = suggestion.timeframe === "today";
        const isDeal = suggestion.sourceModule === "deal" || suggestion.sourceModule === "sales_target";

        return {
          ...prev,
          suggestions: filtered,
          summary: {
            ...prev.summary,
            total: Math.max(0, prev.summary.total - 1),
            overdue: isOverdue ? Math.max(0, prev.summary.overdue - 1) : prev.summary.overdue,
            today: isToday ? Math.max(0, prev.summary.today - 1) : prev.summary.today,
            salesOpportunities: isDeal
              ? Math.max(0, prev.summary.salesOpportunities - 1)
              : prev.summary.salesOpportunities,
          },
        };
      });

      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("smart-suggestions-refresh"));
      }
    } catch (err: any) {
      console.error("Failed to dismiss suggestion:", err);
    }
  };

  // Dynamic greeting
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    const name = currentUser?.name ? currentUser.name.split(" ")[0] : "there";
    if (hour < 12) return `Good morning, ${name}`;
    if (hour < 17) return `Good afternoon, ${name}`;
    return `Good evening, ${name}`;
  }, [currentUser]);

  // Formatted date string (e.g. "Thursday, November 26")
  const dateStr = useMemo(() => {
    return new Date().toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
  }, []);

  // Summary counts
  const summary = data?.summary || {
    total: 0,
    overdue: 0,
    today: 0,
    salesOpportunities: 0,
    immediateAttention: 0,
    upcoming: 0,
    dailyTaskProgress: 0,
    snoozedCount: 0,
  };

  // Helper to extract initials
  const getInitials = (item: ISmartSuggestion) => {
    if (item.assignedTo?.name) {
      const parts = item.assignedTo.name.trim().split(" ");
      if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      return parts[0].slice(0, 2).toUpperCase();
    }
    if (item.entityName) {
      const parts = item.entityName.trim().split(" ");
      if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      return parts[0].slice(0, 2).toUpperCase();
    }
    return (item.title || "SK").slice(0, 2).toUpperCase();
  };

  // Helper to build subtitle line (e.g. "Azeem Ahmad · Proposal")
  const getSubtitle = (item: ISmartSuggestion) => {
    const ownerOrEntity = item.assignedTo?.name || item.entityName || "";
    const moduleOrStage = item.sourceModuleName || item.sourceModule;
    if (ownerOrEntity && moduleOrStage) {
      return `${ownerOrEntity} · ${moduleOrStage}`;
    }
    return ownerOrEntity || moduleOrStage || item.description || "";
  };

  // Group items by category
  const overdueItems = useMemo(() => {
    if (!data?.suggestions) return [];
    return data.suggestions.filter((s) => s.timeframe === "overdue" && !s.isSnoozed && !s.isDismissed);
  }, [data?.suggestions]);

  const dueTodayItems = useMemo(() => {
    if (!data?.suggestions) return [];
    return data.suggestions.filter((s) => s.timeframe === "today" && !s.isSnoozed && !s.isDismissed);
  }, [data?.suggestions]);

  const dealsAtRiskItems = useMemo(() => {
    if (!data?.suggestions) return [];
    if (activeTab === "deals") {
      return data.suggestions.filter(
        (s) =>
          (s.sourceModule === "deal" || s.sourceModule === "sales_target") &&
          !s.isSnoozed &&
          !s.isDismissed
      );
    }
    // When "all" is active, display deals at risk that are not already shown in the Overdue section
    return data.suggestions.filter(
      (s) =>
        (s.sourceModule === "deal" || s.sourceModule === "sales_target") &&
        s.timeframe !== "overdue" &&
        !s.isSnoozed &&
        !s.isDismissed
    );
  }, [data?.suggestions, activeTab]);

  // Render a clean row item (identical to the uploaded screenshot)
  const renderItemCard = (item: ISmartSuggestion) => {
    const initials = getInitials(item);
    const subtitle = getSubtitle(item);

    return (
      <div
        key={item.id}
        onClick={() => router.push(item.targetUrl)}
        className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-100/90 shadow-xs hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer group mb-3"
      >
        {/* Left: Avatar & Title info */}
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-full bg-pink-100 text-pink-700 font-bold text-xs flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors truncate">
              {item.title}
            </h4>
            <p className="text-xs text-slate-500 font-normal truncate mt-0.5">
              {subtitle}
            </p>
          </div>
        </div>

        {/* Right: Deal Value + Overdue Badge + Dismiss + View Button */}
        <div className="flex items-center flex-wrap sm:flex-nowrap gap-3 sm:gap-4 shrink-0 justify-between sm:justify-end">
          {item.dealValue !== undefined && item.dealValue > 0 && (
            <span className="text-sm font-bold text-slate-900">
              {item.currency || "AED"} {item.dealValue.toLocaleString()}
            </span>
          )}

          {item.overdueDuration ? (
            <span className="bg-rose-50 text-rose-600 border border-rose-100 px-3 py-1 rounded-full text-xs font-medium">
              {item.overdueDuration} overdue
            </span>
          ) : item.timeframe === "today" ? (
            <span className="bg-blue-50 text-blue-600 border border-blue-100 px-3 py-1 rounded-full text-xs font-medium">
              Due today
            </span>
          ) : null}

          <button
            onClick={(e) => handleDismiss(item, e)}
            className="text-xs text-slate-500 hover:text-slate-800 font-medium transition-colors px-1 py-1"
          >
            Dismiss
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              router.push(item.targetUrl);
            }}
            className="bg-indigo-50 text-indigo-600 hover:bg-indigo-100 font-semibold px-4 py-1.5 rounded-xl text-xs transition-colors"
          >
            View
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="p-3 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-4 sm:space-y-6">
      {/* ================= HEADER ================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {greeting}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
            {dateStr} · {summary.total} {summary.total === 1 ? "item needs" : "items need"} your attention
          </p>
        </div>

        {/* Controls: Segmented Toggle & Refresh */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="inline-flex items-center bg-white rounded-xl p-1 border border-slate-200/90 shadow-xs text-xs font-semibold">
            <button
              onClick={() => {
                setViewMode("my");
                setSelectedUserId("");
              }}
              className={`px-3 sm:px-3.5 py-1.5 rounded-lg transition-all ${
                viewMode === "my"
                  ? "bg-[#4338ca] text-white shadow-xs font-medium"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              My suggestions
            </button>
            <button
              onClick={() => setViewMode("team")}
              className={`px-3 sm:px-3.5 py-1.5 rounded-lg transition-all ${
                viewMode === "team"
                  ? "bg-[#4338ca] text-white shadow-xs font-medium"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Team
            </button>
          </div>

          {isAdmin && viewMode === "team" && teamMembers.length > 0 && (
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="bg-white border border-slate-200 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs focus:outline-hidden"
            >
              <option value="">All Team</option>
              {teamMembers.map((m) => (
                <option key={m.id || m._id} value={m.id || m._id}>
                  {m.name}
                </option>
              ))}
            </select>
          )}

          <button
            onClick={() => fetchData(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs font-medium bg-[#4338ca] hover:bg-[#3730a3] text-white shadow-xs transition-all cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* ================= 4 METRIC CARDS IN A ROW ================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {/* Card 1: All items */}
        <div
          onClick={() => setActiveTab("all")}
          className={`bg-white rounded-2xl p-3 sm:p-5 shadow-xs transition-all cursor-pointer flex items-center gap-3 sm:gap-4 ${
            activeTab === "all"
              ? "border-2 border-indigo-500 ring-2 ring-indigo-500/15"
              : "border border-slate-100 hover:border-slate-300"
          }`}
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0">
            <Star className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div>
            <div className="text-lg sm:text-2xl font-bold text-slate-900">
              {summary.total}
            </div>
            <div className="text-[11px] sm:text-xs text-slate-500 font-medium">All items</div>
          </div>
        </div>

        {/* Card 2: Overdue */}
        <div
          onClick={() => setActiveTab("overdue")}
          className={`bg-white rounded-2xl p-3 sm:p-5 shadow-xs transition-all cursor-pointer flex items-center gap-3 sm:gap-4 ${
            activeTab === "overdue"
              ? "border-2 border-indigo-500 ring-2 ring-indigo-500/15"
              : "border border-slate-100 hover:border-slate-300"
          }`}
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-rose-50 flex items-center justify-center text-rose-500 shrink-0">
            <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div>
            <div className="text-lg sm:text-2xl font-bold text-slate-900">
              {summary.overdue}
            </div>
            <div className="text-[11px] sm:text-xs text-slate-500 font-medium">Overdue</div>
          </div>
        </div>

        {/* Card 3: Due today */}
        <div
          onClick={() => setActiveTab("today")}
          className={`bg-white rounded-2xl p-3 sm:p-5 shadow-xs transition-all cursor-pointer flex items-center gap-3 sm:gap-4 ${
            activeTab === "today"
              ? "border-2 border-indigo-500 ring-2 ring-indigo-500/15"
              : "border border-slate-100 hover:border-slate-300"
          }`}
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-500 shrink-0">
            <Calendar className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div>
            <div className="text-lg sm:text-2xl font-bold text-slate-900">
              {summary.today}
            </div>
            <div className="text-[11px] sm:text-xs text-slate-500 font-medium">Due today</div>
          </div>
        </div>

        {/* Card 4: Deals at risk */}
        <div
          onClick={() => setActiveTab("deals")}
          className={`bg-white rounded-2xl p-3 sm:p-5 shadow-xs transition-all cursor-pointer flex items-center gap-3 sm:gap-4 ${
            activeTab === "deals"
              ? "border-2 border-indigo-500 ring-2 ring-indigo-500/15"
              : "border border-slate-100 hover:border-slate-300"
          }`}
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-500 shrink-0">
            <DollarSign className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div>
            <div className="text-lg sm:text-2xl font-bold text-slate-900">
              {summary.salesOpportunities}
            </div>
            <div className="text-[11px] sm:text-xs text-slate-500 font-medium">Deals at risk</div>
          </div>
        </div>
      </div>

      {/* ================= CONTENT LIST SECTIONS ================= */}
      {loading ? (
        <div className="space-y-3 py-6">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white rounded-2xl p-5 border border-slate-100 animate-pulse flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-100" />
                <div className="space-y-2">
                  <div className="w-48 h-4 bg-slate-100 rounded" />
                  <div className="w-32 h-3 bg-slate-100 rounded" />
                </div>
              </div>
              <div className="w-20 h-6 bg-slate-100 rounded-full" />
            </div>
          ))}
        </div>
      ) : summary.total === 0 ? (
        /* Empty State */
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-100 shadow-xs space-y-3">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-800">
            You're all caught up!
          </h3>
          <p className="text-xs text-slate-500">
            No pending or overdue activities require attention right now.
          </p>
        </div>
      ) : (
        <div className="space-y-6 pt-2">
          {/* Section: Overdue */}
          {(activeTab === "all" || activeTab === "overdue") && overdueItems.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <h3 className="text-sm font-bold text-slate-900">Overdue</h3>
                <span className="bg-pink-100 text-pink-600 font-bold text-[11px] px-2 py-0.5 rounded-full">
                  {overdueItems.length}
                </span>
              </div>
              <div>{overdueItems.map(renderItemCard)}</div>
            </div>
          )}

          {/* Section: Due today */}
          {(activeTab === "all" || activeTab === "today") && dueTodayItems.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <h3 className="text-sm font-bold text-slate-900">Due today</h3>
                <span className="bg-blue-100 text-blue-600 font-bold text-[11px] px-2 py-0.5 rounded-full">
                  {dueTodayItems.length}
                </span>
              </div>
              <div>{dueTodayItems.map(renderItemCard)}</div>
            </div>
          )}

          {/* Section: Deals at risk */}
          {(activeTab === "all" || activeTab === "deals") && dealsAtRiskItems.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <h3 className="text-sm font-bold text-slate-900">Deals at risk</h3>
                <span className="bg-amber-100 text-amber-700 font-bold text-[11px] px-2 py-0.5 rounded-full">
                  {dealsAtRiskItems.length}
                </span>
              </div>
              <div>{dealsAtRiskItems.map(renderItemCard)}</div>
            </div>
          )}

          {/* Remaining Upcoming items if tab is "all" */}
          {activeTab === "all" &&
            data?.suggestions &&
            data.suggestions.filter(
              (s) =>
                s.timeframe === "upcoming" &&
                s.sourceModule !== "deal" &&
                s.sourceModule !== "sales_target" &&
                !s.isSnoozed &&
                !s.isDismissed
            ).length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <h3 className="text-sm font-bold text-slate-900">Upcoming</h3>
                  <span className="bg-purple-100 text-purple-600 font-bold text-[11px] px-2 py-0.5 rounded-full">
                    {
                      data.suggestions.filter(
                        (s) =>
                          s.timeframe === "upcoming" &&
                          s.sourceModule !== "deal" &&
                          s.sourceModule !== "sales_target" &&
                          !s.isSnoozed &&
                          !s.isDismissed
                      ).length
                    }
                  </span>
                </div>
                <div>
                  {data.suggestions
                    .filter(
                      (s) =>
                        s.timeframe === "upcoming" &&
                        s.sourceModule !== "deal" &&
                        s.sourceModule !== "sales_target" &&
                        !s.isSnoozed &&
                        !s.isDismissed
                    )
                    .map(renderItemCard)}
                </div>
              </div>
            )}
        </div>
      )}
    </div>
  );
}
