"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  CircleDollarSign,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Layers,
  Users,
  Award,
  Calendar,
  Filter,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  PieChart,
  BarChart3,
  Percent,
  CheckCircle2,
  Briefcase,
  Loader2,
  ChevronRight,
  Shield,
} from "lucide-react";
import {
  getProfitAnalyticsClient,
  ProfitAnalyticsResponse,
  ProfitMetrics,
  ServiceProfitItem,
  TeamProfitItem,
  MonthlyTrendItem,
  TopDealProfitItem,
} from "../app/api/client/profit";
import { getCurrentUser, isGlobalAdmin, AuthUser } from "../app/utils/auth";

export default function ProfitClient() {
  const [currentUser] = useState<AuthUser | null>(() => getCurrentUser());
  const isAdmin = isGlobalAdmin(currentUser);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [data, setData] = useState<ProfitAnalyticsResponse | null>(null);

  // Filter State
  const now = new Date();
  const [targetType, setTargetType] = useState<string>("Monthly");
  const [selectedYear, setSelectedYear] = useState<number>(now.getUTCFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getUTCMonth() + 1);
  const [selectedQuarter, setSelectedQuarter] = useState<number>(Math.floor(now.getUTCMonth() / 3) + 1);

  const loadProfitData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await getProfitAnalyticsClient({
        targetType,
        year: selectedYear,
        month: targetType === "Monthly" ? selectedMonth : undefined,
        quarter: targetType === "Quarterly" ? selectedQuarter : undefined,
      });
      setData(res);
    } catch (err) {
      console.error("Failed to load profit data:", err);
    } finally {
      setIsLoading(false);
    }
  }, [targetType, selectedYear, selectedMonth, selectedQuarter]);

  useEffect(() => {
    loadProfitData();
  }, [loadProfitData]);

  const metrics: ProfitMetrics = data?.metrics || {
    totalRevenue: 0,
    totalCost: 0,
    netProfit: 0,
    profitMarginPercent: 0,
    projectedOpenProfit: 0,
    openPipelineValue: 0,
    wonDealsCount: 0,
  };

  const currency = data?.currency || "AED";

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto w-full space-y-6">
      {/* Header & Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <CircleDollarSign className="w-5 h-5 text-emerald-600" />
            <span>Profit & Margin Analytics</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time profitability analysis, service margin breakdowns, and salesperson contribution
          </p>
        </div>

        {/* Filter Controls Bar */}
        <div className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-lg border border-slate-200 shadow-2xs">
          <select
            value={targetType}
            onChange={(e) => setTargetType(e.target.value)}
            className="text-xs px-2.5 py-1.5 rounded border border-slate-200 bg-white font-medium text-slate-700 cursor-pointer"
          >
            <option value="Monthly">Monthly</option>
            <option value="Quarterly">Quarterly</option>
            <option value="Yearly">Yearly</option>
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
              <option value={1}>Q1 (Jan - Mar)</option>
              <option value={2}>Q2 (Apr - Jun)</option>
              <option value={3}>Q3 (Jul - Sep)</option>
              <option value={4}>Q4 (Oct - Dec)</option>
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
            onClick={loadProfitData}
            title="Refresh"
            className="p-1.5 rounded hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Top Level Profit KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* Total Revenue */}
        <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Total Won Revenue</span>
            <DollarSign className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-2">
            {currency} {metrics.totalRevenue.toLocaleString()}
          </p>
          <div className="text-[11px] text-slate-500 mt-1">
            From <strong className="text-slate-800">{metrics.wonDealsCount}</strong> closed won deals
          </div>
        </div>

        {/* Estimated Costs */}
        <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Estimated Costs</span>
            <TrendingDown className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-xl font-bold text-slate-700 mt-2">
            {currency} {metrics.totalCost.toLocaleString()}
          </p>
          <div className="text-[11px] text-slate-400 mt-1">
            Service delivery & overhead costs
          </div>
        </div>

        {/* Net Profit (Highlighted) */}
        <div className="p-4 rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50/70 to-teal-50/50 shadow-2xs">
          <div className="flex items-center justify-between text-emerald-800 text-xs font-semibold">
            <span>Net Profit</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-700 mt-2">
            {currency} {metrics.netProfit.toLocaleString()}
          </p>
          <div className="text-[11px] text-emerald-700 font-semibold mt-1 flex items-center gap-1">
            <span className="px-1.5 py-0.2 rounded bg-emerald-200/80 text-emerald-900 text-[10px]">
              {metrics.profitMarginPercent}% Margin
            </span>
            <span>Realized Profit</span>
          </div>
        </div>

        {/* Profit Margin % */}
        <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Profit Margin</span>
            <Percent className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-xl font-bold text-indigo-700 mt-2">
            {metrics.profitMarginPercent}%
          </p>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
            <div
              className="bg-indigo-600 h-full rounded-full transition-all"
              style={{ width: `${Math.min(100, metrics.profitMarginPercent)}%` }}
            />
          </div>
        </div>

        {/* Projected Pipeline Profit */}
        <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Projected Pipeline Profit</span>
            <Briefcase className="w-4 h-4 text-purple-600" />
          </div>
          <p className="text-xl font-bold text-purple-700 mt-2">
            {currency} {metrics.projectedOpenProfit.toLocaleString()}
          </p>
          <div className="text-[11px] text-slate-500 mt-1">
            From {currency} {metrics.openPipelineValue.toLocaleString()} pipeline
          </div>
        </div>
      </div>

      {/* Main Grid: Service Profitability & Monthly Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: Service Profitability Breakdown */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#1976d2]" />
              <h3 className="font-semibold text-xs text-slate-900 uppercase tracking-wider">
                Service Profitability Matrix
              </h3>
            </div>
            <span className="text-[11px] text-slate-500">
              {data?.serviceProfitability?.length || 0} active services
            </span>
          </div>

          <div className="overflow-x-auto min-w-0 flex-1">
            <table className="w-full text-left text-xs border-collapse min-w-[560px]">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold text-[10.5px] uppercase tracking-wider">
                  <th className="py-2.5 px-3.5">Service Name</th>
                  <th className="py-2.5 px-3 text-center">Won Deals</th>
                  <th className="py-2.5 px-3">Revenue</th>
                  <th className="py-2.5 px-3">Est. Cost</th>
                  <th className="py-2.5 px-3">Gross Profit</th>
                  <th className="py-2.5 px-3 text-right">Margin %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(!data?.serviceProfitability || data.serviceProfitability.length === 0) ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      No service revenue recorded for this period yet.
                    </td>
                  </tr>
                ) : (
                  data.serviceProfitability.map((srv) => (
                    <tr key={srv.service} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3.5 font-semibold text-slate-800">
                        {srv.service}
                      </td>
                      <td className="py-2.5 px-3 text-center text-slate-600 font-medium">
                        {srv.dealCount}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-800">
                        {currency} {srv.revenue.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500">
                        {currency} {srv.cost.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-emerald-700">
                        {currency} {srv.netProfit.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-16 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="bg-emerald-500 h-full rounded-full"
                              style={{ width: `${Math.min(100, srv.marginPercent)}%` }}
                            />
                          </div>
                          <span className="font-bold text-slate-800 text-[11px] w-8">
                            {srv.marginPercent}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right 1 Col: Monthly Trends */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <h3 className="font-semibold text-xs text-slate-900 uppercase tracking-wider">
                Monthly Profit Trend (6M)
              </h3>
            </div>
          </div>

          <div className="p-4 space-y-3.5 flex-1 overflow-y-auto">
            {(!data?.monthlyTrends || data.monthlyTrends.length === 0) ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                No monthly data available.
              </div>
            ) : (
              data.monthlyTrends.map((trend) => (
                <div key={trend.label} className="p-2.5 rounded-lg border border-slate-100 bg-slate-50/50 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{trend.label}</span>
                    <span className="font-bold text-emerald-700 text-xs">
                      {currency} {trend.netProfit.toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>Rev: {currency} {trend.revenue.toLocaleString()}</span>
                    <span className="font-medium text-slate-600">{trend.marginPercent}% margin</span>
                  </div>

                  <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full rounded-full"
                      style={{ width: `${Math.min(100, trend.marginPercent)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* Team Member Profit Contribution & Top Deals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Salesperson Contribution */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-600" />
              <h3 className="font-semibold text-xs text-slate-900 uppercase tracking-wider">
                Salesperson Profit Contribution
              </h3>
            </div>
          </div>

          <div className="overflow-x-auto min-w-0">
            <table className="w-full text-left text-xs border-collapse min-w-[480px]">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold text-[10.5px] uppercase tracking-wider">
                  <th className="py-2.5 px-3.5">Team Member</th>
                  <th className="py-2.5 px-3 text-center">Deals Won</th>
                  <th className="py-2.5 px-3">Revenue</th>
                  <th className="py-2.5 px-3 font-bold text-emerald-700">Net Profit</th>
                  <th className="py-2.5 px-3 text-right">Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(!data?.teamProfitContribution || data.teamProfitContribution.length === 0) ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      No salesperson contribution data.
                    </td>
                  </tr>
                ) : (
                  data.teamProfitContribution.map((member) => (
                    <tr key={member.adminId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3.5">
                        <div className="font-semibold text-slate-800">{member.name}</div>
                        <div className="text-[10.5px] text-slate-400">{member.role}</div>
                      </td>
                      <td className="py-2.5 px-3 text-center font-medium text-slate-700">
                        {member.dealsCount}
                      </td>
                      <td className="py-2.5 px-3 text-slate-800">
                        {currency} {member.revenue.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-emerald-700">
                        {currency} {member.netProfit.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-slate-800">
                        {member.marginPercent}%
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Deals by Profit */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-purple-600" />
              <h3 className="font-semibold text-xs text-slate-900 uppercase tracking-wider">
                Top Profit-Generating Deals
              </h3>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {(!data?.topDeals || data.topDeals.length === 0) ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                No closed won deals recorded.
              </div>
            ) : (
              data.topDeals.map((deal) => (
                <div key={deal.id} className="p-3.5 flex items-center justify-between hover:bg-slate-50/80 transition-colors">
                  <div>
                    <h4 className="font-semibold text-slate-900 text-xs">{deal.title}</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {deal.service} &bull; Owner: {deal.ownerName}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-emerald-700 text-xs">
                      +{currency} {deal.profit.toLocaleString()} Profit
                    </div>
                    <div className="text-[10.5px] text-slate-400">
                      Total: {currency} {deal.dealValue.toLocaleString()} ({deal.marginPercent}% margin)
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

    </div>
  );
}

