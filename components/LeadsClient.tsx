"use client";

import React, { useState, useEffect, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import DashboardShell from "./DashboardShell";
import {
  Search,
  Plus,
  Filter,
  ArrowUpDown,
  CheckSquare,
  Square,
  ChevronDown,
  ChevronRight,
  User,
  Edit,
  Trash2,
  Share2,
  Building2,
  Loader2,
  CheckCircle,
  AlertCircle,
  X,
  ChevronLeft,
  List,
  Kanban,
  LayoutGrid,
  Clock,
  MoreHorizontal,
  FileText,
  SlidersHorizontal,
  Layers,
  Check,
  Upload,
  Download,
  FileSpreadsheet,
  FileCheck,
  RefreshCw,
} from "lucide-react";
import {
  Lead,
  AdminAssignee,
  GetLeadsResponse,
  LeadQueryParams,
  LEAD_STATUSES,
  LeadStatus,
  getLeadsClient,
  getAllLeadsForExport,
  deleteLead,
  reassignLeadOwnerApi,
  updateLeadStatusApi,
  getAllAdminsForAssignment,
} from "../app/api/client/leads";
import {
  getCurrentUser,
  isGlobalAdmin,
  isLeadOwnedByUser,
  AuthUser,
} from "../app/utils/auth";
import LeadNotesSection from "./LeadNotesSection";
import ImportLeadsModal from "./ImportLeadsModal";
import {
  generateCsvString,
  downloadCsvFile,
  SAMPLE_LEADS_CSV,
} from "../utils/csv";

interface LeadsClientProps {
  initialData?: GetLeadsResponse;
  initialFilters?: LeadQueryParams;
}

export default function LeadsClient({
  initialData,
  initialFilters,
}: LeadsClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // Server-driven data states
  const [leads, setLeads] = useState<Lead[]>(initialData?.leads || []);
  const [totalRecords, setTotalRecords] = useState<number>(initialData?.totalRecords ?? 20);
  const [totalPages, setTotalPages] = useState<number>(initialData?.totalPages ?? 1);
  const [currentPage, setCurrentPage] = useState<number>(initialData?.currentPage ?? 1);
  const [limit, setLimit] = useState<number>(initialData?.limit ?? 20);

  // Admins & Auth
  const [admins, setAdmins] = useState<AdminAssignee[]>([]);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => getCurrentUser());
  const isAdmin = isGlobalAdmin(currentUser);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Server-driven filters state
  const [searchTerm, setSearchTerm] = useState(initialFilters?.search || "");
  const [activeTab, setActiveTab] = useState<string>(initialFilters?.tab || "all");
  const [filterOwner, setFilterOwner] = useState<string>(initialFilters?.leadOwner || "all");
  const [filterStatus, setFilterStatus] = useState<string>(initialFilters?.status || initialFilters?.leadStatus || "all");
  const [filterSource, setFilterSource] = useState<string>(initialFilters?.leadSource || "all");
  const [filterIndustry, setFilterIndustry] = useState<string>(initialFilters?.industry || "all");

  const [showFilterSidebar, setShowFilterSidebar] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Status Update Modal
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [leadToUpdateStatus, setLeadToUpdateStatus] = useState<Lead | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>("Not Contacted");
  const [statusUpdating, setStatusUpdating] = useState(false);

  // Reassign Modal
  const [reassignModalOpen, setReassignModalOpen] = useState(false);
  const [leadToReassign, setLeadToReassign] = useState<Lead | null>(null);
  const [newOwnerAdmin, setNewOwnerAdmin] = useState<string>("");

  // Delete Confirm Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [leadToDelete, setLeadToDelete] = useState<Lead | null>(null);

  // Quick Notes Modal
  const [notesModalOpen, setNotesModalOpen] = useState(false);
  const [leadForNotes, setLeadForNotes] = useState<Lead | null>(null);

  const handleOpenNotesModal = (lead: Lead) => {
    setLeadForNotes(lead);
    setNotesModalOpen(true);
  };

  // Toast notification
  const [notification, setNotification] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);

  // CSV Export & Import States
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [splitDropdownOpen, setSplitDropdownOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Export Leads as CSV
  const handleExportCsv = async (mode: "all" | "selected" = "all") => {
    setExporting(true);
    setSplitDropdownOpen(false);
    setMoreMenuOpen(false);

    try {
      let leadsToExport: Lead[] = [];

      if (mode === "selected" && selectedIds.length > 0) {
        leadsToExport = leads.filter((l) => selectedIds.includes(l.id));
      } else {
        showToast("info", "Preparing CSV export...");
        leadsToExport = await getAllLeadsForExport({
          search: searchTerm,
          status: filterStatus,
          leadOwner: filterOwner,
          leadSource: filterSource,
          industry: filterIndustry,
          tab: activeTab,
        });

        // Fallback to loaded leads if API returns empty
        if (leadsToExport.length === 0 && leads.length > 0) {
          leadsToExport = leads;
        }
      }

      if (leadsToExport.length === 0) {
        showToast("error", "No leads available to export.");
        return;
      }

      const columns = [
        { key: "name", label: "Lead Name" },
        { key: "firstName", label: "First Name" },
        { key: "lastName", label: "Last Name" },
        { key: "email", label: "Email" },
        { key: "phoneNumber", label: "Phone Number" },
        { key: "company", label: "Company" },
        { key: "companyDesignation", label: "Designation" },
        { key: "industry", label: "Industry" },
        { key: "leadSource", label: "Lead Source" },
        { key: "leadStatus", label: "Lead Status" },
        { key: "leadStage", label: "Lead Stage" },
        { key: "leadOwner", label: "Lead Owner" },
        { key: "street", label: "Street" },
        { key: "city", label: "City" },
        { key: "state", label: "State" },
        { key: "country", label: "Country" },
        { key: "zipCode", label: "Zip Code" },
        { key: "notes", label: "Notes" },
        {
          key: "createdAt",
          label: "Created Date",
          format: (val: any) => (val ? new Date(val).toLocaleDateString() : ""),
        },
      ];

      const csvString = generateCsvString(leadsToExport, columns);
      const dateStr = new Date().toISOString().slice(0, 10);
      const filename = `leads_export_${mode === "selected" ? "selected_" : ""}${dateStr}.csv`;

      downloadCsvFile(filename, csvString);
      showToast(
        "success",
        `Successfully exported ${leadsToExport.length} lead${leadsToExport.length > 1 ? "s" : ""} to CSV!`
      );
    } catch (err: any) {
      console.error("Export error:", err);
      showToast("error", "Failed to generate CSV export.");
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadSampleCsv = () => {
    setSplitDropdownOpen(false);
    setMoreMenuOpen(false);
    downloadCsvFile("sample_leads_template.csv", SAMPLE_LEADS_CSV);
    showToast("success", "Sample leads CSV template downloaded!");
  };

  // Industry options
  const industryOptions = [
    "-None-",
    "Technology",
    "Finance & Banking",
    "Healthcare & Life Sciences",
    "Real Estate & Construction",
    "Education & Training",
    "Manufacturing",
    "Retail & E-commerce",
    "Professional Consulting",
    "Fitness & Wellness",
    "Hospitality & Tourism",
    "Automotive & Transport",
    "Other",
  ];

  // Status styling helpers
  const getStatusBadgeStyle = (status?: string) => {
    switch (status) {
      case "Not Contacted":
      case "Not Reachable":
        return "bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200";
      case "Contacted":
        return "bg-sky-50 text-sky-700 border-sky-300 hover:bg-sky-100";
      case "Qualified":
        return "bg-indigo-50 text-indigo-700 border-indigo-300 hover:bg-indigo-100";
      case "Demo To be Fixed":
        return "bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100";
      case "Demo Fixed":
        return "bg-purple-50 text-purple-700 border-purple-300 hover:bg-purple-100";
      case "Demo Completed":
        return "bg-violet-50 text-violet-700 border-violet-300 hover:bg-violet-100";
      case "Proposal Send":
        return "bg-blue-50 text-blue-700 border-blue-300 hover:bg-blue-100";
      case "Follow up":
        return "bg-orange-50 text-orange-800 border-orange-300 hover:bg-orange-100";
      case "Negotiation":
        return "bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100";
      case "Closed Deal":
        return "bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100 font-medium";
      case "Lost Lead":
        return "bg-rose-50 text-rose-800 border-rose-300 hover:bg-rose-100 font-medium";
      case "Junk Lead":
        return "bg-zinc-100 text-zinc-700 border-zinc-300 hover:bg-zinc-200";
      case "Not Qualified":
        return "bg-stone-100 text-stone-700 border-stone-300 hover:bg-stone-200";
      case "Meeting to be fixed":
        return "bg-cyan-50 text-cyan-700 border-cyan-300 hover:bg-cyan-100";
      case "Meeting completed":
        return "bg-teal-50 text-teal-800 border-teal-300 hover:bg-teal-100";
      default:
        return "bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100";
    }
  };

  const getStatusDotColor = (status?: string) => {
    switch (status) {
      case "Not Contacted":
      case "Not Reachable":
        return "bg-slate-400";
      case "Contacted":
        return "bg-sky-500";
      case "Qualified":
        return "bg-indigo-500";
      case "Demo To be Fixed":
        return "bg-amber-500";
      case "Demo Fixed":
        return "bg-purple-500";
      case "Demo Completed":
        return "bg-violet-500";
      case "Proposal Send":
        return "bg-blue-500";
      case "Follow up":
        return "bg-orange-500";
      case "Negotiation":
        return "bg-amber-600";
      case "Closed Deal":
        return "bg-emerald-500";
      case "Lost Lead":
        return "bg-rose-500";
      case "Junk Lead":
        return "bg-zinc-500";
      case "Not Qualified":
        return "bg-stone-500";
      case "Meeting to be fixed":
        return "bg-cyan-500";
      case "Meeting completed":
        return "bg-teal-500";
      default:
        return "bg-blue-500";
    }
  };

  // Lead status options (15 exact statuses from schema)
  const statusOptions = ["-None-", ...LEAD_STATUSES];

  // Lead source options
  const sourceOptions = [
    "-None-",
    "Meta Paid Ads",
    "Google Ads",
    "Website",
    "Referral",
    "Cold Call",
    "LinkedIn",
    "Advertisement",
    "Social Media",
    "Partner",
    "Event / Conference",
    "Email Campaign",
    "Other",
  ];

  const showToast = (type: "success" | "error" | "info", message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  // Load admins and sync props
  useEffect(() => {
    getAllAdminsForAssignment().then(setAdmins);
    const user = getCurrentUser();
    setCurrentUser(user);
    if (user && !isGlobalAdmin(user)) {
      const ownerVal = user.name || user.id || "my-leads";
      setFilterOwner(ownerVal);
    }
  }, []);

  useEffect(() => {
    if (initialData) {
      const isSuper = isGlobalAdmin(currentUser);
      let dataLeads = initialData.leads || [];

      if (!isSuper && currentUser) {
        dataLeads = dataLeads.filter((l) => isLeadOwnedByUser(l, currentUser));
        setLeads(dataLeads);
        setTotalRecords(dataLeads.length);
        setTotalPages(Math.max(1, Math.ceil(dataLeads.length / limit)));
      } else {
        setLeads(dataLeads);
        setTotalRecords(initialData.totalRecords ?? dataLeads.length);
        setTotalPages(initialData.totalPages ?? 1);
      }
      setCurrentPage(initialData.currentPage ?? 1);
      setLimit(initialData.limit ?? 20);
    }
  }, [initialData, currentUser, limit]);

  // Execute server API call with query parameters
  const executeServerFetch = async (overrideParams?: Partial<LeadQueryParams>) => {
    setLoading(true);
    const user = currentUser || getCurrentUser();
    const userIsAdmin = isGlobalAdmin(user);

    // If sub-admin, lock leadOwner to their identity so they can ONLY see their assigned leads
    const effectiveOwner = !userIsAdmin && user
      ? (user.name || user.id || "my-leads")
      : (overrideParams?.leadOwner ?? filterOwner);

    const query: LeadQueryParams = {
      page: overrideParams?.page ?? currentPage,
      limit: overrideParams?.limit ?? limit,
      search: overrideParams?.search ?? searchTerm,
      status: overrideParams?.status ?? filterStatus,
      leadOwner: effectiveOwner,
      leadSource: overrideParams?.leadSource ?? filterSource,
      industry: overrideParams?.industry ?? filterIndustry,
      tab: overrideParams?.tab ?? activeTab,
    };

    try {
      const res = await getLeadsClient(query);
      let receivedLeads = res.leads || [];

      if (!userIsAdmin && user) {
        // Double-check on client side: strictly filter to sub-admin's leads
        receivedLeads = receivedLeads.filter((lead) => isLeadOwnedByUser(lead, user));
        setLeads(receivedLeads);
        setTotalRecords(receivedLeads.length);
        setTotalPages(Math.max(1, Math.ceil(receivedLeads.length / limit)));
      } else {
        setLeads(receivedLeads);
        setTotalRecords(res.totalRecords ?? receivedLeads.length);
        setTotalPages(res.totalPages ?? 1);
      }

      setCurrentPage(res.currentPage || 1);
      setLimit(res.limit || limit);

      const searchUrlParams = new URLSearchParams();
      if (query.page && query.page !== 1 && query.page !== "1") searchUrlParams.set("page", String(query.page));
      if (query.search) searchUrlParams.set("search", query.search);
      if (query.status && query.status !== "all") searchUrlParams.set("status", query.status);
      if (userIsAdmin && query.leadOwner && query.leadOwner !== "all") searchUrlParams.set("leadOwner", query.leadOwner);
      if (query.leadSource && query.leadSource !== "all") searchUrlParams.set("leadSource", query.leadSource);
      if (query.industry && query.industry !== "all") searchUrlParams.set("industry", query.industry);
      if (query.tab && query.tab !== "all") searchUrlParams.set("tab", query.tab);

      const newUrl = `/leads${searchUrlParams.toString() ? `?${searchUrlParams.toString()}` : ""}`;
      window.history.replaceState(null, "", newUrl);
    } catch (err: any) {
      console.error("Failed to query leads from server:", err);
      showToast("error", "Failed to fetch leads from server.");
    } finally {
      setLoading(false);
    }
  };

  // Debounced search handler
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchTerm !== (initialFilters?.search || "")) {
        executeServerFetch({ search: searchTerm, page: 1 });
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const handleOwnerChange = (newOwner: string) => {
    if (!isAdmin) return; // Sub-admins can only see their own leads
    setFilterOwner(newOwner);
    executeServerFetch({ leadOwner: newOwner, page: 1 });
  };

  const handleStatusChange = (newStatus: string) => {
    setFilterStatus(newStatus);
    executeServerFetch({ status: newStatus, page: 1 });
  };

  const handleSourceChange = (newSource: string) => {
    setFilterSource(newSource);
    executeServerFetch({ leadSource: newSource, page: 1 });
  };

  const handleIndustryChange = (newIndustry: string) => {
    setFilterIndustry(newIndustry);
    executeServerFetch({ industry: newIndustry, page: 1 });
  };

  const handleTabChange = (newTab: string) => {
    setActiveTab(newTab);
    executeServerFetch({ tab: newTab, page: 1 });
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    setCurrentPage(newPage);
    executeServerFetch({ page: newPage });
  };

  const handleOpenCreatePage = () => {
    router.push("/leads/create");
  };

  const handleOpenEditPage = (lead: Lead) => {
    router.push(`/leads/create?id=${lead.id}`);
  };

  const handleOpenStatusModal = (lead: Lead) => {
    setLeadToUpdateStatus(lead);
    setSelectedStatus(lead.leadStatus || "Not Contacted");
    setStatusModalOpen(true);
  };

  const handleConfirmStatusUpdate = async (statusToSet?: string) => {
    const status = statusToSet || selectedStatus;
    if (!leadToUpdateStatus || !status) return;

    try {
      setStatusUpdating(true);
      await updateLeadStatusApi(leadToUpdateStatus.id, status);

      // Immediately update in local state without full reload
      setLeads((prev) =>
        prev.map((l) =>
          l.id === leadToUpdateStatus.id
            ? { ...l, leadStatus: status, status }
            : l
        )
      );

      showToast(
        "success",
        `Lead status updated to "${status}" for ${leadToUpdateStatus.name}.`
      );
      setStatusModalOpen(false);
      setLeadToUpdateStatus(null);
    } catch (err: any) {
      showToast("error", err?.message || "Failed to update lead status.");
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleOpenReassign = (lead: Lead) => {
    if (!isAdmin) {
      showToast("error", "Only the Main Admin can reassign lead owners.");
      return;
    }
    setLeadToReassign(lead);
    setNewOwnerAdmin(lead.leadOwner || (admins[0]?.name ?? "Super Admin"));
    setReassignModalOpen(true);
  };

  const handleConfirmReassign = async () => {
    if (!isAdmin) {
      showToast("error", "Only the Main Admin can reassign lead owners.");
      return;
    }
    if (!leadToReassign || !newOwnerAdmin) return;
    try {
      setActionLoading(true);
      await reassignLeadOwnerApi(leadToReassign.id, newOwnerAdmin);
      showToast(
        "success",
        `Lead assigned to ${newOwnerAdmin}. ${newOwnerAdmin} is now the lead owner!`
      );
      setReassignModalOpen(false);
      setLeadToReassign(null);
      await executeServerFetch();
    } catch (err: any) {
      showToast("error", err.message || "Failed to reassign lead.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenDelete = (lead: Lead) => {
    setLeadToDelete(lead);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!leadToDelete) return;
    try {
      setActionLoading(true);
      await deleteLead(leadToDelete.id);
      showToast("success", `Lead record "${leadToDelete.name}" deleted.`);
      setDeleteModalOpen(false);
      setLeadToDelete(null);
      await executeServerFetch();
    } catch (err: any) {
      showToast("error", err.message || "Failed to delete lead.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleSelectAll = () => {
    if (selectedIds.length === leads.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(leads.map((l) => l.id));
    }
  };

  const handleToggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const startRecord = totalRecords === 0 ? 0 : (currentPage - 1) * limit + 1;
  const endRecord = Math.min(currentPage * limit, totalRecords);

  return (
    <DashboardShell title="Leads" subtitle="Zoho CRM Record View">
      <div className="w-full flex flex-col flex-1 min-w-0 select-none">
        
        {/* Toast Notification */}
        {notification && (
          <div
            className={`fixed top-4 right-4 z-50 p-3 rounded-md border flex items-center justify-between text-[12.5px] shadow-lg animate-fadeIn ${
              notification.type === "success"
                ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                : notification.type === "info"
                ? "bg-blue-50 border-blue-300 text-blue-800"
                : "bg-rose-50 border-rose-300 text-rose-800"
            }`}
          >
            <div className="flex items-center gap-2">
              {notification.type === "success" ? (
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-blue-600 shrink-0" />
              )}
              <span className="font-medium">{notification.message}</span>
            </div>
            <button
              onClick={() => setNotification(null)}
              className="text-slate-400 hover:text-slate-700 cursor-pointer ml-3"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 1. Zoho CRM Subheader: Clean Horizontal View Tabs (Matching Screenshot) */}
        <div className="bg-white border-b border-slate-200/90 px-3 sm:px-4 pt-2 flex items-center justify-between shrink-0 overflow-x-auto scrollbar-none">
          <div className="flex items-center gap-4 sm:gap-6 whitespace-nowrap">
            <button
              onClick={() => handleTabChange("all")}
              className={`text-[13px] transition-colors cursor-pointer pb-2 ${
                activeTab === "all"
                  ? "text-slate-900 font-semibold border-b-2 border-[#1976d2]"
                  : "text-slate-500 hover:text-slate-800 font-normal"
              }`}
            >
              All Leads
            </button>

            <button
              onClick={() => handleTabChange("converted")}
              className={`text-[13px] transition-colors cursor-pointer pb-2 ${
                activeTab === "converted"
                  ? "text-slate-900 font-semibold border-b-2 border-[#1976d2]"
                  : "text-slate-500 hover:text-slate-800 font-normal"
              }`}
            >
              Converted Leads
            </button>

            <button
              onClick={() => handleTabChange("junk")}
              className={`text-[13px] transition-colors cursor-pointer pb-2 ${
                activeTab === "junk"
                  ? "text-slate-900 font-semibold border-b-2 border-[#1976d2]"
                  : "text-slate-500 hover:text-slate-800 font-normal"
              }`}
            >
              Junk Leads
            </button>

            <button
              onClick={() => handleTabChange("mailing")}
              className={`text-[13px] transition-colors cursor-pointer pb-2 ${
                activeTab === "mailing"
                  ? "text-slate-900 font-semibold border-b-2 border-[#1976d2]"
                  : "text-slate-500 hover:text-slate-800 font-normal"
              }`}
            >
              Mailing Labels
            </button>

            <span className="text-slate-400 text-[12px] pb-2 cursor-pointer hover:text-slate-700">···</span>
          </div>
        </div>

        {/* 2. Zoho CRM Action Toolbar (Matching Screenshot) */}
        <div className="px-3 sm:px-4 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3">
          {/* Left: Filter & Sort buttons, View switchers */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => setShowFilterSidebar(!showFilterSidebar)}
              className={`px-2 sm:px-2.5 py-1 rounded-[4px] border border-slate-300 text-[12px] flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs ${
                showFilterSidebar
                  ? "bg-slate-100 text-slate-800 font-medium border-slate-400"
                  : "bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              <span>Filter</span>
            </button>

            <button
              onClick={() => {
                setLeads((prev) => [...prev].reverse());
                showToast("info", "Sorted list records.");
              }}
              className="px-2 sm:px-2.5 py-1 rounded-[4px] border border-slate-300 bg-white hover:bg-slate-50 text-[#1976d2] text-[12px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>Sort ✕</span>
            </button>

            {/* View Switchers matching Image 2 */}
            <div className="hidden sm:flex items-center border border-slate-300 rounded-[4px] bg-white overflow-hidden ml-1 shadow-2xs">
              <button className="p-1.5 bg-slate-100 text-[#1976d2] cursor-pointer" title="List View">
                <List className="w-3.5 h-3.5" />
              </button>
              <button className="p-1.5 text-slate-400 hover:bg-slate-50 hover:text-slate-700 border-l border-slate-200 cursor-pointer" title="Kanban View">
                <Kanban className="w-3.5 h-3.5" />
              </button>
              <button className="p-1.5 text-slate-400 hover:bg-slate-50 hover:text-slate-700 border-l border-slate-200 cursor-pointer" title="Canvas View">
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button className="p-1.5 text-slate-400 hover:bg-slate-50 hover:text-slate-700 border-l border-slate-200 cursor-pointer" title="Timeline View">
                <Clock className="w-3.5 h-3.5" />
              </button>
              <button className="p-1 text-slate-400 hover:bg-slate-50 border-l border-slate-200 cursor-pointer">
                <ChevronDown className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Right: Import, Export, Create Lead Split Button + More Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 relative">
            {/* Direct Import Button */}
            <button
              type="button"
              onClick={() => setImportModalOpen(true)}
              className="px-2 sm:px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-300 rounded-[4px] text-slate-700 text-[12px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
              title="Import Leads from CSV"
            >
              <Upload className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">Import</span>
            </button>

            {/* Direct Export Button */}
            <button
              type="button"
              onClick={() => handleExportCsv(selectedIds.length > 0 ? "selected" : "all")}
              disabled={exporting}
              className="px-2 sm:px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-300 rounded-[4px] text-slate-700 text-[12px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs disabled:opacity-60"
              title={selectedIds.length > 0 ? `Export ${selectedIds.length} Selected Leads to CSV` : "Export All Leads to CSV"}
            >
              {exporting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1976d2]" />
              ) : (
                <Download className="w-3.5 h-3.5 text-slate-500" />
              )}
              <span>Export{selectedIds.length > 0 ? ` (${selectedIds.length})` : ""}</span>
            </button>

            {/* Create Lead Split Button with Dropdown */}
            <div className="relative inline-flex rounded-[4px] shadow-2xs">
              <button
                onClick={handleOpenCreatePage}
                className="px-2.5 sm:px-3.5 py-1.5 bg-[#1976d2] hover:bg-[#1565c0] text-white text-[12.5px] font-medium transition-colors cursor-pointer rounded-l-[4px]"
              >
                <span>Create</span><span className="hidden sm:inline"> Lead</span>
              </button>
              <button
                type="button"
                onClick={() => setSplitDropdownOpen((prev) => !prev)}
                className="px-2 py-1.5 bg-[#1976d2] hover:bg-[#1565c0] text-white text-[12.5px] border-l border-blue-400 transition-colors cursor-pointer rounded-r-[4px]"
                title="More lead options"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {/* Split dropdown menu */}
              {splitDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setSplitDropdownOpen(false)}
                  />
                  <div className="absolute right-0 top-full mt-1 w-52 bg-white rounded-md border border-slate-200 shadow-lg py-1 z-40 text-xs animate-scaleUp">
                    <button
                      type="button"
                      onClick={() => {
                        setSplitDropdownOpen(false);
                        setImportModalOpen(true);
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-blue-600" />
                      <span>Import Leads (CSV)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleExportCsv("all")}
                      className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Export All Leads (CSV)</span>
                    </button>

                    {selectedIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleExportCsv("selected")}
                        className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer border-t border-slate-100"
                      >
                        <Download className="w-3.5 h-3.5 text-[#1976d2]" />
                        <span>Export Selected ({selectedIds.length})</span>
                      </button>
                    )}

                    <div className="border-t border-slate-100 my-1" />

                    <button
                      type="button"
                      onClick={handleDownloadSampleCsv}
                      className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 text-slate-600 cursor-pointer"
                    >
                      <FileCheck className="w-3.5 h-3.5 text-slate-400" />
                      <span>Sample CSV Template</span>
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* More Actions Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreMenuOpen((prev) => !prev)}
                className="p-1.5 bg-white border border-slate-300 rounded-[4px] text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer shadow-2xs"
                title="More Actions"
              >
                <MoreHorizontal className="w-3.5 h-3.5" />
              </button>

              {moreMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setMoreMenuOpen(false)}
                  />
                  <div className="absolute right-0 top-full mt-1 w-52 bg-white rounded-md border border-slate-200 shadow-lg py-1 z-40 text-xs animate-scaleUp">
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        setImportModalOpen(true);
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-blue-600" />
                      <span>Import Leads (CSV)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleExportCsv("all")}
                      className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Export All Leads (CSV)</span>
                    </button>

                    {selectedIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleExportCsv("selected")}
                        className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 text-slate-700 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-[#1976d2]" />
                        <span>Export Selected ({selectedIds.length})</span>
                      </button>
                    )}

                    <div className="border-t border-slate-100 my-1" />

                    <button
                      type="button"
                      onClick={handleDownloadSampleCsv}
                      className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 text-slate-600 cursor-pointer"
                    >
                      <FileCheck className="w-3.5 h-3.5 text-slate-400" />
                      <span>Download Sample CSV</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        executeServerFetch();
                        showToast("info", "Refreshing leads...");
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 text-slate-600 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-slate-400" />
                      <span>Refresh Records</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Selected Leads Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="mx-3 sm:mx-4 mb-2.5 px-3 sm:px-3.5 py-2 bg-blue-50/80 border border-blue-200 rounded-md flex flex-wrap items-center justify-between gap-2 sm:gap-3 text-xs shadow-2xs">
            <div className="flex items-center gap-2 text-blue-900 font-medium">
              <span className="w-2 h-2 rounded-full bg-[#1976d2] animate-pulse" />
              <span>{selectedIds.length} lead{selectedIds.length > 1 ? "s" : ""} selected</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleExportCsv("selected")}
                disabled={exporting}
                className="px-2.5 py-1 bg-white hover:bg-blue-50 text-[#1976d2] font-semibold border border-blue-300 rounded shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Selected as CSV</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="px-2.5 py-1 text-slate-600 hover:text-slate-900 font-medium hover:bg-blue-100/50 rounded transition-colors cursor-pointer"
              >
                Clear Selection
              </button>
            </div>
          </div>
        )}

        {/* 3. Main Content: Left Filter Sidebar + Data Table */}
        <div className="px-2.5 sm:px-4 pb-4 flex gap-3 items-start flex-1 min-w-0">
          
          {/* LEFT FILTER SIDEBAR (Desktop) */}
          {showFilterSidebar && (
            <div className="w-60 bg-white rounded-[4px] border border-slate-200 p-3 shadow-2xs shrink-0 hidden md:block select-none text-[12px]">
              
              {/* Saved Filters */}
              <div className="pb-2.5 border-b border-slate-100">
                <div className="flex items-center justify-between text-slate-800 font-medium text-[12.5px] mb-1.5">
                  <span className="flex items-center gap-1">
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                    Saved Filters
                  </span>
                  <span className="text-[10px] bg-slate-100 text-slate-600 px-1 py-0.2 rounded font-normal">
                    1
                  </span>
                </div>
                <div className="pl-4 flex items-center justify-between text-[12px] text-slate-600 hover:text-blue-600 cursor-pointer">
                  <span>Kanban_...</span>
                  <span className="text-slate-400 text-[10.5px] bg-slate-100 px-1 rounded">{totalRecords || 828}</span>
                </div>
              </div>

              {/* Filter Leads by Search */}
              <div className="py-2.5 border-b border-slate-100">
                <span className="block text-slate-800 font-medium text-[12.5px] mb-1.5">
                  Filter Leads by
                </span>
                <div className="relative">
                  <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-[4px] text-[12px] pl-7 pr-2 py-1 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Active Functional Filters (Owner, Status, Industry, Source) */}
              <div className="py-2.5 space-y-3 text-[12px]">
                {isAdmin ? (
                  <div>
                    <span className="block text-slate-600 text-[11.5px] mb-1 font-medium">Lead Owner</span>
                    <select
                      value={filterOwner}
                      onChange={(e) => handleOwnerChange(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-[4px] text-[12px] px-2 py-1 text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer"
                    >
                      <option value="all">All Owners</option>
                      {admins.map((adm) => (
                        <option key={adm.id} value={adm.name}>
                          {adm.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-slate-600 text-[11.5px] font-medium">Lead Owner</span>
                      <span className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded font-medium">
                        My Leads
                      </span>
                    </div>
                    <div className="w-full bg-slate-50 border border-slate-200 rounded-[4px] text-[12px] px-2.5 py-1.5 text-slate-700 flex items-center justify-between">
                      <span className="font-medium truncate">{currentUser?.name || currentUser?.email || "Assigned to You"}</span>
                      <User className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
                    </div>
                  </div>
                )}

                <div>
                  <span className="block text-slate-600 text-[11.5px] mb-1 font-medium">Lead Status</span>
                  <select
                    value={filterStatus}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-[4px] text-[12px] px-2 py-1 text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="all">All Statuses</option>
                    {statusOptions.filter((s) => s !== "-None-").map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-slate-600 text-[11.5px] mb-1 font-medium">Industry</span>
                  <select
                    value={filterIndustry}
                    onChange={(e) => handleIndustryChange(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-[4px] text-[12px] px-2 py-1 text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="all">All Industries</option>
                    {industryOptions.filter((i) => i !== "-None-").map((ind) => (
                      <option key={ind} value={ind}>
                        {ind}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-slate-600 text-[11.5px] mb-1 font-medium">Lead Source</span>
                  <select
                    value={filterSource}
                    onChange={(e) => handleSourceChange(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-[4px] text-[12px] px-2 py-1 text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="all">All Sources</option>
                    {sourceOptions.filter((s) => s !== "-None-").map((src) => (
                      <option key={src} value={src}>
                        {src}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

            </div>
          )}

          {/* MOBILE FILTER DRAWER */}
          {showFilterSidebar && (
            <div className="fixed inset-0 z-50 md:hidden flex justify-end">
              <div
                className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
                onClick={() => setShowFilterSidebar(false)}
              />
              <div className="relative w-full max-w-xs bg-white h-full shadow-2xl p-4 flex flex-col justify-between overflow-y-auto z-10 animate-slideLeft">
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                    <div className="flex items-center gap-2">
                      <Filter className="w-4 h-4 text-[#1976d2]" />
                      <h3 className="font-semibold text-slate-800 text-[14px]">Filter Leads</h3>
                    </div>
                    <button
                      onClick={() => setShowFilterSidebar(false)}
                      className="p-1 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="py-3 border-b border-slate-100">
                    <span className="block text-slate-800 font-medium text-[12.5px] mb-1.5">
                      Search Leads
                    </span>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search leads..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-[4px] text-[12.5px] pl-8 pr-2 py-1.5 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="py-3 space-y-3 text-[12px]">
                    {isAdmin ? (
                      <div>
                        <span className="block text-slate-600 text-[12px] mb-1 font-medium">Lead Owner</span>
                        <select
                          value={filterOwner}
                          onChange={(e) => handleOwnerChange(e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-[4px] text-[12.5px] px-2.5 py-1.5 text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer"
                        >
                          <option value="all">All Owners</option>
                          {admins.map((adm) => (
                            <option key={adm.id} value={adm.name}>
                              {adm.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div>
                        <span className="block text-slate-600 text-[12px] mb-1 font-medium">Lead Owner</span>
                        <div className="w-full bg-slate-50 border border-slate-200 rounded-[4px] text-[12px] px-2.5 py-1.5 text-slate-700 flex items-center justify-between">
                          <span className="font-medium truncate">{currentUser?.name || currentUser?.email || "Assigned to You"}</span>
                          <User className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
                        </div>
                      </div>
                    )}

                    <div>
                      <span className="block text-slate-600 text-[12px] mb-1 font-medium">Lead Status</span>
                      <select
                        value={filterStatus}
                        onChange={(e) => handleStatusChange(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-[4px] text-[12.5px] px-2.5 py-1.5 text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer"
                      >
                        <option value="all">All Statuses</option>
                        {statusOptions.filter((s) => s !== "-None-").map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <span className="block text-slate-600 text-[12px] mb-1 font-medium">Industry</span>
                      <select
                        value={filterIndustry}
                        onChange={(e) => handleIndustryChange(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-[4px] text-[12.5px] px-2.5 py-1.5 text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer"
                      >
                        <option value="all">All Industries</option>
                        {industryOptions.filter((i) => i !== "-None-").map((ind) => (
                          <option key={ind} value={ind}>
                            {ind}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <span className="block text-slate-600 text-[12px] mb-1 font-medium">Lead Source</span>
                      <select
                        value={filterSource}
                        onChange={(e) => handleSourceChange(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-[4px] text-[12.5px] px-2.5 py-1.5 text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer"
                      >
                        <option value="all">All Sources</option>
                        {sourceOptions.filter((s) => s !== "-None-").map((src) => (
                          <option key={src} value={src}>
                            {src}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 flex items-center gap-2">
                  <button
                    onClick={() => {
                      setSearchTerm("");
                      setFilterStatus("all");
                      setFilterIndustry("all");
                      setFilterSource("all");
                      if (isAdmin) setFilterOwner("all");
                      setShowFilterSidebar(false);
                    }}
                    className="flex-1 py-2 rounded border border-slate-300 text-slate-600 text-xs font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    Reset
                  </button>
                  <button
                    onClick={() => setShowFilterSidebar(false)}
                    className="flex-1 py-2 rounded bg-[#1976d2] text-white text-xs font-medium hover:bg-blue-700 cursor-pointer"
                  >
                    Apply Filters
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* RIGHT: LEADS DATA TABLE (matching Image 2) */}
          <div className="flex-1 bg-white rounded-[4px] border border-slate-200 shadow-2xs overflow-hidden flex flex-col min-w-0">
            
            <div className="overflow-x-auto min-w-0">
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead>
                  <tr className="bg-white border-b border-slate-200 text-[12px] font-medium text-slate-600 h-[36px]">
                    {/* Checkbox column */}
                    <th className="py-2 px-3 w-8">
                      <button
                        onClick={handleSelectAll}
                        className="text-slate-400 hover:text-slate-700 cursor-pointer flex items-center"
                      >
                        {selectedIds.length > 0 && selectedIds.length === leads.length ? (
                          <CheckSquare className="w-3.5 h-3.5 text-blue-600" />
                        ) : (
                          <Square className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </th>
                    {/* Note Icon column */}
                    <th className="py-2 px-1 w-6"></th>
                    <th className="py-2 px-3">
                      <span className="flex items-center gap-1">
                        Lead Name <span className="text-[10px] text-slate-400">All ▾</span>
                      </span>
                    </th>
                    <th className="py-2 px-3">Company</th>
                    <th className="py-2 px-3">
                      <span className="flex items-center gap-1">
                        Lead Owner <span className="text-red-500">*</span>
                      </span>
                    </th>
                    <th className="py-2 px-3">Lead Status</th>
                    <th className="py-2 px-3">Industry</th>
                    <th className="py-2 px-3">Phone</th>
                    <th className="py-2 px-3 text-right">
                      {/* Zoho CRM Customize Columns icon ⇄ */}
                      <button title="Customize Columns" className="text-slate-400 hover:text-slate-700 cursor-pointer">
                        <svg className="w-4 h-4 ml-auto" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M8 7h12m0 0l-4-4m4 4l-4 4m-4 6H4m0 0l4-4m-4 4l4 4" />
                        </svg>
                      </button>
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 text-[13px] text-slate-700">
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="py-16 text-center text-slate-400">
                        <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
                        <span className="text-[12px]">Querying leads from server...</span>
                      </td>
                    </tr>
                  ) : leads.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-16 text-center text-slate-400">
                        <Building2 className="w-7 h-7 mx-auto mb-2 text-slate-300" />
                        <p className="font-medium text-slate-700 text-[13px]">
                          {!isAdmin ? "No leads assigned to you" : "No leads found on server"}
                        </p>
                        <p className="text-[11.5px] text-slate-400 mt-1">
                          {!isAdmin
                            ? "Leads assigned to you by the Main Admin will appear here."
                            : 'Click "Create Lead" above to add your first lead.'}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    leads.map((lead) => {
                      const isSelected = selectedIds.includes(lead.id);

                      return (
                        <tr
                          key={lead.id}
                          className={`group transition-colors h-[38px] ${
                            isSelected ? "bg-[#f0f7ff]" : "hover:bg-[#f8fafc]"
                          }`}
                        >
                          {/* Checkbox */}
                          <td className="py-2 px-3">
                            <button
                              onClick={() => handleToggleSelectRow(lead.id)}
                              className="text-slate-400 hover:text-slate-700 cursor-pointer flex items-center"
                            >
                              {isSelected ? (
                                <CheckSquare className="w-3.5 h-3.5 text-blue-600" />
                              ) : (
                                <Square className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </td>

                          {/* Quick note card icon matching Image 2 */}
                          <td className="py-2 px-1">
                            <div className="flex items-center gap-1">
                              <span className="opacity-0 group-hover:opacity-100 text-slate-400 text-[10px] cursor-pointer">
                                ···
                              </span>
                              <button
                                type="button"
                                onClick={() => handleOpenNotesModal(lead)}
                                title="View & Add Notes"
                                className="w-5 h-5 rounded bg-slate-50 border border-slate-200 text-slate-400 hover:text-[#1976d2] hover:border-blue-400 hover:bg-blue-50 flex items-center justify-center text-[10px] cursor-pointer transition-colors shadow-2xs"
                              >
                                <FileText className="w-3 h-3" />
                              </button>
                            </div>
                          </td>

                          {/* Lead Name: clean charcoal, only selected turns blue, hover underlines */}
                          <td className="py-2 px-3">
                            <div
                              onClick={() => handleOpenEditPage(lead)}
                              className={`text-[13px] hover:underline cursor-pointer flex items-center gap-1 ${
                                isSelected
                                    ? "text-[#1976d2] font-medium"
                                    : "text-slate-800 hover:text-[#1976d2] font-normal"
                              }`}
                            >
                              <span>{lead.name}</span>
                            </div>
                          </td>

                          {/* Company */}
                          <td className="py-2 px-3 text-slate-600 font-normal text-[13px]">
                            {lead.company || "—"}
                          </td>

                          {/* Lead Owner: Clean text matching Image 2 */}
                          <td className="py-2 px-3">
                            <div className="flex items-center gap-1.5 text-slate-700 font-normal text-[13px]">
                              <span>{lead.leadOwner}</span>
                              {isAdmin && (
                                <button
                                  onClick={() => handleOpenReassign(lead)}
                                  title="Reassign Lead Owner"
                                  className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-blue-600 p-0.5 rounded cursor-pointer transition-opacity"
                                >
                                  <Share2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </td>

                          {/* Lead Status: Clickable badge that opens status update modal */}
                          <td className="py-2 px-3">
                            <button
                              type="button"
                              onClick={() => handleOpenStatusModal(lead)}
                              title="Click to update lead status"
                              className={`group/status inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11.5px] border cursor-pointer transition-all shadow-2xs hover:scale-[1.02] active:scale-[0.98] ${getStatusBadgeStyle(
                                lead.leadStatus
                              )}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${getStatusDotColor(lead.leadStatus)}`} />
                              <span className="font-medium">{lead.leadStatus || "Not Contacted"}</span>
                              <ChevronDown className="w-3 h-3 opacity-40 group-hover/status:opacity-100 transition-opacity" />
                            </button>
                          </td>

                          {/* Industry */}
                          <td className="py-2 px-3 text-slate-500 font-normal text-[12.5px]">
                            {lead.industry && lead.industry !== "-None-"
                              ? lead.industry
                              : "—"}
                          </td>

                          {/* Phone */}
                          <td className="py-2 px-3 text-slate-600 font-normal text-[12.5px]">
                            {lead.phone || lead.phoneNumber || "—"}
                          </td>

                          {/* Actions: Clean subtle hover actions */}
                          <td className="py-2 px-3 text-right">
                            <div className="flex items-center justify-end gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={() => handleOpenEditPage(lead)}
                                title="Edit Lead"
                                className="p-1 text-slate-400 hover:text-blue-600 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleOpenDelete(lead)}
                                title="Delete Lead"
                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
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

            {/* Horizontal Scroll Track matching Image 2 */}
            <div className="px-4 py-1.5 bg-white border-t border-slate-100">
              <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                <div className="bg-slate-400 h-full w-1/3 rounded-full cursor-pointer hover:bg-slate-500 transition-colors" />
              </div>
            </div>

            {/* Pagination Controls matching Image 2 */}
            <div className="bg-white border-t border-slate-200 px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-slate-600">
              <div className="flex items-center gap-1">
                <span>Total Records </span>
                <span className="font-semibold text-slate-800">{totalRecords || 1125}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  disabled={currentPage <= 1 || loading}
                  onClick={() => handlePageChange(currentPage - 1)}
                  title="Previous Page"
                  className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="text-[12px] text-slate-600 font-medium">
                  {startRecord} to {endRecord}
                </span>
                <button
                  disabled={currentPage >= totalPages || loading}
                  onClick={() => handlePageChange(currentPage + 1)}
                  title="Next Page"
                  className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* UPDATE LEAD STATUS MODAL */}
      {statusModalOpen && leadToUpdateStatus && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
            onClick={() => !statusUpdating && setStatusModalOpen(false)}
          />

          <div className="relative bg-white rounded-lg border border-slate-300 shadow-2xl max-w-lg w-full p-5 z-10 animate-scaleUp">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-[14px] font-semibold text-slate-800">
                    Update Lead Status
                  </h3>
                  <p className="text-[11.5px] text-slate-500">
                    Select the status for {leadToUpdateStatus.name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => !statusUpdating && setStatusModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer p-1 rounded hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Current Lead Info Summary Box */}
            <div className="bg-slate-50 p-3 rounded border border-slate-200 text-xs mb-4 flex items-center justify-between">
              <div>
                <p className="font-semibold text-slate-800 text-[13px]">{leadToUpdateStatus.name}</p>
                <p className="text-[11.5px] text-slate-500">{leadToUpdateStatus.company || "No Company Specified"}</p>
              </div>
              <div className="text-right">
                <span className="text-[10.5px] text-slate-400 uppercase tracking-wider block font-medium">Current Status</span>
                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium border mt-0.5 ${getStatusBadgeStyle(leadToUpdateStatus.leadStatus)}`}>
                  {leadToUpdateStatus.leadStatus || "Not Contacted"}
                </span>
              </div>
            </div>

            {/* Interactive Statuses Grid / List */}
            <div className="space-y-1.5 max-h-[320px] overflow-y-auto pr-1">
              {LEAD_STATUSES.map((status, idx) => {
                const isSelected = selectedStatus === status;
                const isCurrent = (leadToUpdateStatus.leadStatus || "Not Contacted") === status;

                return (
                  <div
                    key={status}
                    onClick={() => setSelectedStatus(status)}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-md border text-xs cursor-pointer transition-all ${
                      isSelected
                        ? "bg-blue-50/80 border-[#1976d2] shadow-2xs text-[#1976d2]"
                        : "bg-white hover:bg-slate-50 border-slate-200 text-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 ${
                        isSelected
                          ? "bg-[#1976d2] text-white"
                          : "bg-slate-100 text-slate-500"
                      }`}>
                        {idx + 1}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${getStatusDotColor(status)}`} />
                        <span className={`text-[12.5px] ${isSelected ? "font-semibold" : "font-medium"}`}>
                          {status}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {isCurrent && (
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200 font-normal">
                          Current
                        </span>
                      )}
                      <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${
                        isSelected
                          ? "border-[#1976d2] bg-[#1976d2] text-white"
                          : "border-slate-300 bg-white"
                      }`}>
                        {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200 mt-4">
              <button
                type="button"
                onClick={() => setStatusModalOpen(false)}
                disabled={statusUpdating}
                className="px-3.5 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium rounded text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleConfirmStatusUpdate()}
                disabled={statusUpdating}
                className="px-4 py-1.5 rounded bg-[#1976d2] hover:bg-[#1565c0] text-white font-medium text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {statusUpdating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Update Status</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REASSIGN LEAD OWNER MODAL */}
      {reassignModalOpen && leadToReassign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={() => !actionLoading && setReassignModalOpen(false)}
          />

          <div className="relative bg-white rounded-lg border border-slate-300 shadow-xl max-w-md w-full p-5 z-10 animate-scaleUp">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                <Share2 className="w-4 h-4 text-blue-600" />
                <span>Reassign Lead Owner</span>
              </h3>
              <button
                onClick={() => setReassignModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-slate-50 p-3 rounded border border-slate-200">
                <p className="font-semibold text-slate-800">{leadToReassign.name}</p>
                <p className="text-[11px] text-slate-500">{leadToReassign.company}</p>
                <div className="mt-2 text-[11px] text-slate-600">
                  <span className="text-slate-400">Current Lead Owner: </span>
                  <span className="font-semibold text-slate-700">{leadToReassign.leadOwner}</span>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Select New Lead Owner (Recipient):
                </label>
                <select
                  value={newOwnerAdmin}
                  onChange={(e) => setNewOwnerAdmin(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 font-medium focus:outline-none focus:border-blue-600 cursor-pointer text-xs"
                >
                  {admins.map((adm) => (
                    <option key={adm.id} value={adm.name}>
                      {adm.name} ({adm.role === "SUPER_ADMIN" ? "Super Admin" : "Sub-Admin"})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200 mt-4">
              <button
                type="button"
                onClick={() => setReassignModalOpen(false)}
                disabled={actionLoading}
                className="px-3.5 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium rounded text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReassign}
                disabled={actionLoading || !newOwnerAdmin}
                className="px-4 py-1.5 rounded bg-[#1976d2] hover:bg-[#1565c0] text-white font-medium text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {actionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Assign Owner</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM MODAL */}
      {deleteModalOpen && leadToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={() => !actionLoading && setDeleteModalOpen(false)}
          />

          <div className="relative bg-white rounded-lg border border-slate-300 shadow-xl max-w-sm w-full p-5 z-10 animate-scaleUp">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shrink-0">
                <Trash2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-800">
                  Delete Lead Record?
                </h3>
                <p className="text-[11px] text-slate-500">
                  This action permanently removes the lead from the database.
                </p>
              </div>
            </div>

            <div className="bg-slate-50 p-2.5 rounded border border-slate-200 text-xs mb-4">
              <p className="font-semibold text-slate-800">{leadToDelete.name}</p>
              <p className="text-[11px] text-slate-500">{leadToDelete.company || "No company"}</p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                disabled={actionLoading}
                className="px-3.5 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium rounded text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={actionLoading}
                className="px-4 py-1.5 rounded bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {actionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete Lead</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QUICK NOTES MODAL */}
      {notesModalOpen && leadForNotes && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={() => setNotesModalOpen(false)}
          />
          <div className="relative bg-white rounded-lg border border-slate-300 shadow-2xl max-w-2xl w-full p-4 sm:p-5 z-10 animate-scaleUp max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-800">
                  Notes for {leadForNotes.name}
                </h3>
                <p className="text-[11.5px] text-slate-500">
                  {leadForNotes.company || "Individual"} &bull; {leadForNotes.phone || leadForNotes.phoneNumber || "No phone"}
                </p>
              </div>
              <button
                onClick={() => setNotesModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer p-1 rounded hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <LeadNotesSection
              leadId={leadForNotes.id}
              leadName={leadForNotes.name}
              className="border-0 shadow-none"
            />
          </div>
        </div>
      )}

      {/* IMPORT LEADS CSV MODAL */}
      <ImportLeadsModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        admins={admins}
        currentUser={currentUser}
        onSuccess={(count) => {
          showToast("success", `Successfully imported ${count} lead${count > 1 ? "s" : ""} from CSV!`);
          executeServerFetch();
        }}
      />

    </DashboardShell>
  );
}
