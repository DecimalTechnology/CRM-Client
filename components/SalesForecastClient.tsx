"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  TrendingUp,
  Target,
  DollarSign,
  Briefcase,
  Layers,
  Award,
  Calendar,
  Filter,
  RefreshCw,
  Plus,
  ChevronDown,
  ChevronRight,
  User,
  Users,
  Building2,
  Clock,
  CheckCircle,
  AlertCircle,
  X,
  Edit,
  Trash2,
  History,
  Kanban,
  List,
  ArrowUpRight,
  ArrowDownRight,
  Check,
  Search,
  ExternalLink,
  ChevronLeft,
  Loader2,
  Info,
  CheckSquare,
} from "lucide-react";
import RelatedTasksSection from "./RelatedTasksSection";
import {
  DEAL_STAGES,
  STAGE_PROBABILITIES,
  TARGET_TYPES,
  DEFAULT_SERVICES,
  DEFAULT_CURRENCY,
  STAGE_COLORS,
  type DealStage,
  type TargetType,
} from "../app/api/client/salesConstants";
import {
  SalesTarget,
  Deal,
  SalesForecastOverview,
  SalespersonPerformance,
  ServicePipelineSummary,
  ForecastHistoryItem,
  ForecastFilterParams,
  getSalesTargets,
  createSalesTarget,
  updateSalesTarget,
  deleteSalesTarget,
  getDeals,
  createDeal,
  updateDeal,
  updateDealStage,
  deleteDeal,
  getSalesForecastOverview,
  getSalesForecastByOwner,
  getSalesForecastByService,
  getSalesPipeline,
  getSalesForecastHistory,
} from "../app/api/client/salesForecast";
import {
  getCurrentUser,
  isGlobalAdmin,
  AuthUser,
} from "../app/utils/auth";
import {
  AdminAssignee,
  getAllAdminsForAssignment,
  getLeadsClient,
  Lead,
} from "../app/api/client/leads";
import {
  getContactsClient,
  Contact,
} from "../app/api/client/contacts";

type TabKey = "overview" | "targets" | "forecast" | "service" | "performance";

export default function SalesForecastClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Tab State
  const initialTab = (searchParams.get("tab") as TabKey) || "overview";
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);

  // Auth User State
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => getCurrentUser());
  const isAdmin = isGlobalAdmin(currentUser);
  const [admins, setAdmins] = useState<AdminAssignee[]>([]);

  // Period Filter States
  const now = new Date();
  const [targetType, setTargetType] = useState<TargetType>("Monthly");
  const [selectedYear, setSelectedYear] = useState<number>(now.getUTCFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getUTCMonth() + 1); // 1-12
  const [selectedQuarter, setSelectedQuarter] = useState<number>(Math.floor(now.getUTCMonth() / 3) + 1);
  const [filterOwner, setFilterOwner] = useState<string>("all");

  // Data States
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [toast, setToast] = useState<{ type: "success" | "error" | "info"; message: string } | null>(null);

  // Overview Data
  const [overview, setOverview] = useState<SalesForecastOverview | null>(null);
  const [history, setHistory] = useState<ForecastHistoryItem[]>([]);

  // Targets Data
  const [targets, setTargets] = useState<SalesTarget[]>([]);
  const [targetsLoading, setTargetsLoading] = useState<boolean>(false);

  // Deals / Forecast Data
  const [deals, setDeals] = useState<Deal[]>([]);
  const [pipelineColumns, setPipelineColumns] = useState<any[]>([]);
  const [dealViewMode, setDealViewMode] = useState<"kanban" | "table">("kanban");
  const [dealsLoading, setDealsLoading] = useState<boolean>(false);
  const [dealSearch, setDealSearch] = useState<string>("");
  const [dealFilterStage, setDealFilterStage] = useState<string>("all");
  const [dealFilterService, setDealFilterService] = useState<string>("all");

  // Service Data
  const [servicesData, setServicesData] = useState<ServicePipelineSummary[]>([]);
  const [servicesLoading, setServicesLoading] = useState<boolean>(false);

  // Performance Data
  const [performanceData, setPerformanceData] = useState<SalespersonPerformance[]>([]);
  const [performanceLoading, setPerformanceLoading] = useState<boolean>(false);

  // Modals
  const [setTargetModalOpen, setSetTargetModalOpen] = useState<boolean>(false);
  const [editingTarget, setEditingTarget] = useState<SalesTarget | null>(null);
  const [historyModalTarget, setHistoryModalTarget] = useState<SalesTarget | null>(null);
  const [createDealModalOpen, setCreateDealModalOpen] = useState<boolean>(false);
  const [editingDeal, setEditingDeal] = useState<Deal | null>(null);
  const [taskModalDeal, setTaskModalDeal] = useState<Deal | null>(null);
  const [deleteConfirmModal, setDeleteConfirmModal] = useState<{
    type: "target" | "deal";
    id: string;
    name: string;
  } | null>(null);

  // Preloaded Leads & Contacts for Deal modal
  const [availableLeads, setAvailableLeads] = useState<Lead[]>([]);
  const [availableContacts, setAvailableContacts] = useState<Contact[]>([]);

  // Target Form
  const [targetFormData, setTargetFormData] = useState({
    targetType: "Monthly" as TargetType,
    targetAmount: 50000,
    assignedTo: "company", // "company" or adminId
    periodStart: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString().slice(0, 10),
    periodEnd: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).toISOString().slice(0, 10),
    note: "",
  });
  const [savingTarget, setSavingTarget] = useState(false);

  // Deal Form
  const [dealFormData, setDealFormData] = useState({
    title: "",
    service: DEFAULT_SERVICES[0] as string,
    dealValue: 10000,
    currency: DEFAULT_CURRENCY,
    stage: "Lead / Inquiry" as DealStage,
    probability: STAGE_PROBABILITIES["Lead / Inquiry"],
    owner: "",
    leadId: "",
    contactId: "",
    expectedCloseDate: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).toISOString().slice(0, 10),
    actualClosedDate: "",
    description: "",
    nextFollowupDate: "",
  });
  const [savingDeal, setSavingDeal] = useState(false);

  // Toast Helper
  const showToast = (type: "success" | "error" | "info", message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  // Currency Formatter
  const formatAED = (val: number | undefined | null) => {
    const num = Number(val || 0);
    return `AED ${num.toLocaleString()}`;
  };

  // Build filter params for API calls
  const buildFilterParams = useCallback((): ForecastFilterParams => {
    const params: ForecastFilterParams = {
      targetType,
      year: selectedYear,
    };

    if (targetType === "Monthly") {
      params.month = selectedMonth;
    } else if (targetType === "Quarterly") {
      params.quarter = selectedQuarter;
    }

    if (filterOwner && filterOwner !== "all") {
      params.owner = filterOwner;
    }

    return params;
  }, [targetType, selectedYear, selectedMonth, selectedQuarter, filterOwner]);

  // Load User & Admins
  useEffect(() => {
    const user = getCurrentUser();
    setCurrentUser(user);

    getAllAdminsForAssignment().then((adm) => {
      setAdmins(adm);
      // If user is sub-admin, pre-lock owner
      if (!isGlobalAdmin(user) && user) {
        setFilterOwner(user.id || user._id || "");
      }
    });

    // Preload leads & contacts
    getLeadsClient({ limit: 100 }).then((res) => setAvailableLeads(res.leads || []));
    getContactsClient({ limit: 100 }).then((res) => setAvailableContacts(res.contacts || []));
  }, []);

  // Fetch Overview Data
  const fetchOverviewData = useCallback(async () => {
    try {
      const params = buildFilterParams();
      const [ov, hist] = await Promise.all([
        getSalesForecastOverview(params),
        getSalesForecastHistory(params),
      ]);
      setOverview(ov);
      setHistory(hist);
    } catch (err: any) {
      console.error("Failed to fetch overview:", err);
      showToast("error", err?.message || "Failed to load forecast overview");
    }
  }, [buildFilterParams]);

  // Fetch Targets Data
  const fetchTargetsData = useCallback(async () => {
    try {
      setTargetsLoading(true);
      const res = await getSalesTargets({
        targetType: targetType !== "Monthly" && targetType !== "Quarterly" && targetType !== "Yearly" ? undefined : targetType,
        year: selectedYear,
      });
      setTargets(res.targets);
    } catch (err: any) {
      console.error("Failed to fetch targets:", err);
    } finally {
      setTargetsLoading(false);
    }
  }, [targetType, selectedYear]);

  // Fetch Deals / Pipeline
  const fetchDealsData = useCallback(async () => {
    try {
      setDealsLoading(true);
      const params = buildFilterParams();
      const [dealsRes, pipelineRes] = await Promise.all([
        getDeals({
          ...params,
          stage: dealFilterStage !== "all" ? dealFilterStage : undefined,
          service: dealFilterService !== "all" ? dealFilterService : undefined,
          search: dealSearch || undefined,
        }),
        getSalesPipeline(params),
      ]);
      setDeals(dealsRes.deals);
      setPipelineColumns(pipelineRes.columns);
    } catch (err: any) {
      console.error("Failed to fetch deals:", err);
    } finally {
      setDealsLoading(false);
    }
  }, [buildFilterParams, dealFilterStage, dealFilterService, dealSearch]);

  // Fetch Service Data
  const fetchServiceData = useCallback(async () => {
    try {
      setServicesLoading(true);
      const params = buildFilterParams();
      const res = await getSalesForecastByService(params);
      setServicesData(res);
    } catch (err: any) {
      console.error("Failed to fetch service pipeline:", err);
    } finally {
      setServicesLoading(false);
    }
  }, [buildFilterParams]);

  // Fetch Performance Data
  const fetchPerformanceData = useCallback(async () => {
    try {
      setPerformanceLoading(true);
      const params = buildFilterParams();
      const res = await getSalesForecastByOwner(params);
      setPerformanceData(res);
    } catch (err: any) {
      console.error("Failed to fetch performance:", err);
    } finally {
      setPerformanceLoading(false);
    }
  }, [buildFilterParams]);

  // Main reload function
  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      fetchOverviewData(),
      fetchTargetsData(),
      fetchDealsData(),
      fetchServiceData(),
      fetchPerformanceData(),
    ]);
    setRefreshing(false);
    setLoading(false);
  }, [fetchOverviewData, fetchTargetsData, fetchDealsData, fetchServiceData, fetchPerformanceData]);

  // Re-fetch when filters change
  useEffect(() => {
    refreshAll();
  }, [targetType, selectedYear, selectedMonth, selectedQuarter, filterOwner]);

  // Update target dates when period changes in modal
  const syncTargetPeriodDates = (type: TargetType, year: number, mOrQ: number) => {
    let start: Date;
    let end: Date;

    if (type === "Yearly") {
      start = new Date(Date.UTC(year, 0, 1, 0, 0, 0, 0));
      end = new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999));
    } else if (type === "Quarterly") {
      const q = Math.max(1, Math.min(4, mOrQ));
      const startMonth = (q - 1) * 3;
      const endMonth = startMonth + 2;
      start = new Date(Date.UTC(year, startMonth, 1, 0, 0, 0, 0));
      end = new Date(Date.UTC(year, endMonth + 1, 0, 23, 59, 59, 999));
    } else {
      const m = Math.max(1, Math.min(12, mOrQ));
      start = new Date(Date.UTC(year, m - 1, 1, 0, 0, 0, 0));
      end = new Date(Date.UTC(year, m, 0, 23, 59, 59, 999));
    }

    setTargetFormData((prev) => ({
      ...prev,
      targetType: type,
      periodStart: start.toISOString().slice(0, 10),
      periodEnd: end.toISOString().slice(0, 10),
    }));
  };

  // Open Set Target Modal
  const handleOpenSetTargetModal = (targetToEdit?: SalesTarget) => {
    if (targetToEdit) {
      setEditingTarget(targetToEdit);
      setTargetFormData({
        targetType: targetToEdit.targetType,
        targetAmount: targetToEdit.targetAmount,
        assignedTo: targetToEdit.assignedTo?._id || targetToEdit.assignedTo || "company",
        periodStart: new Date(targetToEdit.periodStart).toISOString().slice(0, 10),
        periodEnd: new Date(targetToEdit.periodEnd).toISOString().slice(0, 10),
        note: "",
      });
    } else {
      setEditingTarget(null);
      syncTargetPeriodDates(targetType, selectedYear, targetType === "Quarterly" ? selectedQuarter : selectedMonth);
      setTargetFormData((prev) => ({
        ...prev,
        targetAmount: 50000,
        assignedTo: "company",
        note: "",
      }));
    }
    setSetTargetModalOpen(true);
  };

  // Save Target Handler
  const handleSaveTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (targetFormData.targetAmount < 0) {
      showToast("error", "Target amount must be a non-negative number.");
      return;
    }

    try {
      setSavingTarget(true);
      const payload = {
        targetType: targetFormData.targetType,
        targetAmount: Number(targetFormData.targetAmount),
        assignedTo: targetFormData.assignedTo === "company" ? null : targetFormData.assignedTo,
        periodStart: new Date(targetFormData.periodStart).toISOString(),
        periodEnd: new Date(targetFormData.periodEnd).toISOString(),
        note: targetFormData.note,
      };

      if (editingTarget) {
        await updateSalesTarget(editingTarget.id || editingTarget._id, payload);
        showToast("success", "Sales target updated successfully!");
      } else {
        await createSalesTarget(payload);
        showToast("success", "Sales target created successfully!");
      }

      setSetTargetModalOpen(false);
      setEditingTarget(null);
      refreshAll();
    } catch (err: any) {
      showToast("error", err?.message || "Failed to save sales target.");
    } finally {
      setSavingTarget(false);
    }
  };

  // Open Create / Edit Deal Modal
  const handleOpenDealModal = (dealToEdit?: Deal) => {
    if (dealToEdit) {
      setEditingDeal(dealToEdit);
      setDealFormData({
        title: dealToEdit.title,
        service: dealToEdit.service || DEFAULT_SERVICES[0],
        dealValue: dealToEdit.dealValue,
        currency: dealToEdit.currency || DEFAULT_CURRENCY,
        stage: dealToEdit.stage,
        probability: dealToEdit.probability,
        owner: dealToEdit.ownerId || (typeof dealToEdit.owner === "string" ? dealToEdit.owner : ""),
        leadId: dealToEdit.leadId?._id || (typeof dealToEdit.leadId === "string" ? dealToEdit.leadId : ""),
        contactId: dealToEdit.contactId?._id || (typeof dealToEdit.contactId === "string" ? dealToEdit.contactId : ""),
        expectedCloseDate: dealToEdit.expectedCloseDate ? new Date(dealToEdit.expectedCloseDate).toISOString().slice(0, 10) : "",
        actualClosedDate: dealToEdit.actualClosedDate ? new Date(dealToEdit.actualClosedDate).toISOString().slice(0, 10) : "",
        description: dealToEdit.description || "",
        nextFollowupDate: dealToEdit.nextFollowupDate ? new Date(dealToEdit.nextFollowupDate).toISOString().slice(0, 10) : "",
      });
    } else {
      setEditingDeal(null);
      const defaultOwner = currentUser?.id || currentUser?._id || (admins[0]?.id || "");
      setDealFormData({
        title: "",
        service: DEFAULT_SERVICES[0],
        dealValue: 15000,
        currency: DEFAULT_CURRENCY,
        stage: "Lead / Inquiry",
        probability: STAGE_PROBABILITIES["Lead / Inquiry"],
        owner: defaultOwner,
        leadId: "",
        contactId: "",
        expectedCloseDate: new Date(Date.UTC(selectedYear, selectedMonth, 0)).toISOString().slice(0, 10),
        actualClosedDate: "",
        description: "",
        nextFollowupDate: "",
      });
    }
    setCreateDealModalOpen(true);
  };

  // Stage change in Deal Modal automatically updates probability
  const handleDealStageChange = (newStage: DealStage) => {
    const prob = STAGE_PROBABILITIES[newStage] ?? 10;
    setDealFormData((prev) => ({
      ...prev,
      stage: newStage,
      probability: prob,
      actualClosedDate: (newStage === "Won" || newStage === "Lost") && !prev.actualClosedDate
        ? new Date().toISOString().slice(0, 10)
        : prev.actualClosedDate,
    }));
  };

  // Save Deal Handler
  const handleSaveDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealFormData.title.trim()) {
      showToast("error", "Deal title is required.");
      return;
    }
    if (dealFormData.dealValue < 0) {
      showToast("error", "Deal value must be non-negative.");
      return;
    }

    try {
      setSavingDeal(true);
      const payload: Partial<Deal> = {
        title: dealFormData.title.trim(),
        service: dealFormData.service,
        dealValue: Number(dealFormData.dealValue),
        currency: dealFormData.currency,
        stage: dealFormData.stage,
        probability: Number(dealFormData.probability),
        owner: dealFormData.owner || currentUser?.id || currentUser?._id,
        leadId: dealFormData.leadId || undefined,
        contactId: dealFormData.contactId || undefined,
        expectedCloseDate: dealFormData.expectedCloseDate ? new Date(dealFormData.expectedCloseDate).toISOString() : undefined,
        actualClosedDate: dealFormData.actualClosedDate ? new Date(dealFormData.actualClosedDate).toISOString() : undefined,
        description: dealFormData.description.trim(),
        nextFollowupDate: dealFormData.nextFollowupDate ? new Date(dealFormData.nextFollowupDate).toISOString() : undefined,
      };

      if (editingDeal) {
        await updateDeal(editingDeal.id || editingDeal._id, payload);
        showToast("success", `Deal "${dealFormData.title}" updated successfully!`);
      } else {
        await createDeal(payload);
        showToast("success", `Deal "${dealFormData.title}" created successfully!`);
      }

      setCreateDealModalOpen(false);
      setEditingDeal(null);
      refreshAll();
    } catch (err: any) {
      showToast("error", err?.message || "Failed to save deal.");
    } finally {
      setSavingDeal(false);
    }
  };

  // Quick Move Stage Handler (Kanban Drag / Drop or Click)
  const handleMoveStage = async (dealId: string, targetStage: DealStage) => {
    try {
      // Optimistic UI update
      setDeals((prev) =>
        prev.map((d) => (d.id === dealId || d._id === dealId ? { ...d, stage: targetStage, probability: STAGE_PROBABILITIES[targetStage] } : d))
      );

      await updateDealStage(dealId, targetStage);
      showToast("success", `Deal stage moved to ${targetStage}`);
      // Refresh totals and overview
      fetchOverviewData();
      fetchDealsData();
      fetchServiceData();
      fetchPerformanceData();
    } catch (err: any) {
      showToast("error", err?.message || "Failed to update deal stage");
      fetchDealsData(); // rollback
    }
  };

  // Delete Action Confirmation
  const handleConfirmDelete = async () => {
    if (!deleteConfirmModal) return;
    try {
      if (deleteConfirmModal.type === "target") {
        await deleteSalesTarget(deleteConfirmModal.id);
        showToast("success", "Sales target deleted successfully.");
      } else {
        await deleteDeal(deleteConfirmModal.id);
        showToast("success", "Deal deleted successfully.");
      }
      setDeleteConfirmModal(null);
      refreshAll();
    } catch (err: any) {
      showToast("error", err?.message || "Failed to delete item.");
    }
  };

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  return (
    <div className="w-full min-h-[calc(100vh-3rem)] bg-[#f4f5f8] p-2.5 sm:p-4 md:p-6 text-slate-800 font-sans">
      
      {/* Toast Notification Banner */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-md shadow-lg text-[13.5px] font-medium border animate-fadeIn transition-all ${
            toast.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : toast.type === "error"
              ? "bg-rose-50 text-rose-800 border-rose-200"
              : "bg-blue-50 text-blue-800 border-blue-200"
          }`}
        >
          {toast.type === "success" && <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />}
          {toast.type === "error" && <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
          {toast.type === "info" && <Info className="w-4 h-4 text-blue-600 shrink-0" />}
          <span>{toast.message}</span>
          <button onClick={() => setToast(null)} className="ml-2 text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Filter and Controls Bar */}
      <div className="bg-white rounded-lg border border-slate-200/90 shadow-2xs p-3.5 sm:p-4 mb-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          
          {/* Left Title and Period Display */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded bg-blue-50 text-[#1976d2] border border-blue-100 flex items-center justify-center font-bold">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-[17px] sm:text-[18px] font-semibold text-slate-900 tracking-tight">
                  Sales Target & Forecast
                </h1>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-100/70 text-blue-800 font-medium">
                  {overview?.period?.label || "Current Period"}
                </span>
              </div>
              <p className="text-[12px] text-slate-500">
                Live performance tracking, weighted forecast, and revenue pipeline
              </p>
            </div>
          </div>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={refreshAll}
              disabled={refreshing}
              title="Refresh all metrics"
              className="p-1.5 px-2.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-50 text-[12.5px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-[#1976d2]" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {/* Set Target Button (Global Admin only) */}
            {isAdmin && (
              <button
                onClick={() => handleOpenSetTargetModal()}
                className="px-3.5 py-1.5 rounded border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[12.5px] font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
              >
                <Target className="w-3.5 h-3.5 text-indigo-600" />
                <span>Set Sales Target</span>
              </button>
            )}

            {/* Create Deal Button */}
            <button
              onClick={() => handleOpenDealModal()}
              className="px-4 py-1.5 rounded bg-[#1976d2] hover:bg-[#1565c0] text-white text-[12.5px] font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Deal</span>
            </button>
          </div>

        </div>

        {/* Filter Selectors Row */}
        <div className="mt-3.5 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-[12.5px]">
          <div className="flex flex-wrap items-center gap-3">
            
            {/* Period Type: Monthly / Quarterly / Yearly */}
            <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded border border-slate-200/80">
              {TARGET_TYPES.map((type) => (
                <button
                  key={type}
                  onClick={() => setTargetType(type)}
                  className={`px-2.5 py-1 rounded text-[11.5px] font-medium transition-colors cursor-pointer ${
                    targetType === type
                      ? "bg-white text-slate-900 shadow-2xs font-semibold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>

            {/* Month / Quarter Selector */}
            {targetType === "Monthly" && (
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="bg-white border border-slate-200 rounded px-2.5 py-1 text-slate-700 font-medium focus:outline-none focus:border-blue-500 cursor-pointer shadow-2xs"
              >
                {monthNames.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>
            )}

            {targetType === "Quarterly" && (
              <select
                value={selectedQuarter}
                onChange={(e) => setSelectedQuarter(Number(e.target.value))}
                className="bg-white border border-slate-200 rounded px-2.5 py-1 text-slate-700 font-medium focus:outline-none focus:border-blue-500 cursor-pointer shadow-2xs"
              >
                <option value={1}>Q1 (Jan - Mar)</option>
                <option value={2}>Q2 (Apr - Jun)</option>
                <option value={3}>Q3 (Jul - Sep)</option>
                <option value={4}>Q4 (Oct - Dec)</option>
              </select>
            )}

            {/* Year Selector */}
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="bg-white border border-slate-200 rounded px-2.5 py-1 text-slate-700 font-medium focus:outline-none focus:border-blue-500 cursor-pointer shadow-2xs"
            >
              {[2024, 2025, 2026, 2027, 2028, 2029, 2030].map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>

            {/* Salesperson Filter */}
            {isAdmin ? (
              <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200">
                <span className="text-slate-400 text-[11.5px]">Owner:</span>
                <select
                  value={filterOwner}
                  onChange={(e) => setFilterOwner(e.target.value)}
                  className="bg-white border border-slate-200 rounded px-2.5 py-1 text-slate-700 font-medium focus:outline-none focus:border-blue-500 cursor-pointer shadow-2xs"
                >
                  <option value="all">Company-Wide (All Sales)</option>
                  {admins.map((adm) => (
                    <option key={adm.id} value={adm.id}>
                      {adm.name} ({adm.role === "SUPER_ADMIN" ? "Admin" : "Sub-Admin"})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200 text-slate-500">
                <User className="w-3.5 h-3.5 text-blue-500" />
                <span>My Sales Pipeline ({currentUser?.name || "Sub-Admin"})</span>
              </div>
            )}

          </div>

          {/* Quick period summary indicator */}
          <div className="text-[11.5px] text-slate-400 font-medium flex items-center gap-2">
            <span>Currency: <strong>{DEFAULT_CURRENCY}</strong></span>
          </div>
        </div>

      </div>

      {/* Five Module Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-0.5 mb-5 overflow-x-auto">
        {[
          { key: "overview", label: "Overview Dashboard", icon: TrendingUp },
          { key: "targets", label: "Sales Targets", icon: Target },
          { key: "forecast", label: "Sales Forecast / Deals", icon: Layers },
          { key: "service", label: "Pipeline by Service", icon: Briefcase },
          { key: "performance", label: "Salesperson Performance", icon: Award },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as TabKey)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-t-md text-[13px] font-medium transition-colors cursor-pointer border-b-2 -mb-0.5 whitespace-nowrap ${
                isActive
                  ? "border-[#1976d2] text-[#1976d2] bg-white font-semibold shadow-2xs"
                  : "border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/60"
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? "text-[#1976d2]" : "text-slate-400"}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ============================================================ */}
      {/* TAB 1: OVERVIEW DASHBOARD */}
      {/* ============================================================ */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          
          {/* 8 KPI Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* 1. Won This Month */}
            <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-2xs">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[12px] font-semibold text-slate-500 uppercase tracking-wider">
                  Won This Period
                </span>
                <span className="w-7 h-7 rounded bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <CheckCircle className="w-4 h-4" />
                </span>
              </div>
              <div className="text-[22px] font-bold text-slate-900 tracking-tight">
                {formatAED(overview?.metrics?.actualWonRevenue)}
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-[11.5px] text-emerald-600 font-medium">
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>{overview?.metrics?.wonDealsCount || 0} Deals Won</span>
              </div>
            </div>

            {/* 2. Monthly Target */}
            <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-2xs">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[12px] font-semibold text-slate-500 uppercase tracking-wider">
                  {targetType} Sales Target
                </span>
                <span className="w-7 h-7 rounded bg-blue-50 text-[#1976d2] flex items-center justify-center font-bold">
                  <Target className="w-4 h-4" />
                </span>
              </div>
              <div className="text-[22px] font-bold text-slate-900 tracking-tight">
                {formatAED(overview?.metrics?.salesTarget)}
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-[11.5px] text-slate-500">
                {overview?.metrics?.hasTargetSet ? (
                  <span className="text-blue-600 font-medium">Target active in DB</span>
                ) : (
                  <span className="text-amber-600 font-medium">No target set for period</span>
                )}
              </div>
            </div>

            {/* 3. Weighted Pipeline Forecast */}
            <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-2xs">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[12px] font-semibold text-slate-500 uppercase tracking-wider">
                  Weighted Forecast
                </span>
                <span className="w-7 h-7 rounded bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
                  <TrendingUp className="w-4 h-4" />
                </span>
              </div>
              <div className="text-[22px] font-bold text-purple-700 tracking-tight">
                {formatAED(overview?.metrics?.weightedPipelineForecast)}
              </div>
              <div className="mt-1 text-[11.5px] text-slate-400">
                SUM(Deal Value × Probability)
              </div>
            </div>

            {/* 4. Projected Total Sales */}
            <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-2xs">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[12px] font-semibold text-slate-500 uppercase tracking-wider">
                  Projected Total Sales
                </span>
                <span className="w-7 h-7 rounded bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  <DollarSign className="w-4 h-4" />
                </span>
              </div>
              <div className="text-[22px] font-bold text-slate-900 tracking-tight">
                {formatAED(overview?.metrics?.projectedTotalSales)}
              </div>
              <div className="mt-1 text-[11.5px] text-slate-500">
                Won Revenue + Weighted Pipeline
              </div>
            </div>

            {/* 5. Target Gap */}
            <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-2xs">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[12px] font-semibold text-slate-500 uppercase tracking-wider">
                  Target Gap
                </span>
                <span className="w-7 h-7 rounded bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                  <AlertCircle className="w-4 h-4" />
                </span>
              </div>
              <div className="text-[22px] font-bold text-amber-700 tracking-tight">
                {formatAED(overview?.metrics?.targetGap)}
              </div>
              <div className="mt-1 text-[11.5px] text-slate-500">
                {(overview?.metrics?.overachievement || 0) > 0 ? (
                  <span className="text-emerald-600 font-semibold">Overachievement: +{formatAED(overview?.metrics?.overachievement)}</span>
                ) : (
                  <span>Remaining to reach goal</span>
                )}
              </div>
            </div>

            {/* 6. Open Pipeline Value */}
            <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-2xs">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[12px] font-semibold text-slate-500 uppercase tracking-wider">
                  Open Pipeline Value
                </span>
                <span className="w-7 h-7 rounded bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
                  <Briefcase className="w-4 h-4" />
                </span>
              </div>
              <div className="text-[22px] font-bold text-slate-900 tracking-tight">
                {formatAED(overview?.metrics?.openPipelineValue)}
              </div>
              <div className="mt-1 text-[11.5px] text-slate-500">
                {overview?.metrics?.openDealsCount || 0} Open Deals in pipeline
              </div>
            </div>

            {/* 7. Forecast Coverage % */}
            <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-2xs">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[12px] font-semibold text-slate-500 uppercase tracking-wider">
                  Forecast Coverage
                </span>
                <span className="w-7 h-7 rounded bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
                  %
                </span>
              </div>
              <div className="text-[22px] font-bold text-slate-900 tracking-tight">
                {overview?.metrics?.forecastCoverage ?? 0}%
              </div>
              <div className="mt-1 text-[11.5px] text-slate-500">
                Projected Total / Target
              </div>
            </div>

            {/* 8. Target Achievement % */}
            <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-2xs">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[12px] font-semibold text-slate-500 uppercase tracking-wider">
                  Target Achievement
                </span>
                <span className="w-7 h-7 rounded bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
                  %
                </span>
              </div>
              <div className="text-[22px] font-bold text-emerald-600 tracking-tight">
                {overview?.metrics?.targetAchievement ?? 0}%
              </div>
              <div className="mt-1 text-[11.5px] text-slate-500">
                Actual Won Revenue / Target
              </div>
            </div>

          </div>

          {/* Target Achievement Progress Bar Section */}
          <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-[14.5px] font-semibold text-slate-900">
                  Target Achievement Progress
                </h3>
                <p className="text-[12px] text-slate-500">
                  Goal: {formatAED(overview?.metrics?.salesTarget)} &bull; Realized: {formatAED(overview?.metrics?.actualWonRevenue)} ({overview?.metrics?.targetAchievement}%)
                </p>
              </div>

              <div className="flex items-center gap-3 text-[12px]">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-xs bg-emerald-500" />
                  <span className="text-slate-600 font-medium">Won ({formatAED(overview?.metrics?.actualWonRevenue)})</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-xs bg-purple-500" />
                  <span className="text-slate-600 font-medium">Weighted Forecast ({formatAED(overview?.metrics?.weightedPipelineForecast)})</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-xs bg-slate-200" />
                  <span className="text-slate-600 font-medium">Remaining Gap ({formatAED(overview?.metrics?.targetGap)})</span>
                </div>
              </div>
            </div>

            {/* The Visual Stacked Bar */}
            <div className="w-full bg-slate-100 h-5 rounded-full overflow-hidden flex border border-slate-200 shadow-inner">
              <div
                style={{
                  width: `${Math.min(
                    100,
                    (overview?.metrics?.salesTarget || 0) > 0
                      ? ((overview?.metrics?.actualWonRevenue || 0) / (overview?.metrics?.salesTarget || 1)) * 100
                      : 0
                  )}%`,
                }}
                className="bg-emerald-500 transition-all duration-500"
                title={`Won: ${formatAED(overview?.metrics?.actualWonRevenue)}`}
              />
              <div
                style={{
                  width: `${Math.min(
                    100,
                    (overview?.metrics?.salesTarget || 0) > 0
                      ? ((overview?.metrics?.weightedPipelineForecast || 0) / (overview?.metrics?.salesTarget || 1)) * 100
                      : 0
                  )}%`,
                }}
                className="bg-purple-500 transition-all duration-500"
                title={`Weighted Forecast: ${formatAED(overview?.metrics?.weightedPipelineForecast)}`}
              />
            </div>

            <div className="flex justify-between items-center mt-2 text-[11px] text-slate-500">
              <span>AED 0</span>
              <span>50% Target</span>
              <span>100% Target ({formatAED(overview?.metrics?.salesTarget)})</span>
            </div>
          </div>

          {/* Pipeline by Stage Breakdown Cards */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[14.5px] font-semibold text-slate-900">
                Pipeline by Deal Stage
              </h3>
              <span className="text-[12px] text-slate-500">
                {overview?.metrics?.totalDealsCount || 0} Total Deals
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {overview?.pipelineByStage?.map((stageData) => {
                const colors = STAGE_COLORS[stageData.stage];
                return (
                  <div
                    key={stageData.stage}
                    className={`bg-white rounded-lg border ${colors.border} p-3.5 shadow-2xs hover:shadow-xs transition-shadow`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${colors.bg} ${colors.text}`}>
                        {stageData.probability}%
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400">
                        {stageData.count} deals
                      </span>
                    </div>

                    <h4 className="text-[13px] font-medium text-slate-800 truncate mb-1">
                      {stageData.stage}
                    </h4>

                    <div className="text-[15px] font-bold text-slate-900">
                      {formatAED(stageData.totalValue)}
                    </div>

                    <div className="text-[10.5px] text-slate-500 mt-1">
                      Weighted: {formatAED(stageData.weightedValue)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Historical Forecast Snapshot */}
          <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-2xs">
            <h3 className="text-[14.5px] font-semibold text-slate-900 mb-1">
              Historical Target vs Realized Revenue
            </h3>
            <p className="text-[12px] text-slate-500 mb-4">
              Monthly audit snapshots comparing targets with actual won revenue
            </p>

            <div className="overflow-x-auto min-w-0">
              <table className="w-full text-left text-[12.5px] border-collapse min-w-[650px]">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold text-[11.5px] uppercase tracking-wider">
                    <th className="py-2.5 px-3">Period</th>
                    <th className="py-2.5 px-3">Sales Target</th>
                    <th className="py-2.5 px-3">Realized Won Revenue</th>
                    <th className="py-2.5 px-3">Won Deals</th>
                    <th className="py-2.5 px-3">Achievement Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((h, i) => (
                    <tr key={i} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 px-3 font-semibold text-slate-800">{h.periodLabel}</td>
                      <td className="py-2.5 px-3 text-slate-600">{formatAED(h.target)}</td>
                      <td className="py-2.5 px-3 font-semibold text-emerald-700">{formatAED(h.wonRevenue)}</td>
                      <td className="py-2.5 px-3 text-slate-600">{h.wonCount} deals</td>
                      <td className="py-2.5 px-3">
                        <span className={`inline-flex px-2 py-0.5 rounded text-[11px] font-semibold ${
                          h.achievement >= 100
                            ? "bg-emerald-100 text-emerald-800"
                            : h.achievement >= 50
                            ? "bg-blue-100 text-blue-800"
                            : "bg-amber-100 text-amber-800"
                        }`}>
                          {h.achievement}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 2: SALES TARGETS */}
      {/* ============================================================ */}
      {activeTab === "targets" && (
        <div className="space-y-4">
          <div className="bg-white rounded-lg border border-slate-200 shadow-2xs overflow-hidden">
            
            {/* Header row */}
            <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
              <div>
                <h3 className="text-[15px] font-semibold text-slate-900">
                  Sales Targets Registry
                </h3>
                <p className="text-[12px] text-slate-500">
                  Authorized company and salesperson revenue benchmarks
                </p>
              </div>

              {isAdmin && (
                <button
                  onClick={() => handleOpenSetTargetModal()}
                  className="px-3.5 py-1.5 rounded bg-[#1976d2] hover:bg-[#1565c0] text-white text-[12.5px] font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Set New Target</span>
                </button>
              )}
            </div>

            {/* Targets Table */}
            <div className="overflow-x-auto">
              {targetsLoading ? (
                <div className="py-16 text-center">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#1976d2] mb-2" />
                  <p className="text-xs text-slate-500">Loading sales targets...</p>
                </div>
              ) : targets.length === 0 ? (
                <div className="py-16 text-center text-slate-400">
                  <Target className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                  <p className="text-[14px] font-medium text-slate-600">No Sales Targets Configured</p>
                  <p className="text-[12px] text-slate-400 mt-1">
                    {isAdmin ? "Click \"Set New Target\" above to create revenue milestones." : "No targets have been assigned to your account."}
                  </p>
                </div>
              ) : (
                <table className="w-full text-left text-[12.5px] border-collapse min-w-[700px]">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-semibold text-[11px] uppercase tracking-wider">
                      <th className="py-3 px-4">Period</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Target Amount</th>
                      <th className="py-3 px-4">Owner / Scope</th>
                      <th className="py-3 px-4">Created By</th>
                      <th className="py-3 px-4">Last Updated</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {targets.map((tgt) => (
                      <tr key={tgt.id || tgt._id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          {new Date(tgt.periodStart).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
                          <span className="text-[11px] text-slate-400 block font-normal">
                            {new Date(tgt.periodStart).toISOString().slice(0, 10)} to {new Date(tgt.periodEnd).toISOString().slice(0, 10)}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">
                            {tgt.targetType}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900 text-[14px]">
                          {formatAED(tgt.targetAmount)}
                        </td>
                        <td className="py-3 px-4">
                          {tgt.isCompanyTarget ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                              <Building2 className="w-3 h-3" /> Company-Wide
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                              <User className="w-3 h-3" /> {tgt.assignedToName}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {tgt.createdByName}
                        </td>
                        <td className="py-3 px-4 text-slate-500 text-[11.5px]">
                          {tgt.updatedAt ? new Date(tgt.updatedAt).toLocaleDateString() : "-"}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {tgt.history && tgt.history.length > 0 && (
                              <button
                                onClick={() => setHistoryModalTarget(tgt)}
                                title="View audit history"
                                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded cursor-pointer"
                              >
                                <History className="w-4 h-4" />
                              </button>
                            )}

                            {isAdmin && (
                              <>
                                <button
                                  onClick={() => handleOpenSetTargetModal(tgt)}
                                  title="Edit Target"
                                  className="p-1.5 text-slate-400 hover:text-[#1976d2] hover:bg-blue-50 rounded cursor-pointer"
                                >
                                  <Edit className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() =>
                                    setDeleteConfirmModal({
                                      type: "target",
                                      id: tgt.id || tgt._id,
                                      name: `${tgt.targetType} target (${formatAED(tgt.targetAmount)})`,
                                    })
                                  }
                                  title="Delete Target"
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 3: SALES FORECAST / DEALS (KANBAN & TABLE) */}
      {/* ============================================================ */}
      {activeTab === "forecast" && (
        <div className="space-y-4">
          
          {/* Controls Bar for Deals */}
          <div className="bg-white rounded-lg border border-slate-200 p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
            
            {/* Search and Filters */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-48 sm:w-60">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search deals..."
                  value={dealSearch}
                  onChange={(e) => setDealSearch(e.target.value)}
                  className="w-full bg-[#f8fafc] border border-slate-200 rounded text-[12px] pl-8 pr-2.5 py-1 text-slate-700 focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Service Filter */}
              <select
                value={dealFilterService}
                onChange={(e) => setDealFilterService(e.target.value)}
                className="bg-white border border-slate-200 rounded px-2.5 py-1 text-[12px] text-slate-700 font-medium focus:outline-none focus:border-blue-500 cursor-pointer shadow-2xs"
              >
                <option value="all">All Services</option>
                {DEFAULT_SERVICES.map((srv) => (
                  <option key={srv} value={srv}>
                    {srv}
                  </option>
                ))}
              </select>

              {/* Stage Filter */}
              <select
                value={dealFilterStage}
                onChange={(e) => setDealFilterStage(e.target.value)}
                className="bg-white border border-slate-200 rounded px-2.5 py-1 text-[12px] text-slate-700 font-medium focus:outline-none focus:border-blue-500 cursor-pointer shadow-2xs"
              >
                <option value="all">All Stages</option>
                {DEAL_STAGES.map((stg) => (
                  <option key={stg} value={stg}>
                    {stg}
                  </option>
                ))}
              </select>
            </div>

            {/* View Switcher: Kanban vs Table */}
            <div className="flex items-center gap-2">
              <div className="flex items-center bg-slate-100 p-0.5 rounded border border-slate-200">
                <button
                  onClick={() => setDealViewMode("kanban")}
                  className={`p-1.5 rounded text-[12px] font-medium flex items-center gap-1 cursor-pointer ${
                    dealViewMode === "kanban"
                      ? "bg-white text-slate-900 shadow-2xs font-semibold"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                  title="Kanban Board View"
                >
                  <Kanban className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Kanban</span>
                </button>
                <button
                  onClick={() => setDealViewMode("table")}
                  className={`p-1.5 rounded text-[12px] font-medium flex items-center gap-1 cursor-pointer ${
                    dealViewMode === "table"
                      ? "bg-white text-slate-900 shadow-2xs font-semibold"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                  title="Table View"
                >
                  <List className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Table</span>
                </button>
              </div>

              <button
                onClick={() => handleOpenDealModal()}
                className="px-3 py-1.5 rounded bg-[#1976d2] hover:bg-[#1565c0] text-white text-[12px] font-semibold flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Deal</span>
              </button>
            </div>

          </div>

          {/* Kanban Board View */}
          {dealViewMode === "kanban" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3.5 items-start overflow-x-auto min-h-[500px]">
              {DEAL_STAGES.map((stage) => {
                const stageDeals = deals.filter((d) => d.stage === stage);
                const colTotal = stageDeals.reduce((sum, d) => sum + (d.dealValue || 0), 0);
                const colors = STAGE_COLORS[stage];

                return (
                  <div
                    key={stage}
                    className="bg-[#ebedf2]/80 rounded-lg border border-slate-200/90 flex flex-col max-h-[780px]"
                  >
                    {/* Column Header */}
                    <div className="p-3 border-b border-slate-200 bg-white/70 rounded-t-lg">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[12.5px] font-bold text-slate-800 truncate">
                          {stage}
                        </span>
                        <span className={`text-[10px] px-1.5 py-0.2 rounded font-semibold ${colors.bg} ${colors.text}`}>
                          {STAGE_PROBABILITIES[stage]}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span>{stageDeals.length} deals</span>
                        <span className="font-semibold text-slate-700">{formatAED(colTotal)}</span>
                      </div>
                    </div>

                    {/* Column Deals List */}
                    <div className="p-2 space-y-2.5 overflow-y-auto flex-1">
                      {stageDeals.length === 0 ? (
                        <div className="py-8 text-center text-slate-400 text-[11.5px] italic">
                          No deals in this stage
                        </div>
                      ) : (
                        stageDeals.map((deal) => (
                          <div
                            key={deal.id || deal._id}
                            className="bg-white rounded-md border border-slate-200/90 p-3 shadow-2xs hover:shadow-xs transition-shadow space-y-2 group"
                          >
                            <div className="flex items-start justify-between gap-1.5">
                              <h5 className="text-[12.5px] font-semibold text-slate-900 line-clamp-2">
                                {deal.title}
                              </h5>
                              <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                                <button
                                  onClick={() => setTaskModalDeal(deal)}
                                  className="text-slate-400 hover:text-[#1976d2] p-0.5"
                                  title="Tasks & Follow-ups for Deal"
                                >
                                  <CheckSquare className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleOpenDealModal(deal)}
                                  className="text-slate-400 hover:text-blue-600 p-0.5"
                                  title="Edit Deal"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() =>
                                    setDeleteConfirmModal({
                                      type: "deal",
                                      id: deal.id || deal._id,
                                      name: deal.title,
                                    })
                                  }
                                  className="text-slate-400 hover:text-rose-600 p-0.5"
                                  title="Delete Deal"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Service Pill & Value */}
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-medium truncate max-w-[120px]">
                                {deal.service}
                              </span>
                              <span className="text-[13px] font-bold text-slate-900">
                                {formatAED(deal.dealValue)}
                              </span>
                            </div>

                            {/* Company or Contact Name */}
                            {(deal.company || deal.leadName || deal.contactName) && (
                              <div className="text-[11px] text-slate-500 truncate flex items-center gap-1">
                                <Building2 className="w-3 h-3 shrink-0 text-slate-400" />
                                <span>{deal.company || deal.contactName || deal.leadName}</span>
                              </div>
                            )}

                            {/* Owner and Expected Date */}
                            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10.5px] text-slate-500">
                              <span className="truncate max-w-[90px]" title={deal.ownerName}>
                                {deal.ownerName}
                              </span>
                              {deal.expectedCloseDate && (
                                <span className="flex items-center gap-0.5 text-slate-400">
                                  <Clock className="w-3 h-3" />
                                  {new Date(deal.expectedCloseDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                                </span>
                              )}
                            </div>

                            {/* Quick Stage Mover Selector */}
                            <div className="pt-1">
                              <select
                                value={deal.stage}
                                onChange={(e) => handleMoveStage(deal.id || deal._id, e.target.value as DealStage)}
                                className="w-full text-[10px] bg-slate-50 border border-slate-200 rounded py-0.5 px-1 text-slate-600 font-medium focus:outline-none focus:border-blue-500 cursor-pointer"
                              >
                                {DEAL_STAGES.map((stg) => (
                                  <option key={stg} value={stg}>
                                    Move to: {stg} ({STAGE_PROBABILITIES[stg]}%)
                                  </option>
                                ))}
                              </select>
                            </div>

                          </div>
                        ))
                      )}
                    </div>

                  </div>
                );
              })}
            </div>
          )}

          {/* Table View */}
          {dealViewMode === "table" && (
            <div className="bg-white rounded-lg border border-slate-200 shadow-2xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[12.5px] border-collapse min-w-[700px]">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-semibold text-[11px] uppercase tracking-wider">
                      <th className="py-3 px-4">Deal Title</th>
                      <th className="py-3 px-4">Service</th>
                      <th className="py-3 px-4">Deal Value</th>
                      <th className="py-3 px-4">Stage</th>
                      <th className="py-3 px-4">Probability</th>
                      <th className="py-3 px-4">Weighted Value</th>
                      <th className="py-3 px-4">Owner</th>
                      <th className="py-3 px-4">Expected Close</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {deals.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-12 text-center text-slate-400">
                          No deals found matching criteria
                        </td>
                      </tr>
                    ) : (
                      deals.map((deal) => {
                        const colors = STAGE_COLORS[deal.stage];
                        return (
                          <tr key={deal.id || deal._id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3 px-4 font-semibold text-slate-900">
                              {deal.title}
                              {(deal.company || deal.contactName || deal.leadName) && (
                                <span className="text-[11px] text-slate-400 block font-normal">
                                  {deal.company || deal.contactName || deal.leadName}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700">
                                {deal.service}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-bold text-slate-900 text-[13.5px]">
                              {formatAED(deal.dealValue)}
                            </td>
                            <td className="py-3 px-4">
                              <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${colors.bg} ${colors.text} border ${colors.border}`}>
                                {deal.stage}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-medium text-slate-600">
                              {deal.probability}%
                            </td>
                            <td className="py-3 px-4 font-semibold text-purple-700">
                              {formatAED(deal.weightedValue)}
                            </td>
                            <td className="py-3 px-4 text-slate-600">
                              {deal.ownerName}
                            </td>
                            <td className="py-3 px-4 text-slate-500 text-[11.5px]">
                              {deal.expectedCloseDate ? new Date(deal.expectedCloseDate).toLocaleDateString() : "-"}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => setTaskModalDeal(deal)}
                                  className="p-1 text-slate-400 hover:text-[#1976d2] rounded cursor-pointer"
                                  title="Tasks & Follow-ups for Deal"
                                >
                                  <CheckSquare className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleOpenDealModal(deal)}
                                  className="p-1 text-slate-400 hover:text-blue-600 rounded cursor-pointer"
                                  title="Edit Deal"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() =>
                                    setDeleteConfirmModal({
                                      type: "deal",
                                      id: deal.id || deal._id,
                                      name: deal.title,
                                    })
                                  }
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                                  title="Delete Deal"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 4: PIPELINE BY SERVICE */}
      {/* ============================================================ */}
      {activeTab === "service" && (
        <div className="space-y-4">
          <div className="bg-white rounded-lg border border-slate-200 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50/50">
              <h3 className="text-[15px] font-semibold text-slate-900">
                Service Pipeline Breakdown
              </h3>
              <p className="text-[12px] text-slate-500">
                Revenue streams, deal volumes, and forecasts grouped by product/service
              </p>
            </div>

            <div className="overflow-x-auto">
              {servicesLoading ? (
                <div className="py-16 text-center">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#1976d2] mb-2" />
                  <p className="text-xs text-slate-500">Loading service pipeline...</p>
                </div>
              ) : servicesData.length === 0 ? (
                <div className="py-16 text-center text-slate-400">
                  <Briefcase className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                  <p className="text-[14px] font-medium text-slate-600">No Service Deals in Selected Period</p>
                </div>
              ) : (
                <table className="w-full text-left text-[12.5px] border-collapse min-w-[700px]">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-semibold text-[11px] uppercase tracking-wider">
                      <th className="py-3 px-4">Service</th>
                      <th className="py-3 px-4">Open Deals</th>
                      <th className="py-3 px-4">Open Pipeline Value</th>
                      <th className="py-3 px-4">Weighted Forecast</th>
                      <th className="py-3 px-4">Won Deals</th>
                      <th className="py-3 px-4">Won Revenue</th>
                      <th className="py-3 px-4">Total Deals</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {servicesData.map((srv, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          {srv.service}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {srv.openDealsCount}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          {formatAED(srv.openPipelineValue)}
                        </td>
                        <td className="py-3 px-4 font-semibold text-purple-700">
                          {formatAED(srv.weightedForecast)}
                        </td>
                        <td className="py-3 px-4 text-emerald-700 font-medium">
                          {srv.wonDealsCount}
                        </td>
                        <td className="py-3 px-4 font-bold text-emerald-700">
                          {formatAED(srv.wonRevenue)}
                        </td>
                        <td className="py-3 px-4 text-slate-500 font-medium">
                          {srv.totalDealsCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 5: SALESPERSON PERFORMANCE */}
      {/* ============================================================ */}
      {activeTab === "performance" && (
        <div className="space-y-4">
          <div className="bg-white rounded-lg border border-slate-200 shadow-2xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50/50">
              <h3 className="text-[15px] font-semibold text-slate-900">
                Salesperson Target Achievement
              </h3>
              <p className="text-[12px] text-slate-500">
                Individual quota benchmarks, closed won revenue, and achievement percentages
              </p>
            </div>

            <div className="overflow-x-auto">
              {performanceLoading ? (
                <div className="py-16 text-center">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#1976d2] mb-2" />
                  <p className="text-xs text-slate-500">Loading performance data...</p>
                </div>
              ) : performanceData.length === 0 ? (
                <div className="py-16 text-center text-slate-400">
                  <Award className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                  <p className="text-[14px] font-medium text-slate-600">No Salesperson Data Available</p>
                </div>
              ) : (
                <table className="w-full text-left text-[12.5px] border-collapse min-w-[700px]">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-semibold text-[11px] uppercase tracking-wider">
                      <th className="py-3 px-4">Salesperson</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Assigned Target</th>
                      <th className="py-3 px-4">Won Revenue</th>
                      <th className="py-3 px-4">Weighted Forecast</th>
                      <th className="py-3 px-4">Projected Total</th>
                      <th className="py-3 px-4">Target Achievement</th>
                      <th className="py-3 px-4">Remaining Gap</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {performanceData.map((rep) => (
                      <tr key={rep.adminId} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{rep.name}</div>
                          <div className="text-[11px] text-slate-400">{rep.email}</div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded text-[10.5px] font-medium bg-slate-100 text-slate-600">
                            {rep.role === "super_admin" ? "Global Admin" : "Sub-Admin"}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-800">
                          {formatAED(rep.target)}
                        </td>
                        <td className="py-3 px-4 font-bold text-emerald-700">
                          {formatAED(rep.wonRevenue)}
                          <span className="text-[10.5px] text-slate-400 block font-normal">
                            {rep.wonCount} won
                          </span>
                        </td>
                        <td className="py-3 px-4 font-semibold text-purple-700">
                          {formatAED(rep.forecast)}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900">
                          {formatAED(rep.projectedTotal)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className={`inline-flex px-2 py-0.5 rounded text-[11px] font-bold ${
                              rep.achievement >= 100
                                ? "bg-emerald-100 text-emerald-800"
                                : rep.achievement >= 50
                                ? "bg-blue-100 text-blue-800"
                                : "bg-amber-100 text-amber-800"
                            }`}>
                              {rep.achievement}%
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-medium">
                          {rep.overachievement > 0 ? (
                            <span className="text-emerald-600 font-semibold">+ {formatAED(rep.overachievement)}</span>
                          ) : (
                            <span className="text-amber-700">{formatAED(rep.targetGap)}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 1: SET / EDIT SALES TARGET */}
      {/* ============================================================ */}
      {setTargetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-indigo-600" />
                <h3 className="text-[16px] font-semibold text-slate-900">
                  {editingTarget ? "Edit Sales Target" : "Set Sales Target"}
                </h3>
              </div>
              <button
                onClick={() => setSetTargetModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTarget} className="p-5 space-y-4 text-[13px]">
              
              {/* Target Type */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Target Frequency / Type <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {TARGET_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => syncTargetPeriodDates(type, selectedYear, type === "Quarterly" ? selectedQuarter : selectedMonth)}
                      className={`py-1.5 px-3 rounded border text-center font-medium cursor-pointer transition-colors ${
                        targetFormData.targetType === type
                          ? "border-blue-500 bg-blue-50 text-blue-700 font-semibold"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Target Owner: Company or Specific Sub-Admin */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Target Assignment <span className="text-rose-500">*</span>
                </label>
                <select
                  value={targetFormData.assignedTo}
                  onChange={(e) => setTargetFormData({ ...targetFormData, assignedTo: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500"
                >
                  <option value="company">Company-Wide (Global Target)</option>
                  {admins.map((adm) => (
                    <option key={adm.id} value={adm.id}>
                      Individual: {adm.name} ({adm.role === "SUPER_ADMIN" ? "Admin" : "Sub-Admin"})
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-400 mt-1">
                  Company and individual targets are kept distinct and never double-counted.
                </p>
              </div>

              {/* Target Amount in AED */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Target Amount ({DEFAULT_CURRENCY}) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium">
                    AED
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    required
                    value={targetFormData.targetAmount}
                    onChange={(e) => setTargetFormData({ ...targetFormData, targetAmount: Number(e.target.value) })}
                    className="w-full bg-white border border-slate-300 rounded pl-13 pr-3 py-1.5 text-slate-800 font-semibold focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Period Boundaries */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Period Start <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={targetFormData.periodStart}
                    onChange={(e) => setTargetFormData({ ...targetFormData, periodStart: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Period End <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={targetFormData.periodEnd}
                    onChange={(e) => setTargetFormData({ ...targetFormData, periodEnd: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Audit / Update Note */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Audit Log / Note (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Q4 Revised expansion target approved by management"
                  value={targetFormData.note}
                  onChange={(e) => setTargetFormData({ ...targetFormData, note: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Modal Buttons */}
              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setSetTargetModalOpen(false)}
                  className="px-4 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingTarget}
                  className="px-5 py-1.5 rounded bg-[#1976d2] hover:bg-[#1565c0] text-white font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {savingTarget && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingTarget ? "Update Target" : "Save Target"}</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 2: CREATE / EDIT DEAL */}
      {/* ============================================================ */}
      {createDealModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70 sticky top-0 bg-white z-10">
              <div className="flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-[#1976d2]" />
                <h3 className="text-[16px] font-semibold text-slate-900">
                  {editingDeal ? "Edit Deal" : "Create New Deal"}
                </h3>
              </div>
              <button
                onClick={() => setCreateDealModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDeal} className="p-5 space-y-4 text-[13px]">
              
              {/* Title */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Deal Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Acme Corp Portal Revamp"
                  value={dealFormData.title}
                  onChange={(e) => setDealFormData({ ...dealFormData, title: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 font-medium focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Service & Deal Value */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Service / Product <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={dealFormData.service}
                    onChange={(e) => setDealFormData({ ...dealFormData, service: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500"
                  >
                    {DEFAULT_SERVICES.map((srv) => (
                      <option key={srv} value={srv}>
                        {srv}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Deal Value ({DEFAULT_CURRENCY}) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-medium">
                      AED
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="500"
                      required
                      value={dealFormData.dealValue}
                      onChange={(e) => setDealFormData({ ...dealFormData, dealValue: Number(e.target.value) })}
                      className="w-full bg-white border border-slate-300 rounded pl-13 pr-3 py-1.5 text-slate-800 font-bold focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Stage & Probability */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Deal Stage <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={dealFormData.stage}
                    onChange={(e) => handleDealStageChange(e.target.value as DealStage)}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 font-medium focus:outline-none focus:border-blue-500"
                  >
                    {DEAL_STAGES.map((stg) => (
                      <option key={stg} value={stg}>
                        {stg} ({STAGE_PROBABILITIES[stg]}%)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Probability (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    disabled={dealFormData.stage === "Won" || dealFormData.stage === "Lost"}
                    value={dealFormData.probability}
                    onChange={(e) => setDealFormData({ ...dealFormData, probability: Number(e.target.value) })}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Expected Close Date & Actual Closed Date */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Expected Close Date
                  </label>
                  <input
                    type="date"
                    value={dealFormData.expectedCloseDate}
                    onChange={(e) => setDealFormData({ ...dealFormData, expectedCloseDate: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Actual Closed Date
                  </label>
                  <input
                    type="date"
                    disabled={dealFormData.stage !== "Won" && dealFormData.stage !== "Lost"}
                    value={dealFormData.actualClosedDate}
                    onChange={(e) => setDealFormData({ ...dealFormData, actualClosedDate: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Owner Assignment (Global Admin only can reassign) */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Deal Owner <span className="text-rose-500">*</span>
                </label>
                {isAdmin ? (
                  <select
                    value={dealFormData.owner}
                    onChange={(e) => setDealFormData({ ...dealFormData, owner: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500"
                  >
                    {admins.map((adm) => (
                      <option key={adm.id} value={adm.id}>
                        {adm.name} ({adm.role === "SUPER_ADMIN" ? "Admin" : "Sub-Admin"})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    disabled
                    value={currentUser?.name || "Sub-Admin"}
                    className="w-full bg-slate-100 border border-slate-300 rounded px-3 py-1.5 text-slate-600 cursor-not-allowed"
                  />
                )}
              </div>

              {/* Link to Lead / Contact */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Link to Lead (Optional)
                  </label>
                  <select
                    value={dealFormData.leadId}
                    onChange={(e) => setDealFormData({ ...dealFormData, leadId: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500"
                  >
                    <option value="">- None -</option>
                    {availableLeads.map((ld) => (
                      <option key={ld.id || ld._id} value={ld.id || ld._id}>
                        {ld.name} {ld.company ? `(${ld.company})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Link to Contact (Optional)
                  </label>
                  <select
                    value={dealFormData.contactId}
                    onChange={(e) => setDealFormData({ ...dealFormData, contactId: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500"
                  >
                    <option value="">- None -</option>
                    {availableContacts.map((ct) => (
                      <option key={ct.id || ct._id} value={ct.id || ct._id}>
                        {ct.name} {ct.company ? `(${ct.company})` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Next Followup Date & Notes */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Next Follow-up Date (Optional)
                </label>
                <input
                  type="date"
                  value={dealFormData.nextFollowupDate}
                  onChange={(e) => setDealFormData({ ...dealFormData, nextFollowupDate: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Description / Deal Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="Key deliverables, proposal terms, customer expectations..."
                  value={dealFormData.description}
                  onChange={(e) => setDealFormData({ ...dealFormData, description: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Modal Buttons */}
              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setCreateDealModalOpen(false)}
                  className="px-4 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingDeal}
                  className="px-5 py-1.5 rounded bg-[#1976d2] hover:bg-[#1565c0] text-white font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {savingDeal && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingDeal ? "Update Deal" : "Save Deal"}</span>
                </button>
              </div>

            </form>

            {editingDeal && (
              <div className="px-5 pb-5 border-t border-slate-200">
                <RelatedTasksSection
                  relatedType="Deal"
                  relatedId={editingDeal.id || (editingDeal as any)._id}
                  recordTitle={editingDeal.title}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* DEAL TASKS MODAL */}
      {taskModalDeal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-fadeIn">
          <div className="relative bg-white rounded-lg border border-slate-300 shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto z-10 p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-[#1976d2]" />
                <div>
                  <h3 className="text-[16px] font-semibold text-slate-900">
                    Tasks & Follow-ups for Deal: {taskModalDeal.title}
                  </h3>
                  <p className="text-[11.5px] text-slate-500">
                    Service: {taskModalDeal.service} &bull; Stage: {taskModalDeal.stage} &bull; Owner: {taskModalDeal.ownerName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setTaskModalDeal(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <RelatedTasksSection
              relatedType="Deal"
              relatedId={taskModalDeal.id || (taskModalDeal as any)._id}
              recordTitle={taskModalDeal.title}
            />
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 3: AUDIT HISTORY MODAL */}
      {/* ============================================================ */}
      {historyModalTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-indigo-600" />
                <h3 className="text-[16px] font-semibold text-slate-900">
                  Target Audit History
                </h3>
              </div>
              <button
                onClick={() => setHistoryModalTarget(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 max-h-96 overflow-y-auto">
              {historyModalTarget.history && historyModalTarget.history.length > 0 ? (
                historyModalTarget.history.map((rec, idx) => (
                  <div key={idx} className="p-3 rounded-md bg-slate-50 border border-slate-200/80 text-[12px] space-y-1">
                    <div className="flex items-center justify-between font-semibold text-slate-800">
                      <span>{formatAED(rec.targetAmount)} ({rec.targetType})</span>
                      <span className="text-[11px] text-slate-400 font-normal">
                        {new Date(rec.updatedAt).toLocaleString()}
                      </span>
                    </div>
                    {rec.note && <p className="text-slate-600 italic">"{rec.note}"</p>}
                    <p className="text-[11px] text-slate-400">
                      Period: {new Date(rec.periodStart).toISOString().slice(0, 10)} to {new Date(rec.periodEnd).toISOString().slice(0, 10)}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-center text-slate-400 py-6 text-xs">No historical changes logged.</p>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 text-right">
              <button
                onClick={() => setHistoryModalTarget(null)}
                className="px-4 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL 4: DELETE CONFIRMATION */}
      {/* ============================================================ */}
      {deleteConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl w-full max-w-sm p-5 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <AlertCircle className="w-6 h-6 shrink-0" />
              <h4 className="text-[15px] font-bold text-slate-900">
                Confirm Deletion
              </h4>
            </div>
            <p className="text-[13px] text-slate-600">
              Are you sure you want to delete <strong>{deleteConfirmModal.name}</strong>? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setDeleteConfirmModal(null)}
                className="px-3.5 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 text-[12.5px] font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-4 py-1.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[12.5px] font-semibold cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

