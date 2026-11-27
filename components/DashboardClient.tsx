"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  TrendingUp,
  Target,
  DollarSign,
  Briefcase,
  Layers,
  Users,
  Award,
  Calendar,
  Filter,
  RefreshCw,
  Plus,
  ChevronDown,
  ChevronRight,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  ArrowUpRight,
  BarChart3,
  CircleDollarSign,
  CheckSquare,
  Sparkles,
  Loader2,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import {
  getDashboardSummaryClient,
  DashboardSummaryResponse,
  DashboardMetrics,
  UrgentTaskItem,
  RecentLeadItem,
  StageFunnelItem,
  ServiceBreakdownItem,
  TeamLeaderboardItem,
} from "../app/api/client/dashboard";
import { updateTaskStatus } from "../app/api/client/tasks";
import { getCurrentUser, isGlobalAdmin, AuthUser } from "../app/utils/auth";

export default function DashboardClient() {
  const router = useRouter();
  const [currentUser] = useState<AuthUser | null>(() => getCurrentUser());
  const isAdmin = isGlobalAdmin(currentUser);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [data, setData] = useState<DashboardSummaryResponse | null>(null);

  // Period Filter State
  const now = new Date();
  const [targetType, setTargetType] = useState<string>("Monthly");
  const [selectedYear, setSelectedYear] = useState<number>(now.getUTCFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getUTCMonth() + 1);
  const [selectedQuarter, setSelectedQuarter] = useState<number>(Math.floor(now.getUTCMonth() / 3) + 1);

  // Quick Task Complete Modal state
  const [quickCompleteTaskId, setQuickCompleteTaskId] = useState<string | null>(null);
  const [completionNotes, setCompletionNotes] = useState<string>("");
  const [isCompleting, setIsCompleting] = useState<boolean>(false);

  const loadDashboardData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await getDashboardSummaryClient({
        targetType,
        year: selectedYear,
        month: targetType === "Monthly" ? selectedMonth : undefined,
        quarter: targetType === "Quarterly" ? selectedQuarter : undefined,
      });
      setData(res);
    } catch (err) {
      console.error("Failed to load dashboard data:", err);
    } finally {
      setIsLoading(false);
    }
  }, [targetType, selectedYear, selectedMonth, selectedQuarter]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleQuickCompleteTask = async () => {
    if (!quickCompleteTaskId || !completionNotes.trim()) return;
    setIsCompleting(true);
    try {
      await updateTaskStatus(quickCompleteTaskId, {
        status: "Completed",
        completionNotes: completionNotes.trim(),
      });
      setQuickCompleteTaskId(null);
      setCompletionNotes("");
      loadDashboardData();
      window.dispatchEvent(new CustomEvent("task-notification-refresh"));
    } catch (err: any) {
      alert(err?.message || "Failed to complete task");
    } finally {
      setIsCompleting(false);
    }
  };

  const metrics: DashboardMetrics = data?.metrics || {
    wonRevenue: 0,
    totalWonRevenue: 0,
    estimatedCosts: 0,
    netProfit: 0,
    profitMarginPercent: 65,
    projectedPipelineProfit: 0,
    openPipelineValue: 0,
    openDealsCount: 0,
    weightedPipelineForecast: 0,
    totalDealsCount: 0,
    targetAmount: 0,
    hasTargetSet: false,
    targetAchievement: 0,
    targetGap: 0,
    totalLeads: 0,
    qualifiedLeads: 0,
    totalTasks: 0,
    pendingTasks: 0,
    inProgressTasks: 0,
    completedTasks: 0,
    rejectedTasks: 0,
    overdueTasks: 0,
    todayTasks: 0,
  };

  const currency = data?.scope?.currency || "AED";

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto w-full space-y-6">
      
      {/* Top Welcome & Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <LayoutDashboard className="w-5 h-5 text-[#1976d2]" />
            <span>CRM Executive Dashboard</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Welcome back, <strong className="text-slate-700">{currentUser?.name || "Admin"}</strong>. Here is your operational and revenue overview.
          </p>
        </div>

        {/* Filter Controls Bar */}
        <div className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-lg border border-slate-200 shadow-2xs">
          <select
            value={targetType}
            onChange={(e) => setTargetType(e.target.value)}
            className="text-xs px-2.5 py-1.5 rounded border border-slate-200 bg-white font-medium text-slate-700 cursor-pointer"
          >
            <option value="Monthly">Monthly View</option>
            <option value="Quarterly">Quarterly View</option>
            <option value="Yearly">Yearly View</option>
          </select>

          {targetType === "Monthly" && (
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="text-xs px-2.5 py-1.5 rounded border border-slate-200 bg-white font-medium text-slate-700 cursor-pointer"
            >
              {[
                "January", "February", "March", "April", "May", "June",
                "July", "August", "September", "October", "November", "December",
              ].map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m}
                </option>
              ))}
            </select>
          )}

          {targetType === "Quarterly" && (
            <select
              value={selectedQuarter}
              onChange={(e) => setSelectedQuarter(Number(e.target.value))}
              className="text-xs px-2.5 py-1.5 rounded border border-slate-200 bg-white font-medium text-slate-700 cursor-pointer"
            >
              <option value={1}>Q1</option>
              <option value={2}>Q2</option>
              <option value={3}>Q3</option>
              <option value={4}>Q4</option>
            </select>
          )}

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="text-xs px-2.5 py-1.5 rounded border border-slate-200 bg-white font-medium text-slate-700 cursor-pointer"
          >
            {[2025, 2026, 2027].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <button
            onClick={loadDashboardData}
            title="Refresh"
            className="p-1.5 rounded hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Primary KPI Ribbon (6 Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
        
        {/* 1. Won Revenue */}
        <Link
          href="/sales-forecast"
          className="p-3 sm:p-3.5 rounded-xl border border-slate-200 bg-white shadow-2xs hover:shadow-xs transition-all group"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Won Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-1.5">
            {currency} {metrics.wonRevenue.toLocaleString()}
          </p>
          <div className="text-[10px] text-emerald-600 font-medium mt-0.5">
            {metrics.hasTargetSet ? `${metrics.targetAchievement}% of Target` : "Target not set"}
          </div>
        </Link>

        {/* 2. Net Profit */}
        <Link
          href="/profit"
          className="p-3 sm:p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/40 shadow-2xs hover:shadow-xs transition-all group"
        >
          <div className="flex items-center justify-between text-emerald-800 text-xs font-semibold">
            <span>Net Profit</span>
            <CircleDollarSign className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
          </div>
          <p className="text-xl font-bold text-emerald-800 mt-1.5">
            {currency} {metrics.netProfit.toLocaleString()}
          </p>
          <div className="text-[10px] text-emerald-700 font-medium mt-0.5">
            {metrics.profitMarginPercent}% Realized Margin
          </div>
        </Link>

        {/* 3. Open Pipeline */}
        <Link
          href="/sales-forecast?tab=forecast"
          className="p-3 sm:p-3.5 rounded-xl border border-slate-200 bg-white shadow-2xs hover:shadow-xs transition-all group"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Open Pipeline</span>
            <Briefcase className="w-4 h-4 text-blue-600 group-hover:scale-110 transition-transform" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-1.5">
            {currency} {metrics.openPipelineValue.toLocaleString()}
          </p>
          <div className="text-[10px] text-blue-600 font-medium mt-0.5">
            {metrics.openDealsCount} active deals
          </div>
        </Link>

        {/* 4. Weighted Forecast */}
        <Link
          href="/sales-forecast?tab=forecast"
          className="p-3 sm:p-3.5 rounded-xl border border-slate-200 bg-white shadow-2xs hover:shadow-xs transition-all group"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Weighted Forecast</span>
            <TrendingUp className="w-4 h-4 text-indigo-600 group-hover:scale-110 transition-transform" />
          </div>
          <p className="text-xl font-bold text-indigo-700 mt-1.5">
            {currency} {metrics.weightedPipelineForecast.toLocaleString()}
          </p>
          <div className="text-[10px] text-indigo-600/80 font-medium mt-0.5">
            Probability weighted
          </div>
        </Link>

        {/* 5. Total Leads */}
        <Link
          href="/leads"
          className="p-3 sm:p-3.5 rounded-xl border border-slate-200 bg-white shadow-2xs hover:shadow-xs transition-all group"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Total Leads</span>
            <Layers className="w-4 h-4 text-purple-600 group-hover:scale-110 transition-transform" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-1.5">
            {metrics.totalLeads}
          </p>
          <div className="text-[10px] text-purple-600 font-medium mt-0.5">
            {metrics.qualifiedLeads} Qualified
          </div>
        </Link>

        {/* 6. Active Tasks */}
        <Link
          href="/tasks"
          className={`p-3 sm:p-3.5 rounded-xl border shadow-2xs hover:shadow-xs transition-all group ${
            metrics.overdueTasks > 0 ? "border-rose-200 bg-rose-50/40" : "border-slate-200 bg-white"
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Actionable Tasks</span>
            <CheckSquare className="w-4 h-4 text-amber-500 group-hover:scale-110 transition-transform" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-1.5">
            {metrics.pendingTasks + metrics.inProgressTasks}
          </p>
          <div className="text-[10px] mt-0.5 font-medium flex items-center gap-1">
            {metrics.overdueTasks > 0 ? (
              <span className="text-rose-600 font-bold flex items-center gap-0.5">
                <AlertTriangle className="w-3 h-3" />
                {metrics.overdueTasks} Overdue
              </span>
            ) : (
              <span className="text-slate-400">All up to date</span>
            )}
          </div>
        </Link>

      </div>

      {/* Target Progress Bar (If target set) */}
      {metrics.hasTargetSet && (
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-800 flex items-center gap-1.5">
              <Target className="w-4 h-4 text-[#1976d2]" />
              <span>Target Achievement: {data?.period?.label}</span>
            </span>
            <span className="font-bold text-slate-900 text-sm">
              {metrics.targetAchievement}% ({currency} {metrics.wonRevenue.toLocaleString()} / {currency} {metrics.targetAmount.toLocaleString()})
            </span>
          </div>

          <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                metrics.targetAchievement >= 100
                  ? "bg-emerald-500"
                  : metrics.targetAchievement >= 70
                  ? "bg-[#1976d2]"
                  : "bg-amber-500"
              }`}
              style={{ width: `${Math.min(100, metrics.targetAchievement)}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Remaining Target Gap: {currency} {metrics.targetGap.toLocaleString()}</span>
            <span>{metrics.targetAchievement >= 100 ? "Goal Achieved! 🎉" : "In Progress"}</span>
          </div>
        </div>
      )}

      {/* Main Grid: Pipeline Funnel + Urgent Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Left: Sales Pipeline & Funnel Breakdown */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#1976d2]" />
              <h3 className="font-semibold text-xs text-slate-900 uppercase tracking-wider">
                Sales Pipeline Funnel by Stage
              </h3>
            </div>
            <Link
              href="/sales-forecast"
              className="text-xs font-semibold text-[#1976d2] hover:underline flex items-center gap-1"
            >
              <span>View Full Pipeline</span>
              <ChevronRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="p-4 space-y-3 flex-1 overflow-y-auto">
            {(!data?.pipelineByStage || data.pipelineByStage.length === 0) ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                No active deals in pipeline.
              </div>
            ) : (
              data.pipelineByStage.map((stg) => (
                <div key={stg.stage} className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/40 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-800">{stg.stage}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-200/80 text-slate-700 font-semibold">
                        {stg.probability}%
                      </span>
                    </div>
                    <span className="font-bold text-slate-900 text-xs">
                      {currency} {stg.totalValue.toLocaleString()}
                    </span>
                  </div>

                  <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-[#1976d2] h-full rounded-full transition-all"
                      style={{
                        width: `${metrics.openPipelineValue > 0 ? Math.min(100, (stg.totalValue / metrics.openPipelineValue) * 100) : 0}%`,
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[10.5px] text-slate-400">
                    <span>{stg.count} Deals</span>
                    <span>Weighted: {currency} {stg.weightedValue.toLocaleString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Urgent & Today's Follow-up Tasks */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" />
              <h3 className="font-semibold text-xs text-slate-900 uppercase tracking-wider">
                Urgent Follow-ups & Action Items
              </h3>
            </div>
            <Link
              href="/tasks"
              className="text-xs font-semibold text-[#1976d2] hover:underline flex items-center gap-1"
            >
              <span>All Tasks ({metrics.pendingTasks + metrics.inProgressTasks})</span>
              <ChevronRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="p-4 divide-y divide-slate-100 flex-1 overflow-y-auto">
            {(!data?.urgentTasks || data.urgentTasks.length === 0) ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-500 mb-2" />
                <p className="font-medium text-slate-700">No urgent follow-ups pending!</p>
                <p className="text-[11px] text-slate-400 mt-0.5">All scheduled tasks are completed.</p>
              </div>
            ) : (
              data.urgentTasks.map((task) => (
                <div key={task.id} className="py-3 flex items-start justify-between gap-3 group">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-semibold px-2 py-0.2 rounded-full bg-slate-100 text-slate-700">
                        {task.taskType}
                      </span>
                      {task.isOverdue && (
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-rose-100 text-rose-700">
                          Overdue
                        </span>
                      )}
                      <span className="text-[10.5px] text-slate-400">
                        Due: {new Date(task.dueAt).toLocaleDateString()}
                      </span>
                    </div>

                    <h4 className="text-xs font-semibold text-slate-800 line-clamp-1 group-hover:text-blue-600 transition-colors">
                      {task.title}
                    </h4>

                    <div className="text-[11px] text-slate-500">
                      Assigned to: <strong className="text-slate-700">{task.assignedTo}</strong>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setQuickCompleteTaskId(task.id);
                      setCompletionNotes("");
                    }}
                    className="px-2.5 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold shrink-0 cursor-pointer transition-colors"
                  >
                    Complete
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* Bottom Grid: Service Profitability + Recent Leads + Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Service Profit Matrix */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2">
              <CircleDollarSign className="w-4 h-4 text-emerald-600" />
              <h3 className="font-semibold text-xs text-slate-900 uppercase tracking-wider">
                Service Profit Breakdown
              </h3>
            </div>
            <Link
              href="/profit"
              className="text-xs font-semibold text-[#1976d2] hover:underline"
            >
              Full Analytics
            </Link>
          </div>

          <div className="p-4 divide-y divide-slate-100 flex-1 overflow-y-auto">
            {(!data?.serviceBreakdown || data.serviceBreakdown.length === 0) ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                No services data recorded.
              </div>
            ) : (
              data.serviceBreakdown.slice(0, 5).map((srv) => (
                <div key={srv.service} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <h5 className="font-semibold text-slate-800">{srv.service}</h5>
                    <span className="text-[10.5px] text-slate-400">
                      {srv.dealCount} Deals &bull; {srv.profitMarginPercent}% Margin
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-emerald-700">
                      +{currency} {srv.grossProfit.toLocaleString()}
                    </span>
                    <div className="text-[10.5px] text-slate-400">
                      Rev: {currency} {srv.wonRevenue.toLocaleString()}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Inquiries & Leads */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-purple-600" />
              <h3 className="font-semibold text-xs text-slate-900 uppercase tracking-wider">
                Recent Leads
              </h3>
            </div>
            <Link
              href="/leads"
              className="text-xs font-semibold text-[#1976d2] hover:underline"
            >
              All Leads ({metrics.totalLeads})
            </Link>
          </div>

          <div className="p-4 divide-y divide-slate-100 flex-1 overflow-y-auto">
            {(!data?.recentLeads || data.recentLeads.length === 0) ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                No recent leads available.
              </div>
            ) : (
              data.recentLeads.map((lead) => (
                <div key={lead._id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <h5 className="font-semibold text-slate-800">{lead.name}</h5>
                    <p className="text-[10.5px] text-slate-400">
                      {lead.company || "Individual"} &bull; {lead.leadOwner || "Unassigned"}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                    {lead.leadStatus || "Not Contacted"}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Sales Team Performance Leaderboard (for Admin) */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" />
              <h3 className="font-semibold text-xs text-slate-900 uppercase tracking-wider">
                Team Leaderboard
              </h3>
            </div>
            {isAdmin && (
              <Link
                href="/sub-admins"
                className="text-xs font-semibold text-[#1976d2] hover:underline"
              >
                Manage Team
              </Link>
            )}
          </div>

          <div className="p-4 divide-y divide-slate-100 flex-1 overflow-y-auto">
            {(!data?.teamLeaderboard || data.teamLeaderboard.length === 0) ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                No team leaderboard data.
              </div>
            ) : (
              data.teamLeaderboard.map((member, index) => (
                <div key={member.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] ${
                        index === 0
                          ? "bg-amber-100 text-amber-800"
                          : index === 1
                          ? "bg-slate-200 text-slate-700"
                          : "bg-blue-50 text-blue-700"
                      }`}
                    >
                      {index + 1}
                    </div>
                    <div>
                      <h5 className="font-semibold text-slate-800">{member.name}</h5>
                      <span className="text-[10px] text-slate-400">
                        {member.wonDealsCount} Won &bull; {member.completedTasks} Tasks Done
                      </span>
                    </div>
                  </div>

                  <span className="font-bold text-slate-900">
                    {currency} {member.wonRevenue.toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* QUICK COMPLETE TASK MODAL */}
      {quickCompleteTaskId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-lg shadow-2xl border border-slate-300 w-full max-w-md overflow-hidden flex flex-col font-sans text-slate-800">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-white">
              <h3 className="text-[17px] font-semibold text-slate-900 tracking-tight flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>Complete Task</span>
              </h3>
              <button
                type="button"
                onClick={() => setQuickCompleteTaskId(null)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
                title="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <p className="text-slate-600 leading-relaxed">
                Please enter completion notes describing the outcome or client feedback.
              </p>
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  Completion Notes <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="e.g. Spoke with customer, confirmed proposal acceptance..."
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="px-6 py-3.5 bg-slate-50/70 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setQuickCompleteTaskId(null)}
                className="px-4 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-medium rounded text-[13px] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isCompleting || !completionNotes.trim()}
                onClick={handleQuickCompleteTask}
                className="px-5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded text-[13px] shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {isCompleting ? "Saving..." : "Confirm Completion"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

