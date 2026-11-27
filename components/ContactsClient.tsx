"use client";

import React, { useState, useEffect } from "react";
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
  User,
  Edit,
  Trash2,
  Building2,
  Loader2,
  CheckCircle,
  AlertCircle,
  X,
  ChevronLeft,
  ChevronRight,
  List,
  Kanban,
  LayoutGrid,
  Clock,
  MoreHorizontal,
  Mail,
  Phone,
  Briefcase,
  ExternalLink,
  ShieldCheck,
  Check,
} from "lucide-react";
import {
  Contact,
  ContactType,
  CONTACT_TYPES,
  ContactQueryParams,
  GetContactsResponse,
  getContactsClient,
  createContactClient,
  updateContactClient,
  deleteContactClient,
} from "../app/api/client/contacts";
import {
  Deal,
  createDeal,
  getDealsByContactId,
} from "../app/api/client/salesForecast";
import {
  DEFAULT_SERVICES,
  DEAL_STAGES,
  STAGE_PROBABILITIES,
  DEFAULT_CURRENCY,
  DealStage,
} from "../app/api/client/salesConstants";
import {
  AdminAssignee,
  getAllAdminsForAssignment,
} from "../app/api/client/leads";
import {
  getCurrentUser,
  isGlobalAdmin,
  isLeadOwnedByUser,
  AuthUser,
} from "../app/utils/auth";
import RelatedTasksSection from "./RelatedTasksSection";

interface ContactsClientProps {
  initialData?: GetContactsResponse;
  initialFilters?: ContactQueryParams;
}

export default function ContactsClient({
  initialData,
  initialFilters,
}: ContactsClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Server-driven data states
  const [contacts, setContacts] = useState<Contact[]>(initialData?.contacts || []);
  const [totalRecords, setTotalRecords] = useState<number>(
    initialData?.totalRecords ?? 0
  );
  const [totalPages, setTotalPages] = useState<number>(
    initialData?.totalPages ?? 1
  );
  const [currentPage, setCurrentPage] = useState<number>(
    initialData?.currentPage ?? 1
  );
  const [limit, setLimit] = useState<number>(initialData?.limit ?? 20);

  // Auth & Admins
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() =>
    getCurrentUser()
  );
  const isAdmin = isGlobalAdmin(currentUser);
  const [admins, setAdmins] = useState<AdminAssignee[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Filters state
  const [searchTerm, setSearchTerm] = useState(initialFilters?.search || "");
  const [activeTab, setActiveTab] = useState<string>(initialFilters?.tab || "all");
  const [filterOwner, setFilterOwner] = useState<string>(
    initialFilters?.contactOwner || "all"
  );
  const [filterType, setFilterType] = useState<string>(
    initialFilters?.contactType || "all"
  );
  const [filterIndustry, setFilterIndustry] = useState<string>(
    initialFilters?.industry || "all"
  );
  const [filterSource, setFilterSource] = useState<string>(
    initialFilters?.source || "all"
  );

  const [showFilterSidebar, setShowFilterSidebar] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modals
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);

  // Deal Integration states for Contact
  const [dealModalContact, setDealModalContact] = useState<Contact | null>(null);
  const [taskModalContact, setTaskModalContact] = useState<Contact | null>(null);
  const [contactDeals, setContactDeals] = useState<Deal[]>([]);
  const [contactDealsLoading, setContactDealsLoading] = useState(false);
  const [savingContactDeal, setSavingContactDeal] = useState(false);
  const [contactDealForm, setContactDealForm] = useState({
    title: "",
    service: DEFAULT_SERVICES[0] as string,
    dealValue: 15000,
    stage: "Lead / Inquiry" as DealStage,
    probability: STAGE_PROBABILITIES["Lead / Inquiry"],
    expectedCloseDate: new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() + 1, 0)).toISOString().slice(0, 10),
    description: "",
  });

  // Form state for Create / Edit Contact
  const [formData, setFormData] = useState<{
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber: string;
    company: string;
    industry: string;
    designation: string;
    contactType: string;
    contactOwner: string;
    source: string;
    notes: string;
  }>({
    firstName: "",
    lastName: "",
    email: "",
    phoneNumber: "",
    company: "",
    industry: "Technology",
    designation: "",
    contactType: "Customer",
    contactOwner: "",
    source: "Website",
    notes: "",
  });

  // Delete Confirm Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [contactToDelete, setContactToDelete] = useState<Contact | null>(null);

  // Toast notification
  const [notification, setNotification] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);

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

  // Helper for contact type badge styling
  const getContactTypeBadge = (type?: string) => {
    switch (type) {
      case "Customer":
        return "bg-emerald-50 text-emerald-700 border-emerald-300 font-medium";
      case "Prospect":
        return "bg-sky-50 text-sky-700 border-sky-300 font-medium";
      case "Partner":
        return "bg-purple-50 text-purple-700 border-purple-300 font-medium";
      case "Vendor":
        return "bg-amber-50 text-amber-800 border-amber-300 font-medium";
      default:
        return "bg-slate-100 text-slate-700 border-slate-300";
    }
  };

  // Load admins and sync props
  useEffect(() => {
    getAllAdminsForAssignment().then(setAdmins);
    const user = getCurrentUser();
    setCurrentUser(user);
    if (user && !isGlobalAdmin(user)) {
      const ownerVal = user.name || user.id || "my-contacts";
      setFilterOwner(ownerVal);
    }
  }, []);

  // Sync initialData
  useEffect(() => {
    if (initialData) {
      const isSuper = isGlobalAdmin(currentUser);
      let dataContacts = initialData.contacts || [];

      if (!isSuper && currentUser) {
        dataContacts = dataContacts.filter((c) =>
          isLeadOwnedByUser({ leadOwner: c.contactOwner, leadOwnerId: c.contactOwnerId }, currentUser)
        );
        setContacts(dataContacts);
        setTotalRecords(dataContacts.length);
        setTotalPages(Math.max(1, Math.ceil(dataContacts.length / limit)));
      } else {
        setContacts(dataContacts);
        setTotalRecords(initialData.totalRecords ?? dataContacts.length);
        setTotalPages(initialData.totalPages ?? 1);
      }
      setCurrentPage(initialData.currentPage ?? 1);
      setLimit(initialData.limit ?? 20);
    }
  }, [initialData, currentUser, limit]);

  // Execute server API call with query parameters
  const executeServerFetch = async (overrideParams?: Partial<ContactQueryParams>) => {
    setLoading(true);
    const user = currentUser || getCurrentUser();
    const userIsAdmin = isGlobalAdmin(user);

    const effectiveOwner =
      !userIsAdmin && user
        ? user.name || user.id || "my-contacts"
        : (overrideParams?.contactOwner ?? filterOwner);

    const query: ContactQueryParams = {
      page: overrideParams?.page ?? currentPage,
      limit: overrideParams?.limit ?? limit,
      search: overrideParams?.search ?? searchTerm,
      contactType: overrideParams?.contactType ?? filterType,
      contactOwner: effectiveOwner,
      industry: overrideParams?.industry ?? filterIndustry,
      source: overrideParams?.source ?? filterSource,
      tab: overrideParams?.tab ?? activeTab,
    };

    try {
      const res = await getContactsClient(query);
      let receivedContacts = res.contacts || [];

      if (!userIsAdmin && user) {
        receivedContacts = receivedContacts.filter((c) =>
          isLeadOwnedByUser({ leadOwner: c.contactOwner, leadOwnerId: c.contactOwnerId }, user)
        );
        setContacts(receivedContacts);
        setTotalRecords(receivedContacts.length);
        setTotalPages(Math.max(1, Math.ceil(receivedContacts.length / limit)));
      } else {
        setContacts(receivedContacts);
        setTotalRecords(res.totalRecords ?? receivedContacts.length);
        setTotalPages(res.totalPages ?? 1);
      }

      setCurrentPage(res.currentPage || 1);
      setLimit(res.limit || limit);

      const searchUrlParams = new URLSearchParams();
      if (query.page && query.page !== 1 && query.page !== "1")
        searchUrlParams.set("page", String(query.page));
      if (query.search) searchUrlParams.set("search", query.search);
      if (query.contactType && query.contactType !== "all")
        searchUrlParams.set("contactType", query.contactType);
      if (userIsAdmin && query.contactOwner && query.contactOwner !== "all")
        searchUrlParams.set("contactOwner", query.contactOwner);
      if (query.industry && query.industry !== "all")
        searchUrlParams.set("industry", query.industry);
      if (query.source && query.source !== "all")
        searchUrlParams.set("source", query.source);
      if (query.tab && query.tab !== "all") searchUrlParams.set("tab", query.tab);

      const newUrl = `/contacts${searchUrlParams.toString() ? `?${searchUrlParams.toString()}` : ""}`;
      window.history.replaceState(null, "", newUrl);
    } catch (err: any) {
      console.error("Failed to query contacts from server:", err);
      showToast("error", "Failed to fetch contacts from server.");
    } finally {
      setLoading(false);
    }
  };

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchTerm !== (initialFilters?.search || "")) {
        executeServerFetch({ search: searchTerm, page: 1 });
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const handleOwnerChange = (newOwner: string) => {
    if (!isAdmin) return;
    setFilterOwner(newOwner);
    executeServerFetch({ contactOwner: newOwner, page: 1 });
  };

  const handleTypeChange = (newType: string) => {
    setFilterType(newType);
    executeServerFetch({ contactType: newType, page: 1 });
  };

  const handleIndustryChange = (newInd: string) => {
    setFilterIndustry(newInd);
    executeServerFetch({ industry: newInd, page: 1 });
  };

  const handleSourceChange = (newSrc: string) => {
    setFilterSource(newSrc);
    executeServerFetch({ source: newSrc, page: 1 });
  };

  const handleTabChange = (newTab: string) => {
    setActiveTab(newTab);
    if (newTab === "customers") {
      executeServerFetch({ contactType: "Customer", tab: newTab, page: 1 });
    } else if (newTab === "prospects") {
      executeServerFetch({ contactType: "Prospect", tab: newTab, page: 1 });
    } else {
      executeServerFetch({ contactType: "all", tab: newTab, page: 1 });
    }
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    setCurrentPage(newPage);
    executeServerFetch({ page: newPage });
  };

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setModalMode("create");
    setSelectedContact(null);
    setFormData({
      firstName: "",
      lastName: "",
      email: "",
      phoneNumber: "",
      company: "",
      industry: "Technology",
      designation: "",
      contactType: "Customer",
      contactOwner: currentUser?.name || (admins[0]?.name ?? "Super Admin"),
      source: "Website",
      notes: "",
    });
    setEditModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (contact: Contact) => {
    setModalMode("edit");
    setSelectedContact(contact);
    setFormData({
      firstName: contact.firstName || "",
      lastName: contact.lastName || "",
      email: contact.email || "",
      phoneNumber: contact.phoneNumber || contact.phone || "",
      company: contact.company || "",
      industry: contact.industry || "Technology",
      designation: contact.designation || "",
      contactType: contact.contactType || "Customer",
      contactOwner: contact.contactOwner || currentUser?.name || "Super Admin",
      source: contact.source || "Website",
      notes: contact.notes || "",
    });
    setEditModalOpen(true);
  };

  // Handle Save (Create or Update)
  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.firstName.trim()) {
      showToast("error", "First name is required.");
      return;
    }
    if (!formData.phoneNumber.trim()) {
      showToast("error", "Phone number is required.");
      return;
    }

    try {
      setActionLoading(true);

      const payload: Partial<Contact> = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        name: `${formData.firstName.trim()} ${formData.lastName.trim()}`.trim(),
        email: formData.email.trim().toLowerCase(),
        phoneNumber: formData.phoneNumber.trim(),
        phone: formData.phoneNumber.trim(),
        company: formData.company.trim() || undefined,
        industry: formData.industry === "-None-" ? undefined : formData.industry,
        designation: formData.designation.trim() || undefined,
        contactType: formData.contactType,
        contactOwner: formData.contactOwner,
        source: formData.source === "-None-" ? undefined : formData.source,
        notes: formData.notes.trim(),
      };

      if (modalMode === "edit" && selectedContact) {
        const updated = await updateContactClient(selectedContact.id, payload);
        showToast("success", `Contact "${updated.name}" updated successfully!`);
      } else {
        const created = await createContactClient(payload);
        showToast("success", `Contact "${created.name}" created successfully!`);
      }

      setEditModalOpen(false);
      setSelectedContact(null);
      await executeServerFetch();
    } catch (err: any) {
      showToast("error", err?.message || "Failed to save contact.");
    } finally {
      setActionLoading(false);
    }
  };

  // Delete Handlers
  const handleOpenDelete = (contact: Contact) => {
    setContactToDelete(contact);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!contactToDelete) return;
    try {
      setActionLoading(true);
      await deleteContactClient(contactToDelete.id);
      showToast("success", `Contact "${contactToDelete.name}" deleted.`);
      setDeleteModalOpen(false);
      setContactToDelete(null);
      await executeServerFetch();
    } catch (err: any) {
      showToast("error", err?.message || "Failed to delete contact.");
    } finally {
      setActionLoading(false);
    }
  };

  // Deal Handlers for Contact
  const handleOpenDealModalForContact = async (contact: Contact) => {
    setDealModalContact(contact);
    setContactDealForm({
      title: `${contact.company || contact.name} - ${DEFAULT_SERVICES[0]}`,
      service: DEFAULT_SERVICES[0],
      dealValue: 15000,
      stage: "Lead / Inquiry",
      probability: STAGE_PROBABILITIES["Lead / Inquiry"],
      expectedCloseDate: new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() + 1, 0)).toISOString().slice(0, 10),
      description: "",
    });

    setContactDealsLoading(true);
    try {
      const dls = await getDealsByContactId(contact.id);
      setContactDeals(dls);
    } catch {
      setContactDeals([]);
    } finally {
      setContactDealsLoading(false);
    }
  };

  const handleSaveDealForContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealModalContact) return;
    if (!contactDealForm.title.trim()) {
      showToast("error", "Deal title is required.");
      return;
    }
    if (contactDealForm.dealValue < 0) {
      showToast("error", "Deal value must be non-negative.");
      return;
    }

    try {
      setSavingContactDeal(true);
      const user = currentUser || getCurrentUser();
      const userIsAdmin = isGlobalAdmin(user);

      let ownerId = user?.id || user?._id;
      if (userIsAdmin && dealModalContact.contactOwnerId) {
        ownerId = dealModalContact.contactOwnerId;
      }

      await createDeal({
        title: contactDealForm.title.trim(),
        contactId: dealModalContact.id,
        owner: ownerId,
        service: contactDealForm.service,
        dealValue: Number(contactDealForm.dealValue),
        currency: DEFAULT_CURRENCY,
        stage: contactDealForm.stage,
        probability: Number(contactDealForm.probability),
        expectedCloseDate: contactDealForm.expectedCloseDate ? new Date(contactDealForm.expectedCloseDate).toISOString() : undefined,
        description: contactDealForm.description.trim(),
      });

      showToast("success", `Deal "${contactDealForm.title}" created for ${dealModalContact.name}!`);
      const updatedDeals = await getDealsByContactId(dealModalContact.id);
      setContactDeals(updatedDeals);
      setContactDealForm({
        title: `${dealModalContact.company || dealModalContact.name} - Deal`,
        service: DEFAULT_SERVICES[0],
        dealValue: 15000,
        stage: "Lead / Inquiry",
        probability: STAGE_PROBABILITIES["Lead / Inquiry"],
        expectedCloseDate: new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() + 1, 0)).toISOString().slice(0, 10),
        description: "",
      });
    } catch (err: any) {
      showToast("error", err?.message || "Failed to create deal for contact.");
    } finally {
      setSavingContactDeal(false);
    }
  };

  const handleSelectAll = () => {
    if (selectedIds.length === contacts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(contacts.map((c) => c.id));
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
    <DashboardShell title="Contacts" subtitle="Zoho CRM Record View">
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

        {/* 1. Subheader: Clean Horizontal View Tabs */}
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
              All Contacts
            </button>

            <button
              onClick={() => handleTabChange("customers")}
              className={`text-[13px] transition-colors cursor-pointer pb-2 ${
                activeTab === "customers"
                  ? "text-slate-900 font-semibold border-b-2 border-[#1976d2]"
                  : "text-slate-500 hover:text-slate-800 font-normal"
              }`}
            >
              Customers
            </button>

            <button
              onClick={() => handleTabChange("prospects")}
              className={`text-[13px] transition-colors cursor-pointer pb-2 ${
                activeTab === "prospects"
                  ? "text-slate-900 font-semibold border-b-2 border-[#1976d2]"
                  : "text-slate-500 hover:text-slate-800 font-normal"
              }`}
            >
              Prospects
            </button>

            <span className="text-slate-400 text-[12px] pb-2 cursor-pointer hover:text-slate-700">···</span>
          </div>
        </div>

        {/* 2. Action Toolbar */}
        <div className="px-3 sm:px-4 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3">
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
                setContacts((prev) => [...prev].reverse());
                showToast("info", "Sorted list records.");
              }}
              className="px-2 sm:px-2.5 py-1 rounded-[4px] border border-slate-300 bg-white hover:bg-slate-50 text-[#1976d2] text-[12px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>Sort ✕</span>
            </button>

            {/* View Switchers */}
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
            </div>
          </div>

          {/* Right: Create Contact Button */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={handleOpenCreateModal}
              className="px-2.5 sm:px-3.5 py-1.5 bg-[#1976d2] hover:bg-[#1565c0] text-white text-[12.5px] font-medium rounded-[4px] transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create<span className="hidden sm:inline"> Contact</span></span>
            </button>

            <button
              onClick={() => showToast("info", "Contact batch actions active.")}
              className="p-1.5 bg-white border border-slate-300 rounded-[4px] text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer shadow-2xs"
            >
              <MoreHorizontal className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 3. Main Content: Left Filter Sidebar + Data Table */}
        <div className="px-2.5 sm:px-4 pb-4 flex gap-3 items-start flex-1 min-w-0">
          
          {/* LEFT FILTER SIDEBAR */}
          {showFilterSidebar && (
            <div className="w-60 bg-white rounded-[4px] border border-slate-200 p-3 shadow-2xs shrink-0 hidden md:block select-none text-[12px]">
              {/* Filter by Search */}
              <div className="pb-2.5 border-b border-slate-100">
                <span className="block text-slate-800 font-medium text-[12.5px] mb-1.5">
                  Filter Contacts by
                </span>
                <div className="relative">
                  <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search contacts"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-[4px] text-[12px] pl-7 pr-2 py-1 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Functional Filters */}
              <div className="py-2.5 space-y-3 text-[12px]">
                {/* Contact Owner */}
                {isAdmin ? (
                  <div>
                    <span className="block text-slate-600 text-[11.5px] mb-1 font-medium">Contact Owner</span>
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
                      <span className="text-slate-600 text-[11.5px] font-medium">Contact Owner</span>
                      <span className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded font-medium">
                        My Contacts
                      </span>
                    </div>
                    <div className="w-full bg-slate-50 border border-slate-200 rounded-[4px] text-[12px] px-2.5 py-1.5 text-slate-700 flex items-center justify-between">
                      <span className="font-medium truncate">{currentUser?.name || "Assigned to You"}</span>
                      <User className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
                    </div>
                  </div>
                )}

                {/* Contact Type */}
                <div>
                  <span className="block text-slate-600 text-[11.5px] mb-1 font-medium">Contact Type</span>
                  <select
                    value={filterType}
                    onChange={(e) => handleTypeChange(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-[4px] text-[12px] px-2 py-1 text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="all">All Types</option>
                    {CONTACT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Industry */}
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

                {/* Source */}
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
                      <h3 className="font-semibold text-slate-800 text-[14px]">Filter Contacts</h3>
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
                      Search Contacts
                    </span>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search contacts..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-[4px] text-[12.5px] pl-8 pr-2 py-1.5 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="py-3 space-y-3 text-[12px]">
                    {isAdmin ? (
                      <div>
                        <span className="block text-slate-600 text-[12px] mb-1 font-medium">Contact Owner</span>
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
                        <span className="block text-slate-600 text-[12px] mb-1 font-medium">Contact Owner</span>
                        <div className="w-full bg-slate-50 border border-slate-200 rounded-[4px] text-[12px] px-2.5 py-1.5 text-slate-700 flex items-center justify-between">
                          <span className="font-medium truncate">{currentUser?.name || "Assigned to You"}</span>
                          <User className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-1" />
                        </div>
                      </div>
                    )}

                    <div>
                      <span className="block text-slate-600 text-[12px] mb-1 font-medium">Contact Type</span>
                      <select
                        value={filterType}
                        onChange={(e) => handleTypeChange(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-[4px] text-[12.5px] px-2.5 py-1.5 text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer"
                      >
                        <option value="all">All Types</option>
                        {CONTACT_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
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
                      setFilterType("all");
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

          {/* RIGHT: CONTACTS DATA TABLE */}
          <div className="flex-1 bg-white rounded-[4px] border border-slate-200 shadow-2xs overflow-hidden flex flex-col min-w-0">
            <div className="overflow-x-auto min-w-0">
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead>
                  <tr className="bg-white border-b border-slate-200 text-[12px] font-medium text-slate-600 h-[36px]">
                    <th className="py-2 px-3 w-8">
                      <button
                        onClick={handleSelectAll}
                        className="text-slate-400 hover:text-slate-700 cursor-pointer flex items-center"
                      >
                        {selectedIds.length > 0 && selectedIds.length === contacts.length ? (
                          <CheckSquare className="w-3.5 h-3.5 text-blue-600" />
                        ) : (
                          <Square className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </th>
                    <th className="py-2 px-3">Contact Name</th>
                    <th className="py-2 px-3">Company</th>
                    <th className="py-2 px-3">Designation</th>
                    <th className="py-2 px-3">Contact Type</th>
                    <th className="py-2 px-3">Phone</th>
                    <th className="py-2 px-3">Email</th>
                    <th className="py-2 px-3">Linked Lead</th>
                    <th className="py-2 px-3">Contact Owner</th>
                    <th className="py-2 px-3 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 text-[13px] text-slate-700">
                  {loading ? (
                    <tr>
                      <td colSpan={10} className="py-16 text-center text-slate-400">
                        <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
                        <span className="text-[12px]">Loading contacts from server...</span>
                      </td>
                    </tr>
                  ) : contacts.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-16 text-center text-slate-400">
                        <Building2 className="w-7 h-7 mx-auto mb-2 text-slate-300" />
                        <p className="font-medium text-slate-700 text-[13px]">
                          {!isAdmin ? "No contacts assigned to you" : "No contacts found"}
                        </p>
                        <p className="text-[11.5px] text-slate-400 mt-1">
                          Click "Create Contact" above or convert a lead from the Leads page.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    contacts.map((contact) => {
                      const isSelected = selectedIds.includes(contact.id);

                      return (
                        <tr
                          key={contact.id}
                          className={`group transition-colors h-[38px] ${
                            isSelected ? "bg-[#f0f7ff]" : "hover:bg-[#f8fafc]"
                          }`}
                        >
                          <td className="py-2 px-3">
                            <button
                              onClick={() => handleToggleSelectRow(contact.id)}
                              className="text-slate-400 hover:text-slate-700 cursor-pointer flex items-center"
                            >
                              {isSelected ? (
                                <CheckSquare className="w-3.5 h-3.5 text-blue-600" />
                              ) : (
                                <Square className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </td>

                          {/* Contact Name (Clickable to Edit) */}
                          <td className="py-2 px-3">
                            <div
                              onClick={() => handleOpenEditModal(contact)}
                              className="text-[13px] font-medium text-slate-800 hover:text-[#1976d2] hover:underline cursor-pointer flex items-center gap-1.5"
                            >
                              <span>{contact.name}</span>
                            </div>
                          </td>

                          {/* Company */}
                          <td className="py-2 px-3 text-slate-600 font-normal text-[13px]">
                            {contact.company || "—"}
                          </td>

                          {/* Designation (The Extra Field!) */}
                          <td className="py-2 px-3 text-slate-700 font-normal text-[12.5px]">
                            {contact.designation ? (
                              <span className="inline-flex items-center gap-1 text-slate-800 font-medium bg-slate-50 border border-slate-200 px-2 py-0.5 rounded">
                                <Briefcase className="w-3 h-3 text-slate-400" />
                                {contact.designation}
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>

                          {/* Contact Type */}
                          <td className="py-2 px-3">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] border ${getContactTypeBadge(
                                contact.contactType
                              )}`}
                            >
                              {contact.contactType || "Prospect"}
                            </span>
                          </td>

                          {/* Phone */}
                          <td className="py-2 px-3 text-slate-600 font-normal text-[12.5px]">
                            {contact.phone || contact.phoneNumber || "—"}
                          </td>

                          {/* Email */}
                          <td className="py-2 px-3 text-slate-600 font-normal text-[12.5px]">
                            {contact.email || "—"}
                          </td>

                          {/* Linked Lead */}
                          <td className="py-2 px-3 text-[12px]">
                            {contact.leadId ? (
                              <span
                                onClick={() => {
                                  const targetLeadId =
                                    typeof contact.leadId === "object" && contact.leadId !== null
                                      ? (contact.leadId as any)._id || (contact.leadId as any).id
                                      : contact.leadId;
                                  if (targetLeadId) {
                                    router.push(`/leads/create?id=${targetLeadId}`);
                                  }
                                }}
                                className="inline-flex items-center gap-1 text-blue-600 hover:underline cursor-pointer bg-blue-50/70 border border-blue-200 px-2 py-0.5 rounded text-[11px]"
                                title="Click to view original lead"
                              >
                                <span>
                                  {contact.lead?.firstName
                                    ? `${contact.lead.firstName} ${contact.lead.lastName || ""}`.trim()
                                    : "Linked Lead"}
                                </span>
                                <ExternalLink className="w-2.5 h-2.5" />
                              </span>
                            ) : (
                              <span className="text-slate-400 text-[11.5px]">Direct</span>
                            )}
                          </td>

                          {/* Contact Owner */}
                          <td className="py-2 px-3 text-slate-700 font-normal text-[13px]">
                            {contact.contactOwner}
                          </td>

                          {/* Actions */}
                          <td className="py-2 px-3 text-right">
                            <div className="flex items-center justify-end gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={() => handleOpenDealModalForContact(contact)}
                                title="Create / View Deals for this Contact"
                                className="p-1 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded transition-colors cursor-pointer"
                              >
                                <Briefcase className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setTaskModalContact(contact)}
                                title="Tasks & Follow-ups for this Contact"
                                className="p-1 text-slate-400 hover:text-[#1976d2] hover:bg-blue-50 rounded transition-colors cursor-pointer"
                              >
                                <CheckSquare className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleOpenEditModal(contact)}
                                title="Edit Contact"
                                className="p-1 text-slate-400 hover:text-blue-600 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleOpenDelete(contact)}
                                title="Delete Contact"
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

            {/* Pagination Controls */}
            <div className="bg-white border-t border-slate-200 px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-slate-600">
              <div className="flex items-center gap-1">
                <span>Total Records </span>
                <span className="font-semibold text-slate-800">{totalRecords}</span>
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

      {/* CREATE / EDIT CONTACT MODAL (With Designation and all Extra Fields) */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
            onClick={() => !actionLoading && setEditModalOpen(false)}
          />

          <div className="relative bg-white rounded-lg border border-slate-300 shadow-2xl max-w-xl w-full p-5 sm:p-6 z-10 animate-scaleUp max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <div>
                <h3 className="text-base font-semibold text-slate-800">
                  {modalMode === "edit" ? "Edit Contact" : "Create New Contact"}
                </h3>
                <p className="text-[12px] text-slate-500">
                  {modalMode === "edit"
                    ? `Update contact details and designation for ${selectedContact?.name}`
                    : "Fill in contact details to create a new CRM contact record"}
                </p>
              </div>
              <button
                onClick={() => setEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer p-1 rounded hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveContact} className="space-y-4 text-xs">
              {/* Linked Lead Info if present */}
              {selectedContact?.leadId && (
                <div className="p-3 bg-blue-50/70 border border-blue-200 rounded text-blue-900 flex items-center justify-between">
                  <div>
                    <span className="font-semibold block text-[12px]">Linked Original Lead</span>
                    <span className="text-[11px] text-blue-700">
                      This contact was converted from Lead ID: {typeof selectedContact.leadId === "object" ? selectedContact.leadId._id : selectedContact.leadId}
                    </span>
                  </div>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-medium">
                    Converted
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* First Name */}
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    First Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    placeholder="First Name"
                    className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500 text-xs"
                  />
                </div>

                {/* Last Name */}
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Last Name</label>
                  <input
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    placeholder="Last Name"
                    className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500 text-xs"
                  />
                </div>

                {/* Phone Number */}
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    Phone Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.phoneNumber}
                    onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                    placeholder="+971..."
                    className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500 text-xs"
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="email@example.com"
                    className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500 text-xs"
                  />
                </div>

                {/* Company */}
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Company</label>
                  <input
                    type="text"
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    placeholder="Company name"
                    className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500 text-xs"
                  />
                </div>

                {/* Designation (The Extra Field!) */}
                <div>
                  <label className="block text-slate-700 font-medium mb-1 flex items-center justify-between">
                    <span>Designation / Job Title</span>
                    <span className="text-[10px] text-blue-600 bg-blue-50 px-1 rounded font-medium">Extra Field</span>
                  </label>
                  <input
                    type="text"
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                    placeholder="e.g. Managing Director, Procurement Head"
                    className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500 text-xs font-medium"
                  />
                </div>

                {/* Contact Type */}
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Contact Type</label>
                  <select
                    value={formData.contactType}
                    onChange={(e) => setFormData({ ...formData, contactType: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500 text-xs cursor-pointer"
                  >
                    {CONTACT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Contact Owner */}
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Contact Owner</label>
                  {isAdmin ? (
                    <select
                      value={formData.contactOwner}
                      onChange={(e) => setFormData({ ...formData, contactOwner: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500 text-xs cursor-pointer"
                    >
                      {admins.map((adm) => (
                        <option key={adm.id} value={adm.name}>
                          {adm.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      readOnly
                      disabled
                      value={`${currentUser?.name || "You"} (Assigned to You)`}
                      className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-1.5 text-slate-600 text-xs cursor-not-allowed font-medium"
                    />
                  )}
                </div>

                {/* Industry */}
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Industry</label>
                  <select
                    value={formData.industry}
                    onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500 text-xs cursor-pointer"
                  >
                    {industryOptions.map((ind) => (
                      <option key={ind} value={ind}>
                        {ind}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Source */}
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Source</label>
                  <select
                    value={formData.source}
                    onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500 text-xs cursor-pointer"
                  >
                    {sourceOptions.map((src) => (
                      <option key={src} value={src}>
                        {src}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Notes / Description */}
              <div>
                <label className="block text-slate-700 font-medium mb-1">Notes / Description</label>
                <textarea
                  rows={3}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Additional background notes, relationship history, or instructions..."
                  className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500 text-xs"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 mt-4">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  disabled={actionLoading}
                  className="px-4 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium rounded text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-1.5 rounded bg-[#1976d2] hover:bg-[#1565c0] text-white font-medium text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {actionLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{modalMode === "edit" ? "Save Changes" : "Create Contact"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM MODAL */}
      {deleteModalOpen && contactToDelete && (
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
                  Delete Contact?
                </h3>
                <p className="text-[11px] text-slate-500">
                  This action permanently removes the contact from the CRM.
                </p>
              </div>
            </div>

            <div className="bg-slate-50 p-2.5 rounded border border-slate-200 text-xs mb-4">
              <p className="font-semibold text-slate-800">{contactToDelete.name}</p>
              <p className="text-[11px] text-slate-500">{contactToDelete.company || "No company"}</p>
              {contactToDelete.designation && (
                <p className="text-[10.5px] text-blue-600 mt-1 font-medium">{contactToDelete.designation}</p>
              )}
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
                <span>Delete Contact</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONTACT DEALS MODAL */}
      {dealModalContact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-fadeIn">
          <div className="relative bg-white rounded-lg border border-slate-300 shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto z-10">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50 sticky top-0 bg-white z-10">
              <div className="flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-purple-600" />
                <div>
                  <h3 className="text-[16px] font-semibold text-slate-900">
                    Deals for {dealModalContact.name}
                  </h3>
                  <p className="text-[11.5px] text-slate-500">
                    {dealModalContact.company || "Individual Contact"} &bull; Owner: {dealModalContact.contactOwner}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDealModalContact(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 text-xs">
              
              {/* Existing Deals List */}
              <div>
                <h4 className="text-[13px] font-bold text-slate-800 mb-2">
                  Existing Deals ({contactDeals.length})
                </h4>
                {contactDealsLoading ? (
                  <div className="py-6 text-center text-slate-400">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto text-purple-600 mb-1" />
                    <span>Loading contact deals...</span>
                  </div>
                ) : contactDeals.length === 0 ? (
                  <div className="p-4 bg-slate-50 border border-dashed border-slate-200 rounded text-center text-slate-400">
                    No deals linked to this contact yet. Use the form below to create one.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {contactDeals.map((dl) => (
                      <div
                        key={dl.id || dl._id}
                        className="p-2.5 rounded bg-slate-50 border border-slate-200 flex items-center justify-between"
                      >
                        <div>
                          <div className="font-semibold text-slate-900">{dl.title}</div>
                          <div className="text-[11px] text-slate-500">
                            {dl.service} &bull; Stage: <span className="font-medium text-blue-600">{dl.stage}</span> ({dl.probability}%)
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-slate-900 text-[13px]">
                            AED {dl.dealValue?.toLocaleString()}
                          </div>
                          <div className="text-[10.5px] text-purple-700 font-medium">
                            Weighted: AED {dl.weightedValue?.toLocaleString()}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Create New Deal Form */}
              <form onSubmit={handleSaveDealForContact} className="pt-4 border-t border-slate-200 space-y-3">
                <h4 className="text-[13px] font-bold text-slate-800">
                  + Add New Deal for this Contact
                </h4>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Deal Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={contactDealForm.title}
                    onChange={(e) => setContactDealForm({ ...contactDealForm, title: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Service <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={contactDealForm.service}
                      onChange={(e) => setContactDealForm({ ...contactDealForm, service: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 text-xs focus:outline-none focus:border-blue-500 cursor-pointer"
                    >
                      {DEFAULT_SERVICES.map((srv) => (
                        <option key={srv} value={srv}>{srv}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Deal Value (AED) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="500"
                      required
                      value={contactDealForm.dealValue}
                      onChange={(e) => setContactDealForm({ ...contactDealForm, dealValue: Number(e.target.value) })}
                      className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 font-bold text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Deal Stage <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={contactDealForm.stage}
                      onChange={(e) => {
                        const stg = e.target.value as DealStage;
                        setContactDealForm({
                          ...contactDealForm,
                          stage: stg,
                          probability: STAGE_PROBABILITIES[stg] ?? 10,
                        });
                      }}
                      className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 text-xs focus:outline-none focus:border-blue-500 cursor-pointer"
                    >
                      {DEAL_STAGES.map((stg) => (
                        <option key={stg} value={stg}>{stg} ({STAGE_PROBABILITIES[stg]}%)</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Expected Close Date
                    </label>
                    <input
                      type="date"
                      value={contactDealForm.expectedCloseDate}
                      onChange={(e) => setContactDealForm({ ...contactDealForm, expectedCloseDate: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Notes
                  </label>
                  <textarea
                    rows={2}
                    value={contactDealForm.description}
                    onChange={(e) => setContactDealForm({ ...contactDealForm, description: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setDealModalContact(null)}
                    className="px-3.5 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium rounded text-xs cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={savingContactDeal}
                    className="px-4 py-1.5 rounded bg-[#1976d2] hover:bg-[#1565c0] text-white font-medium text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {savingContactDeal && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Add Deal to Contact</span>
                  </button>
                </div>
              </form>

            </div>
          </div>
        </div>
      )}

      {/* CONTACT TASKS MODAL */}
      {taskModalContact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-fadeIn">
          <div className="relative bg-white rounded-lg border border-slate-300 shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto z-10 p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-[#1976d2]" />
                <div>
                  <h3 className="text-[16px] font-semibold text-slate-900">
                    Tasks & Follow-ups for {taskModalContact.name}
                  </h3>
                  <p className="text-[11.5px] text-slate-500">
                    {taskModalContact.company || "Contact"} &bull; {taskModalContact.email || "No email"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setTaskModalContact(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <RelatedTasksSection
              relatedType="Contact"
              relatedId={taskModalContact.id || (taskModalContact as any)._id}
              recordTitle={taskModalContact.name}
            />
          </div>
        </div>
      )}

    </DashboardShell>
  );
}
