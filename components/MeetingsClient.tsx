"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Calendar,
  Clock,
  Plus,
  Search,
  Filter,
  Loader2,
  Video,
  MapPin,
  CheckCircle2,
  XCircle,
  MoreVertical,
  Trash2,
  Users,
  Repeat,
  Bell,
  Check,
  X,
  ExternalLink,
  ChevronDown,
  User,
  Sparkles,
} from "lucide-react";
import {
  MeetingClientItem,
  MeetingSummaryStats,
  getMeetings,
  getMeetingsSummary,
  updateMeetingStatus,
  deleteMeeting,
} from "../app/api/client/meetings";
import {
  STATUS_CONFIG,
  MEETING_STATUSES,
  type MeetingStatus,
} from "../app/api/client/meetingConstants";
import ZohoCreateMeetingModal from "./ZohoCreateMeetingModal";
import {
  getAllAdminsForAssignment,
  AdminAssignee,
} from "../app/api/client/leads";
import { getCurrentUser, isGlobalAdmin, AuthUser } from "../app/utils/auth";
import Link from "next/link";

type MeetingTab = "all" | "today" | "upcoming" | "completed" | "cancelled";

export default function MeetingsClient() {
  const [currentUser] = useState<AuthUser | null>(() => getCurrentUser());
  const isAdmin = isGlobalAdmin(currentUser);

  // Active Tab
  const [activeTab, setActiveTab] = useState<MeetingTab>("all");

  // Data state
  const [meetings, setMeetings] = useState<MeetingClientItem[]>([]);
  const [summary, setSummary] = useState<MeetingSummaryStats>({
    total: 0,
    scheduled: 0,
    completed: 0,
    cancelled: 0,
    today: 0,
    upcoming: 0,
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [hostFilter, setHostFilter] = useState("all");
  const [admins, setAdmins] = useState<AdminAssignee[]>([]);

  // Create Modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Status Change Modal state
  const [statusModalMeeting, setStatusModalMeeting] = useState<MeetingClientItem | null>(null);
  const [targetStatus, setTargetStatus] = useState<MeetingStatus>("Completed");
  const [outcomeNotes, setOutcomeNotes] = useState("");
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Load admins
  useEffect(() => {
    getAllAdminsForAssignment()
      .then((data) => setAdmins(data || []))
      .catch((err) => console.error("Failed to load admins:", err));
  }, []);

  // Fetch Meetings
  const fetchMeetingsData = useCallback(async () => {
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

      if (hostFilter !== "all") {
        params.host = hostFilter;
      }

      // Tab specific query filters
      if (activeTab === "today") {
        params.status = "Scheduled";
        params.fromDate = startOfToday;
        params.toDate = endOfToday;
      } else if (activeTab === "upcoming") {
        params.status = "Scheduled";
        params.fromDate = endOfToday;
      } else if (activeTab === "completed") {
        params.status = "Completed";
      } else if (activeTab === "cancelled") {
        params.status = "Cancelled";
      }

      const [res, summaryData] = await Promise.all([
        getMeetings(params),
        getMeetingsSummary(),
      ]);

      setMeetings(res.meetings || []);
      setTotalPages(res.pagination?.totalPages || 1);
      setSummary(summaryData);
    } catch (err) {
      console.error("Failed to fetch meetings:", err);
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, searchQuery, hostFilter, page]);

  useEffect(() => {
    fetchMeetingsData();
  }, [fetchMeetingsData]);

  // Handle Complete / Cancel submit
  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusModalMeeting) return;

    setIsUpdatingStatus(true);
    try {
      await updateMeetingStatus(
        statusModalMeeting.id || statusModalMeeting._id,
        targetStatus,
        outcomeNotes.trim()
      );
      setStatusModalMeeting(null);
      setOutcomeNotes("");
      fetchMeetingsData();
    } catch (err: any) {
      alert(err?.message || "Failed to update meeting status");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // Handle Delete
  const handleDelete = async (meetingId: string) => {
    if (!window.confirm("Are you sure you want to delete this meeting?")) return;
    try {
      await deleteMeeting(meetingId);
      fetchMeetingsData();
    } catch (err: any) {
      alert(err?.message || "Failed to delete meeting");
    }
  };

  const formatMeetingTime = (from: string, to: string, allDay?: boolean) => {
    if (allDay) {
      return `${new Date(from).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })} (All day)`;
    }

    const fromDate = new Date(from);
    const toDate = new Date(to);

    const dateStr = fromDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    const timeStart = fromDate.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });

    const timeEnd = toDate.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });

    return `${dateStr}, ${timeStart} - ${timeEnd}`;
  };

  return (
    <div className="space-y-6">
      {/* 1. Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Video className="w-6 h-6 text-[#1976d2]" />
            Meetings & Calls
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Schedule, manage, and log outcomes for client demos, calls, and meetings
          </p>
        </div>

        <button
          onClick={() => setIsCreateOpen(true)}
          className="px-4 py-2 rounded-lg bg-[#1976d2] hover:bg-blue-700 text-white text-[13px] font-semibold flex items-center gap-2 cursor-pointer shadow-xs transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Schedule Meeting</span>
        </button>
      </div>

      {/* 2. KPI Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3.5">
        {/* All Meetings */}
        <div
          onClick={() => setActiveTab("all")}
          className={`p-4 rounded-xl border bg-white transition-all cursor-pointer ${
            activeTab === "all"
              ? "border-[#1976d2] shadow-sm ring-1 ring-blue-500/20"
              : "border-slate-200/80 hover:border-slate-300 shadow-2xs"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-slate-500">All Meetings</span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 text-[#1976d2] flex items-center justify-center">
              <Calendar className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-[24px] font-bold text-slate-900 mt-2">{summary.total}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Total across CRM</p>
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
          <p className="text-[11px] text-slate-400 mt-0.5">Scheduled for today</p>
        </div>

        {/* Upcoming */}
        <div
          onClick={() => setActiveTab("upcoming")}
          className={`p-4 rounded-xl border bg-white transition-all cursor-pointer ${
            activeTab === "upcoming"
              ? "border-indigo-500 shadow-sm ring-1 ring-indigo-500/20"
              : "border-slate-200/80 hover:border-slate-300 shadow-2xs"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-slate-500">Upcoming</span>
            <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-[24px] font-bold text-indigo-600 mt-2">{summary.upcoming}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Scheduled future</p>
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

        {/* Cancelled */}
        <div
          onClick={() => setActiveTab("cancelled")}
          className={`p-4 rounded-xl border bg-white transition-all cursor-pointer ${
            activeTab === "cancelled"
              ? "border-slate-500 shadow-sm ring-1 ring-slate-500/20"
              : "border-slate-200/80 hover:border-slate-300 shadow-2xs"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-slate-500">Cancelled</span>
            <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
              <XCircle className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-[24px] font-bold text-slate-600 mt-2">{summary.cancelled}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Cancelled / postponed</p>
        </div>
      </div>

      {/* 3. Filter Tabs & Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-3 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0">
            {[
              { id: "all", label: "All Meetings", count: summary.total },
              { id: "today", label: "Today", count: summary.today },
              { id: "upcoming", label: "Upcoming", count: summary.upcoming },
              { id: "completed", label: "Completed", count: summary.completed },
              { id: "cancelled", label: "Cancelled", count: summary.cancelled },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as MeetingTab);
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

          {/* Search & Host Filter */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5 pointer-events-none" />
              <input
                type="text"
                placeholder="Search meetings, host, lead..."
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
                value={hostFilter}
                onChange={(e) => {
                  setHostFilter(e.target.value);
                  setPage(1);
                }}
                className="pr-7 pl-2.5 py-1.5 border border-slate-200 rounded-lg text-[12.5px] text-slate-700 bg-white focus:outline-none focus:border-[#1976d2] appearance-none cursor-pointer"
              >
                <option value="all">All Hosts</option>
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

      {/* 4. Meetings Table / Cards */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
        {isLoading ? (
          <div className="py-16 text-center text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#1976d2] mb-2" />
            <span className="text-xs">Loading meetings...</span>
          </div>
        ) : meetings.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <div className="w-12 h-12 rounded-full bg-blue-50 text-[#1976d2] flex items-center justify-center mx-auto mb-3">
              <Calendar className="w-6 h-6" />
            </div>
            <h3 className="text-[15px] font-semibold text-slate-800">No meetings found</h3>
            <p className="text-[12.5px] text-slate-500 max-w-sm mx-auto mt-1">
              There are no meetings matching the selected filter or search criteria.
            </p>
            <button
              onClick={() => setIsCreateOpen(true)}
              className="mt-4 px-4 py-1.5 bg-[#1976d2] hover:bg-blue-700 text-white rounded-lg text-[12.5px] font-medium inline-flex items-center gap-1.5 shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Schedule a Meeting</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto min-w-0">
            <table className="w-full text-left text-[12.5px] border-collapse min-w-[760px]">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold text-[11px] uppercase tracking-wider">
                  <th className="py-3 px-4">Title & Details</th>
                  <th className="py-3 px-3">Related To</th>
                  <th className="py-3 px-3">Host</th>
                  <th className="py-3 px-3">Date & Time</th>
                  <th className="py-3 px-3">Participants</th>
                  <th className="py-3 px-3">Recurrence</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {meetings.map((meeting) => {
                  const mId = meeting.id || meeting._id;
                  const statusStyle = STATUS_CONFIG[meeting.status] || STATUS_CONFIG.Scheduled;

                  return (
                    <tr key={mId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 text-[13px]">
                          {meeting.title}
                        </div>
                        {meeting.location ? (
                          <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            <span>{meeting.location}</span>
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-400 mt-0.5">Online Meeting</div>
                        )}
                        {meeting.description && (
                          <p className="text-[11.5px] text-slate-500 mt-1 line-clamp-1 italic">
                            &quot;{meeting.description}&quot;
                          </p>
                        )}
                        {meeting.outcomeNotes && (
                          <div className="mt-1 p-1.5 rounded bg-emerald-50/60 border border-emerald-100 text-[11px] text-emerald-800">
                            <strong>Outcome:</strong> {meeting.outcomeNotes}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        {meeting.relatedName ? (
                          <div>
                            <span className="font-medium text-slate-800 text-[12.5px]">
                              {meeting.relatedName}
                            </span>
                            <div className="text-[10.5px] font-semibold text-blue-600 uppercase">
                              {meeting.relatedType}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[11.5px] text-slate-400">None</span>
                        )}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-[10.5px] font-bold flex items-center justify-center">
                            {meeting.host?.name ? meeting.host.name.charAt(0) : "H"}
                          </div>
                          <div>
                            <p className="text-[12px] font-medium text-slate-800">
                              {meeting.host?.name || meeting.hostName || "Host"}
                            </p>
                            {meeting.host?.email && (
                              <p className="text-[10.5px] text-slate-400">{meeting.host.email}</p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>{formatMeetingTime(meeting.from, meeting.to, meeting.allDay)}</span>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        {meeting.participants && meeting.participants.length > 0 ? (
                          <div className="flex flex-wrap gap-1 max-w-[160px]">
                            {meeting.participants.map((p, idx) => (
                              <span
                                key={idx}
                                className="inline-block bg-slate-100 text-slate-700 text-[10.5px] px-1.5 py-0.5 rounded"
                              >
                                {p}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">None</span>
                        )}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="space-y-0.5">
                          {meeting.repeat && meeting.repeat !== "None" && (
                            <div className="flex items-center gap-1 text-[11px] text-indigo-600 font-medium">
                              <Repeat className="w-3 h-3" />
                              <span>{meeting.repeat}</span>
                            </div>
                          )}
                          {meeting.reminder && meeting.reminder !== "None" && (
                            <div className="flex items-center gap-1 text-[11px] text-amber-600">
                              <Bell className="w-3 h-3" />
                              <span>{meeting.reminder}</span>
                            </div>
                          )}
                          {(!meeting.repeat || meeting.repeat === "None") &&
                            (!meeting.reminder || meeting.reminder === "None") && (
                              <span className="text-[11px] text-slate-400">No recurrence</span>
                            )}
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusStyle.badge}`}
                        >
                          {meeting.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {meeting.status === "Scheduled" && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setStatusModalMeeting(meeting);
                                  setTargetStatus("Completed");
                                  setOutcomeNotes("");
                                }}
                                title="Mark as Completed"
                                className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-semibold text-[11.5px] flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                <Check className="w-3 h-3" />
                                <span>Complete</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setStatusModalMeeting(meeting);
                                  setTargetStatus("Cancelled");
                                  setOutcomeNotes("");
                                }}
                                title="Cancel Meeting"
                                className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 hover:bg-slate-200 font-medium text-[11.5px] flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                                <span>Cancel</span>
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDelete(mId)}
                            title="Delete Meeting"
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

      {/* Zoho Create Meeting Modal */}
      <ZohoCreateMeetingModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onMeetingCreated={() => {
          fetchMeetingsData();
        }}
      />

      {/* Status Modal (Complete / Cancel) */}
      {statusModalMeeting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-lg shadow-xl border border-slate-200 max-w-md w-full overflow-hidden p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h4 className="text-[14px] font-semibold text-slate-800">
                Mark Meeting as {targetStatus}
              </h4>
              <button
                type="button"
                onClick={() => setStatusModalMeeting(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleStatusSubmit} className="pt-4 space-y-3">
              <div>
                <p className="text-[12.5px] text-slate-600 mb-1">
                  Meeting: <span className="font-semibold text-slate-800">{statusModalMeeting.title}</span>
                </p>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-slate-600 mb-1">
                  {targetStatus === "Completed" ? "Meeting Outcome / Discussion Notes" : "Cancellation Reason"}
                </label>
                <textarea
                  rows={3}
                  value={outcomeNotes}
                  onChange={(e) => setOutcomeNotes(e.target.value)}
                  placeholder={
                    targetStatus === "Completed"
                      ? "Enter what was discussed, next steps, client feedback..."
                      : "Enter reason for cancellation..."
                  }
                  className="w-full px-3 py-2 border border-slate-200 rounded text-[12.5px] focus:outline-none focus:border-[#1976d2] resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStatusModalMeeting(null)}
                  className="px-4 py-1.5 border border-slate-300 rounded text-[12.5px] text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingStatus}
                  className={`px-4 py-1.5 rounded text-[12.5px] font-medium text-white flex items-center gap-1.5 ${
                    targetStatus === "Completed"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-slate-700 hover:bg-slate-800"
                  }`}
                >
                  {isUpdatingStatus && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Confirm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

