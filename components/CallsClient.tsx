"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneOutgoing,
  Calendar,
  Clock,
  Plus,
  Search,
  Filter,
  Loader2,
  Trash2,
  Check,
  X,
  ChevronDown,
  User,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
} from "lucide-react";
import {
  CallClientItem,
  CallSummaryStats,
  getCalls,
  getCallsSummary,
  updateCallStatus,
  deleteCall,
} from "../app/api/client/calls";
import {
  STATUS_CONFIG,
  CALL_TYPES,
  CALL_RESULTS,
  type CallStatus,
  type CallType,
} from "../app/api/client/callConstants";
import ZohoCallModal from "./ZohoCallModal";
import {
  getAllAdminsForAssignment,
  AdminAssignee,
} from "../app/api/client/leads";
import { getCurrentUser, isGlobalAdmin, AuthUser } from "../app/utils/auth";

type CallTab = "all" | "today" | "scheduled" | "completed" | "cancelled";

export default function CallsClient() {
  const [currentUser] = useState<AuthUser | null>(() => getCurrentUser());
  const isAdmin = isGlobalAdmin(currentUser);

  // Active Tab
  const [activeTab, setActiveTab] = useState<CallTab>("all");

  // Data state
  const [calls, setCalls] = useState<CallClientItem[]>([]);
  const [summary, setSummary] = useState<CallSummaryStats>({
    total: 0,
    scheduled: 0,
    completed: 0,
    cancelled: 0,
    today: 0,
    overdue: 0,
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [callTypeFilter, setCallTypeFilter] = useState("all");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [admins, setAdmins] = useState<AdminAssignee[]>([]);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"schedule" | "log">("schedule");

  // Log Outcome Modal State
  const [completeCallItem, setCompleteCallItem] = useState<CallClientItem | null>(null);
  const [durationMins, setDurationMins] = useState(2);
  const [durationSecs, setDurationSecs] = useState(0);
  const [callResult, setCallResult] = useState("Interested");
  const [completionNotes, setCompletionNotes] = useState("");
  const [isSubmittingComplete, setIsSubmittingComplete] = useState(false);

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Load admins for filter
  useEffect(() => {
    getAllAdminsForAssignment()
      .then((data) => setAdmins(data || []))
      .catch((err) => console.error("Failed to load admins:", err));
  }, []);

  // Fetch Calls
  const fetchCallsData = useCallback(async () => {
    setIsLoading(true);
    try {
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).toISOString();

      const params: any = {
        page,
        limit: 50,
      };

      if (searchQuery.trim()) {
        params.search = searchQuery.trim();
      }

      if (callTypeFilter !== "all") {
        params.callType = callTypeFilter;
      }

      if (ownerFilter !== "all") {
        params.owner = ownerFilter;
      }

      // Tab specific filters
      if (activeTab === "today") {
        params.fromDate = startOfToday;
        params.toDate = endOfToday;
      } else if (activeTab === "scheduled") {
        params.status = "Scheduled";
      } else if (activeTab === "completed") {
        params.status = "Completed";
      } else if (activeTab === "cancelled") {
        params.status = "Cancelled";
      }

      const [res, summaryData] = await Promise.all([
        getCalls(params),
        getCallsSummary(),
      ]);

      setCalls(res.calls || []);
      setTotalPages(res.pagination?.totalPages || 1);
      setSummary(summaryData);
    } catch (err) {
      console.error("Failed to fetch calls:", err);
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, searchQuery, callTypeFilter, ownerFilter, page]);

  useEffect(() => {
    fetchCallsData();
  }, [fetchCallsData]);

  const handleOpenModal = (mode: "schedule" | "log") => {
    setModalMode(mode);
    setIsModalOpen(true);
  };

  const handleCompleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completeCallItem) return;

    setIsSubmittingComplete(true);
    try {
      await updateCallStatus(completeCallItem.id || completeCallItem._id, "Completed", {
        callDurationMinutes: durationMins,
        callDurationSeconds: durationSecs,
        callResult,
        notes: completionNotes.trim() || undefined,
      });
      setCompleteCallItem(null);
      setCompletionNotes("");
      fetchCallsData();
    } catch (err: any) {
      alert(err?.message || "Failed to complete call");
    } finally {
      setIsSubmittingComplete(false);
    }
  };

  const handleDelete = async (callId: string) => {
    if (!window.confirm("Are you sure you want to delete this call record?")) return;
    try {
      await deleteCall(callId);
      fetchCallsData();
    } catch (err: any) {
      alert(err?.message || "Failed to delete call");
    }
  };

  const formatDuration = (mins?: number, secs?: number, totalSecs?: number) => {
    const total = totalSecs ?? ((mins || 0) * 60 + (secs || 0));
    if (!total || total === 0) return "-";
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}m ${s > 0 ? `${s}s` : ""}`;
  };

  const formatCallDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <PhoneCall className="w-6 h-6 text-[#1976d2]" />
            Calls & Follow-ups
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Schedule future calls, log outbound customer touchpoints, and track call outcomes
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => handleOpenModal("schedule")}
            className="px-4 py-2 rounded-lg bg-[#1976d2] hover:bg-blue-700 text-white text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
          >
            <Calendar className="w-4 h-4" />
            <span>Schedule a Call</span>
          </button>

          <button
            onClick={() => handleOpenModal("log")}
            className="px-4 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
          >
            <Phone className="w-4 h-4 text-emerald-600" />
            <span>Log a Call</span>
          </button>
        </div>
      </div>

      {/* 2. KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3.5">
        {/* Total Calls */}
        <div
          onClick={() => setActiveTab("all")}
          className={`p-4 rounded-xl border bg-white transition-all cursor-pointer ${
            activeTab === "all"
              ? "border-[#1976d2] shadow-sm ring-1 ring-blue-500/20"
              : "border-slate-200/80 hover:border-slate-300 shadow-2xs"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-slate-500">Total Calls</span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 text-[#1976d2] flex items-center justify-center">
              <Phone className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-[24px] font-bold text-slate-900 mt-2">{summary.total}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Across Decimal CRM</p>
        </div>

        {/* Today */}
        <div
          onClick={() => setActiveTab("today")}
          className={`p-4 rounded-xl border bg-white transition-all cursor-pointer ${
            activeTab === "today"
              ? "border-amber-500 shadow-sm ring-1 ring-amber-500/20"
              : "border-slate-200/80 hover:border-slate-300 shadow-2xs"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-slate-500">Today</span>
            <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-[24px] font-bold text-amber-600 mt-2">{summary.today}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Scheduled or logged today</p>
        </div>

        {/* Scheduled */}
        <div
          onClick={() => setActiveTab("scheduled")}
          className={`p-4 rounded-xl border bg-white transition-all cursor-pointer ${
            activeTab === "scheduled"
              ? "border-indigo-500 shadow-sm ring-1 ring-indigo-500/20"
              : "border-slate-200/80 hover:border-slate-300 shadow-2xs"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-slate-500">Scheduled</span>
            <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Calendar className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-[24px] font-bold text-indigo-600 mt-2">{summary.scheduled}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Pending follow-ups</p>
        </div>

        {/* Completed */}
        <div
          onClick={() => setActiveTab("completed")}
          className={`p-4 rounded-xl border bg-white transition-all cursor-pointer ${
            activeTab === "completed"
              ? "border-emerald-500 shadow-sm ring-1 ring-emerald-500/20"
              : "border-slate-200/80 hover:border-slate-300 shadow-2xs"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-slate-500">Completed</span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-[24px] font-bold text-emerald-600 mt-2">{summary.completed}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Held & logged</p>
        </div>

        {/* Overdue */}
        <div
          className="p-4 rounded-xl border border-slate-200/80 bg-white shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-slate-500">Overdue</span>
            <div className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-[24px] font-bold text-rose-600 mt-2">{summary.overdue}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Past scheduled time</p>
        </div>
      </div>

      {/* 3. Filter Tabs & Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-3 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0">
            {[
              { id: "all", label: "All Calls", count: summary.total },
              { id: "today", label: "Today", count: summary.today },
              { id: "scheduled", label: "Scheduled", count: summary.scheduled },
              { id: "completed", label: "Completed", count: summary.completed },
              { id: "cancelled", label: "Cancelled", count: summary.cancelled },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as CallTab);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === tab.id
                    ? "bg-[#1976d2] text-white shadow-xs font-semibold"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    activeTab === tab.id
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Search & Filters */}
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5 pointer-events-none" />
              <input
                type="text"
                placeholder="Search subject, contact, notes..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-[12.5px] focus:outline-none focus:border-[#1976d2] bg-slate-50/50"
              />
            </div>

            <div className="relative">
              <select
                value={callTypeFilter}
                onChange={(e) => {
                  setCallTypeFilter(e.target.value);
                  setPage(1);
                }}
                className="pr-7 pl-2.5 py-1.5 border border-slate-200 rounded-lg text-[12.5px] text-slate-700 bg-white focus:outline-none focus:border-[#1976d2] appearance-none cursor-pointer"
              >
                <option value="all">All Types</option>
                <option value="Outbound">Outbound</option>
                <option value="Inbound">Inbound</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
            </div>

            <div className="relative">
              <select
                value={ownerFilter}
                onChange={(e) => {
                  setOwnerFilter(e.target.value);
                  setPage(1);
                }}
                className="pr-7 pl-2.5 py-1.5 border border-slate-200 rounded-lg text-[12.5px] text-slate-700 bg-white focus:outline-none focus:border-[#1976d2] appearance-none cursor-pointer"
              >
                <option value="all">All Owners</option>
                {admins.map((adm) => (
                  <option key={adm.id} value={adm.id}>
                    {adm.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
            </div>
          </div>
        </div>
      </div>

      {/* 4. Calls Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
        {isLoading ? (
          <div className="py-16 text-center text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#1976d2] mb-2" />
            <span className="text-xs">Loading calls...</span>
          </div>
        ) : calls.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-12 h-12 rounded-full bg-blue-50 text-[#1976d2] flex items-center justify-center mx-auto mb-3">
              <PhoneCall className="w-6 h-6" />
            </div>
            <h3 className="text-[15px] font-semibold text-slate-800">No calls found</h3>
            <p className="text-[12.5px] text-slate-500 max-w-sm mx-auto mt-1">
              No calls matching the current filter or search criteria.
            </p>
            <div className="flex justify-center gap-2 mt-4">
              <button
                onClick={() => handleOpenModal("schedule")}
                className="px-4 py-1.5 bg-[#1976d2] hover:bg-blue-700 text-white rounded-lg text-[12.5px] font-medium inline-flex items-center gap-1.5 shadow-2xs"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Schedule a Call</span>
              </button>
              <button
                onClick={() => handleOpenModal("log")}
                className="px-4 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg text-[12.5px] font-medium inline-flex items-center gap-1.5 shadow-2xs"
              >
                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                <span>Log a Call</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto min-w-0">
            <table className="w-full text-left text-[12.5px] border-collapse min-w-[760px]">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-4">Subject & Details</th>
                  <th className="py-3 px-3">Call For</th>
                  <th className="py-3 px-3">Type</th>
                  <th className="py-3 px-3">Call Owner</th>
                  <th className="py-3 px-3">Start Time</th>
                  <th className="py-3 px-3">Duration</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {calls.map((call) => {
                  const cId = call.id || call._id;
                  const statusStyle = STATUS_CONFIG[call.callStatus] || STATUS_CONFIG.Scheduled;

                  return (
                    <tr key={cId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 text-[13px]">
                          {call.subject}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          {call.callPurpose && (
                            <span className="text-[11px] font-medium text-blue-600 bg-blue-50 px-1.5 py-0.2 rounded">
                              {call.callPurpose}
                            </span>
                          )}
                          {call.callResult && (
                            <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded">
                              Outcome: {call.callResult}
                            </span>
                          )}
                        </div>
                        {call.notes && (
                          <p className="text-[11.5px] text-slate-500 mt-1 line-clamp-1 italic">
                            &quot;{call.notes}&quot;
                          </p>
                        )}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        {call.relatedName ? (
                          <div>
                            <span className="font-medium text-slate-800 text-[12.5px]">
                              {call.relatedName}
                            </span>
                            <div className="text-[10.5px] font-semibold text-blue-600 uppercase">
                              {call.callFor}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[11.5px] text-slate-400">None</span>
                        )}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-700">
                          {call.callType === "Inbound" ? (
                            <PhoneIncoming className="w-3.5 h-3.5 text-blue-500" />
                          ) : (
                            <PhoneOutgoing className="w-3.5 h-3.5 text-emerald-600" />
                          )}
                          <span>{call.callType}</span>
                        </span>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-[10.5px] font-bold flex items-center justify-center">
                            {call.callOwner?.name ? call.callOwner.name.charAt(0) : "O"}
                          </div>
                          <div>
                            <p className="text-[12px] font-medium text-slate-800">
                              {call.callOwner?.name || call.callOwnerName || "Owner"}
                            </p>
                            {call.callOwner?.email && (
                              <p className="text-[10.5px] text-slate-400">{call.callOwner.email}</p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap text-slate-700 font-medium">
                        {formatCallDate(call.callStartTime)}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap text-slate-600 font-medium">
                        {formatDuration(call.callDurationMinutes, call.callDurationSeconds, call.callDuration)}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusStyle.badge}`}
                        >
                          {call.callStatus}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {call.callStatus === "Scheduled" && (
                            <button
                              type="button"
                              onClick={() => {
                                setCompleteCallItem(call);
                                setDurationMins(2);
                                setDurationSecs(0);
                                setCallResult("Interested");
                                setCompletionNotes("");
                              }}
                              title="Log Call Outcome"
                              className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold text-[11.5px] flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Check className="w-3 h-3" />
                              <span>Log Outcome</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDelete(cId)}
                            title="Delete Call"
                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Zoho Call Modal */}
      <ZohoCallModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        mode={modalMode}
        onCallSaved={() => fetchCallsData()}
      />

      {/* Complete / Log Outcome Modal for Scheduled Call */}
      {completeCallItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-lg shadow-xl border border-slate-200 max-w-md w-full overflow-hidden p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h4 className="text-[14px] font-semibold text-slate-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Log Call Outcome
              </h4>
              <button
                type="button"
                onClick={() => setCompleteCallItem(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCompleteSubmit} className="pt-4 space-y-3.5">
              <div>
                <p className="text-[12.5px] text-slate-600">
                  Call: <span className="font-semibold text-slate-800">{completeCallItem.subject}</span>
                </p>
              </div>

              {/* Call Duration */}
              <div>
                <label className="block text-[12px] font-medium text-slate-600 mb-1">
                  Call Duration
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    value={durationMins}
                    onChange={(e) => setDurationMins(parseInt(e.target.value, 10) || 0)}
                    className="w-16 px-2 py-1 border border-slate-200 rounded text-[12.5px] text-center"
                  />
                  <span className="text-[12px] text-slate-500">minutes</span>
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={durationSecs}
                    onChange={(e) => setDurationSecs(parseInt(e.target.value, 10) || 0)}
                    className="w-16 px-2 py-1 border border-slate-200 rounded text-[12.5px] text-center"
                  />
                  <span className="text-[12px] text-slate-500">seconds</span>
                </div>
              </div>

              {/* Call Result */}
              <div>
                <label className="block text-[12px] font-medium text-slate-600 mb-1">
                  Call Result
                </label>
                <select
                  value={callResult}
                  onChange={(e) => setCallResult(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-[12.5px] focus:outline-none focus:border-[#1976d2] bg-white"
                >
                  {CALL_RESULTS.map((res) => (
                    <option key={res} value={res}>{res}</option>
                  ))}
                </select>
              </div>

              {/* Discussion Notes */}
              <div>
                <label className="block text-[12px] font-medium text-slate-600 mb-1">
                  Discussion Notes & Next Action
                </label>
                <textarea
                  rows={3}
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(e.target.value)}
                  placeholder="Summary of discussion, client interest level, follow-up date..."
                  className="w-full px-3 py-2 border border-slate-200 rounded text-[12.5px] focus:outline-none focus:border-[#1976d2] resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCompleteCallItem(null)}
                  className="px-4 py-1.5 border border-slate-300 rounded text-[12.5px] text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingComplete}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[12.5px] font-medium flex items-center gap-1.5"
                >
                  {isSubmittingComplete && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Mark Completed
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

