"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import DashboardShell from "../../../components/DashboardShell";
import RelatedTasksSection from "../../../components/RelatedTasksSection";
import RelatedMeetingsSection from "../../../components/RelatedMeetingsSection";
import RelatedCallsSection from "../../../components/RelatedCallsSection";
import LeadNotesSection from "../../../components/LeadNotesSection";
import ZohoCreateTaskModal from "../../../components/ZohoCreateTaskModal";
import ZohoCreateMeetingModal from "../../../components/ZohoCreateMeetingModal";
import ZohoCallModal from "../../../components/ZohoCallModal";
import {
  X,
  User,
  ChevronDown,
  Loader2,
  CheckCircle,
  AlertCircle,
  Layers,
  Check,
  UserPlus,
  UserCheck,
  Briefcase,
  Plus,
} from "lucide-react";
import {
  Lead,
  LeadStatus,
  LEAD_STATUSES,
  AdminAssignee,
  createLead,
  updateLead,
  getLeadByIdClient,
  getAllAdminsForAssignment,
} from "../../api/client/leads";
import {
  Contact,
  CONTACT_TYPES,
  getContactByLeadIdClient,
  createContactFromLeadClient,
} from "../../api/client/contacts";
import {
  Deal,
  getDealsByLeadId,
  createDeal,
} from "../../api/client/salesForecast";
import {
  DEFAULT_SERVICES,
  DEAL_STAGES,
  STAGE_PROBABILITIES,
  DEFAULT_CURRENCY,
  DealStage,
} from "../../api/client/salesConstants";
import {
  getCurrentUser,
  isGlobalAdmin,
  isLeadOwnedByUser,
  AuthUser,
} from "../../utils/auth";

const INDUSTRY_OPTIONS = [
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
  "Media & Entertainment",
  "Telecommunications",
  "Other",
];

const SOURCE_OPTIONS = [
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

// Form data strictly matching Mongoose Lead Model
interface LeadFormData {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  company: string;
  industry: string;
  leadOwner: string;
  leadSource: string;
  leadStatus: LeadStatus | string;
  street: string;
  city: string;
  state: string;
  country: string;
  zipCode: string;
  notes: string;
  nextFollowupDate: string;
}

const defaultFormData: LeadFormData = {
  firstName: "",
  lastName: "",
  email: "",
  phoneNumber: "",
  company: "",
  industry: "Technology",
  leadOwner: "",
  leadSource: "Meta Paid Ads",
  leadStatus: "Not Contacted",
  street: "",
  city: "",
  state: "",
  country: "",
  zipCode: "",
  notes: "",
  nextFollowupDate: "",
};

function CreateLeadContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");

  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => getCurrentUser());
  const isAdmin = isGlobalAdmin(currentUser);
  const [admins, setAdmins] = useState<AdminAssignee[]>([]);
  const [formData, setFormData] = useState<LeadFormData>(defaultFormData);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Contact Integration states
  const [linkedContact, setLinkedContact] = useState<Contact | null>(null);
  const [checkingContact, setCheckingContact] = useState(false);
  const [createContactModalOpen, setCreateContactModalOpen] = useState(false);
  const [creatingContact, setCreatingContact] = useState(false);
  const [contactDesignation, setContactDesignation] = useState("");
  const [contactType, setContactType] = useState<string>("Customer");
  const [contactNotes, setContactNotes] = useState("");

  // Deals Integration states
  const [relatedDeals, setRelatedDeals] = useState<Deal[]>([]);
  const [dealsLoading, setDealsLoading] = useState(false);
  const [createDealModalOpen, setCreateDealModalOpen] = useState(false);
  const [creatingDeal, setCreatingDeal] = useState(false);
  const [dealForm, setDealForm] = useState({
    title: "",
    service: DEFAULT_SERVICES[0] as string,
    dealValue: 15000,
    stage: "Lead / Inquiry" as DealStage,
    probability: STAGE_PROBABILITIES["Lead / Inquiry"],
    expectedCloseDate: new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() + 1, 0)).toISOString().slice(0, 10),
    description: "",
  });

  // Zoho "Add New" Dropdown & Modal States (Matching Zoho CRM)
  const [addNewMenuOpen, setAddNewMenuOpen] = useState(false);
  const [callSubMenuOpen, setCallSubMenuOpen] = useState(false);
  const [isTopTaskModalOpen, setIsTopTaskModalOpen] = useState(false);
  const [isTopMeetingModalOpen, setIsTopMeetingModalOpen] = useState(false);
  const [isTopCallModalOpen, setIsTopCallModalOpen] = useState(false);
  const [topCallModalMode, setTopCallModalMode] = useState<"schedule" | "log">("schedule");
  const [activityRefreshKey, setActivityRefreshKey] = useState(0);

  // Check if contact and deals exist for this lead
  useEffect(() => {
    if (!editId) {
      setLinkedContact(null);
      setRelatedDeals([]);
      return;
    }
    setCheckingContact(true);
    getContactByLeadIdClient(editId)
      .then((contact) => {
        setLinkedContact(contact);
        if (contact?.designation) {
          setContactDesignation(contact.designation);
        }
      })
      .catch(() => setLinkedContact(null))
      .finally(() => setCheckingContact(false));

    setDealsLoading(true);
    getDealsByLeadId(editId)
      .then((dls) => setRelatedDeals(dls))
      .catch(() => setRelatedDeals([]))
      .finally(() => setDealsLoading(false));
  }, [editId]);

  // Load admins and current user session
  useEffect(() => {
    const user = getCurrentUser();
    setCurrentUser(user);
    const userIsAdmin = isGlobalAdmin(user);

    getAllAdminsForAssignment().then((admList) => {
      setAdmins(admList);
      if (!editId) {
        if (!userIsAdmin && user) {
          // Sub-admin always owns newly created leads
          setFormData((prev) => ({
            ...prev,
            leadOwner: user.name || user.email || "Sub-Admin",
          }));
        } else if (admList.length > 0) {
          // Default lead owner to current logged-in admin, or first admin
          const match = admList.find(
            (a) =>
              a.id === user?.id ||
              a.email.toLowerCase() === (user?.email || "").toLowerCase()
          );
          setFormData((prev) => ({
            ...prev,
            leadOwner: match ? match.name : admList[0].name,
          }));
        }
      }
    });
  }, [editId]);

  // If edit mode, fetch existing lead
  useEffect(() => {
    if (!editId) return;

    setLoading(true);
    getLeadByIdClient(editId)
      .then((lead) => {
        if (!lead) {
          setToast({
            type: "error",
            message: "Lead not found. Please return to Leads list.",
          });
          return;
        }

        const user = getCurrentUser();
        const userIsAdmin = isGlobalAdmin(user);
        if (!userIsAdmin && user && !isLeadOwnedByUser(lead, user)) {
          setToast({
            type: "error",
            message: "Access restricted: Sub-admins can only view and edit their own assigned leads.",
          });
          setTimeout(() => router.push("/leads"), 1500);
          return;
        }

        let formattedFollowup = "";
        if (lead.nextFollowupDate) {
          try {
            const d = new Date(lead.nextFollowupDate);
            formattedFollowup = d.toISOString().slice(0, 16);
          } catch {
            formattedFollowup = "";
          }
        }

        setFormData({
          firstName: lead.firstName || "",
          lastName: lead.lastName || "",
          email: lead.email || "",
          phoneNumber: lead.phoneNumber || lead.phone || "",
          company: lead.company || "",
          industry: lead.industry || "Technology",
          leadOwner: lead.leadOwner || "",
          leadSource: lead.leadSource || "Meta Paid Ads",
          leadStatus: lead.leadStatus || "Not Contacted",
          street: lead.street || "",
          city: lead.city || "",
          state: lead.state || "",
          country: lead.country || "",
          zipCode: lead.zipCode || "",
          notes: lead.notes || lead.description || "",
          nextFollowupDate: formattedFollowup,
        });
      })
      .catch((err) => {
        setToast({
          type: "error",
          message: err?.message || "Failed to load lead details",
        });
      })
      .finally(() => setLoading(false));
  }, [editId]);

  // Auto-dismiss toast after 4s
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleOpenCreateContactModal = () => {
    if (!formData.firstName.trim()) {
      setToast({
        type: "error",
        message: "First Name is required before creating a contact.",
      });
      return;
    }
    if (!formData.phoneNumber.trim()) {
      setToast({
        type: "error",
        message: "Phone number is required before creating a contact.",
      });
      return;
    }
    setCreateContactModalOpen(true);
  };

  const handleConfirmCreateContact = async () => {
    if (!editId) {
      setToast({
        type: "error",
        message: "Please save the lead first before creating a contact.",
      });
      return;
    }

    try {
      setCreatingContact(true);
      const newContact = await createContactFromLeadClient(
        {
          _id: editId,
          id: editId,
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          phoneNumber: formData.phoneNumber,
          company: formData.company,
          industry: formData.industry,
          leadOwner: formData.leadOwner,
          leadSource: formData.leadSource,
          notes: formData.notes,
        },
        {
          designation: contactDesignation.trim() || undefined,
          contactType,
          notes: contactNotes.trim() || formData.notes || undefined,
        }
      );

      setLinkedContact(newContact);
      setCreateContactModalOpen(false);
      setToast({
        type: "success",
        message: `Contact "${newContact.name}" successfully created and linked to this lead!`,
      });
    } catch (err: any) {
      setToast({
        type: "error",
        message: err?.message || "Failed to create contact for this lead",
      });
    } finally {
      setCreatingContact(false);
    }
  };

  // Deal handlers
  const handleOpenCreateDealModal = () => {
    setDealForm({
      title: `${formData.company || formData.firstName || "Lead"} - ${DEFAULT_SERVICES[0]}`,
      service: DEFAULT_SERVICES[0],
      dealValue: 15000,
      stage: "Lead / Inquiry",
      probability: STAGE_PROBABILITIES["Lead / Inquiry"],
      expectedCloseDate: new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() + 1, 0)).toISOString().slice(0, 10),
      description: formData.notes || "",
    });
    setCreateDealModalOpen(true);
  };

  const handleConfirmCreateDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealForm.title.trim()) {
      setToast({ type: "error", message: "Deal title is required." });
      return;
    }
    if (dealForm.dealValue < 0) {
      setToast({ type: "error", message: "Deal value must be non-negative." });
      return;
    }

    try {
      setCreatingDeal(true);
      const user = currentUser || getCurrentUser();
      const userIsAdmin = isGlobalAdmin(user);

      // Default owner to lead owner if found in admins list, or current user
      let ownerId = user?.id || user?._id;
      if (userIsAdmin && formData.leadOwner) {
        const matchingAdmin = admins.find(
          (a) => a.name.toLowerCase() === formData.leadOwner.toLowerCase()
        );
        if (matchingAdmin) ownerId = matchingAdmin.id;
      }

      const created = await createDeal({
        title: dealForm.title.trim(),
        leadId: editId || undefined,
        owner: ownerId,
        service: dealForm.service,
        dealValue: Number(dealForm.dealValue),
        currency: DEFAULT_CURRENCY,
        stage: dealForm.stage,
        probability: Number(dealForm.probability),
        expectedCloseDate: dealForm.expectedCloseDate ? new Date(dealForm.expectedCloseDate).toISOString() : undefined,
        description: dealForm.description.trim(),
      });

      setToast({ type: "success", message: `Deal "${created.title}" created successfully!` });
      setCreateDealModalOpen(false);

      if (editId) {
        const updatedDeals = await getDealsByLeadId(editId);
        setRelatedDeals(updatedDeals);
      }
    } catch (err: any) {
      setToast({ type: "error", message: err?.message || "Failed to create deal." });
    } finally {
      setCreatingDeal(false);
    }
  };

  const handleSubmit = async (saveAndNew = false) => {
    // Validation:
    // firstName (required), lastName (required), phoneNumber (required), leadSource (required), leadOwner (required)
    // email is optional
    if (!formData.firstName.trim()) {
      setToast({ type: "error", message: "First Name is required." });
      return;
    }
    if (!formData.lastName.trim()) {
      setToast({ type: "error", message: "Last Name is required." });
      return;
    }
    if (!formData.phoneNumber.trim()) {
      setToast({ type: "error", message: "Phone Number is required." });
      return;
    }
    if (!formData.leadSource || formData.leadSource === "-None-") {
      setToast({ type: "error", message: "Lead Source is required." });
      return;
    }
    if (!formData.leadOwner.trim()) {
      setToast({ type: "error", message: "Lead Owner must be selected." });
      return;
    }

    setSaving(true);
    try {
      const fName = formData.firstName.trim();
      const lName = formData.lastName.trim();
      const fullName = fName && lName ? `${fName} ${lName}` : fName || "Lead";

      // Payload strictly conforming to Mongoose Lead schema
      const payload: Partial<Lead> = {
        firstName: fName,
        lastName: lName,
        name: fullName,
        email: formData.email.trim() ? formData.email.trim().toLowerCase() : "",
        phoneNumber: formData.phoneNumber.trim(),
        phone: formData.phoneNumber.trim(),
        company: formData.company.trim() || undefined,
        industry: formData.industry === "-None-" ? undefined : formData.industry,
        leadOwner: formData.leadOwner,
        leadSource: formData.leadSource === "-None-" ? undefined : formData.leadSource,
        leadStatus: formData.leadStatus || "Not Contacted",
        street: formData.street.trim() || undefined,
        city: formData.city.trim() || undefined,
        state: formData.state.trim() || undefined,
        country: formData.country.trim() || undefined,
        zipCode: formData.zipCode.trim() || undefined,
        notes: formData.notes.trim(),
        nextFollowupDate: formData.nextFollowupDate
          ? new Date(formData.nextFollowupDate).toISOString()
          : null,
      };

      if (editId) {
        await updateLead(editId, payload);
        setToast({ type: "success", message: "Lead updated successfully!" });
        setTimeout(() => router.push("/leads"), 800);
      } else {
        await createLead(payload);
        setToast({ type: "success", message: "Lead created successfully!" });

        if (saveAndNew) {
          // Reset form for next entry, preserve leadOwner
          setFormData({
            ...defaultFormData,
            leadOwner: formData.leadOwner,
          });
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
          setTimeout(() => router.push("/leads"), 800);
        }
      }
    } catch (err: any) {
      setToast({
        type: "error",
        message: err?.message || "Failed to save lead. Please check details.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full bg-white min-h-[calc(100vh-4rem)] p-3 sm:p-7 pb-24 text-slate-800 font-sans">
      {/* Toast Alert */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-md shadow-lg text-[13.5px] font-medium border animate-fadeIn transition-all ${
            toast.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-rose-50 text-rose-800 border-rose-200"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{toast.message}</span>
          <button
            onClick={() => setToast(null)}
            className="ml-2 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Header Row: Zoho CRM Header + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200/80 mb-6">
        <div>
          <h1 className="text-[20px] sm:text-[22px] font-semibold text-slate-900 tracking-tight">
            {editId ? "Edit Lead" : "Create Lead"}
          </h1>
        </div>

        {/* Action Buttons: Cancel, Create Contact, Save and New, Save */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {editId && (
            linkedContact ? (
              <button
                type="button"
                onClick={() =>
                  router.push(
                    `/contacts?search=${encodeURIComponent(
                      linkedContact.name || linkedContact.email || ""
                    )}`
                  )
                }
                className="px-3.5 py-1.5 border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-medium rounded text-[13px] sm:text-[13.5px] transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                title="A contact is already linked to this lead. Click to view contact in Contacts module."
              >
                <UserCheck className="w-4 h-4 text-emerald-600" />
                <span>Contact: {linkedContact.name}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleOpenCreateContactModal}
                disabled={creatingContact || loading}
                className="px-3.5 py-1.5 border border-blue-400 bg-blue-50 hover:bg-blue-100 text-[#1976d2] font-semibold rounded text-[13px] sm:text-[13.5px] transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                title="Convert this lead into a permanent Contact record"
              >
                {creatingContact ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#1976d2]" />
                ) : (
                  <UserPlus className="w-4 h-4 text-[#1976d2]" />
                )}
                <span>Create Contact</span>
              </button>
            )
          )}

          {editId && (
            <button
              type="button"
              onClick={handleOpenCreateDealModal}
              disabled={creatingDeal || loading}
              className="px-3.5 py-1.5 border border-purple-300 bg-purple-50 hover:bg-purple-100 text-purple-700 font-semibold rounded text-[13px] sm:text-[13.5px] transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
              title="Create a sales deal for this lead"
            >
              <Briefcase className="w-4 h-4 text-purple-600" />
              <span>Create Deal</span>
            </button>
          )}

          {/* Zoho CRM "Add New ▾" Dropdown (Screenshot 1) */}
          {editId && (
            <div className="relative inline-block text-left">
              <button
                type="button"
                onClick={() => {
                  setAddNewMenuOpen(!addNewMenuOpen);
                  setCallSubMenuOpen(false);
                }}
                className="px-3.5 py-1.5 border border-blue-500 bg-[#1976d2] hover:bg-blue-700 text-white font-semibold rounded text-[13px] sm:text-[13.5px] transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <span>Add New</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {addNewMenuOpen && (
                <div
                  className="origin-top-right absolute right-0 mt-1 w-44 rounded-md shadow-lg bg-white ring-1 ring-black/5 divide-y divide-slate-100 z-50 animate-in fade-in duration-100"
                  onMouseLeave={() => {
                    setAddNewMenuOpen(false);
                    setCallSubMenuOpen(false);
                  }}
                >
                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsTopTaskModalOpen(true);
                        setAddNewMenuOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-[13px] text-slate-700 hover:bg-slate-100 hover:text-slate-900 flex items-center gap-2 cursor-pointer"
                    >
                      Task
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsTopMeetingModalOpen(true);
                        setAddNewMenuOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-[13px] text-slate-700 hover:bg-slate-100 hover:text-slate-900 flex items-center gap-2 cursor-pointer"
                    >
                      Meeting
                    </button>

                    {/* Call item with sub-menu */}
                    <div
                      className="relative"
                      onMouseEnter={() => setCallSubMenuOpen(true)}
                    >
                      <button
                        type="button"
                        onClick={() => setCallSubMenuOpen(!callSubMenuOpen)}
                        className="w-full text-left px-4 py-2 text-[13px] text-slate-700 hover:bg-slate-100 hover:text-slate-900 flex items-center justify-between cursor-pointer"
                      >
                        <span>Call</span>
                        <ChevronDown className="w-3.5 h-3.5 -rotate-90 text-slate-400" />
                      </button>

                      {callSubMenuOpen && (
                        <div className="absolute right-full top-0 mr-1 w-44 rounded-md shadow-lg bg-white ring-1 ring-black/5 py-1 z-50 animate-in fade-in duration-100">
                          <button
                            type="button"
                            onClick={() => {
                              setTopCallModalMode("schedule");
                              setIsTopCallModalOpen(true);
                              setAddNewMenuOpen(false);
                              setCallSubMenuOpen(false);
                            }}
                            className="w-full text-left px-4 py-2 text-[13px] text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                          >
                            Schedule a call
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTopCallModalMode("log");
                              setIsTopCallModalOpen(true);
                              setAddNewMenuOpen(false);
                              setCallSubMenuOpen(false);
                            }}
                            className="w-full text-left px-4 py-2 text-[13px] text-slate-700 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                          >
                            Log a call
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => router.push("/leads")}
            disabled={saving}
            className="px-4 py-1.5 border border-[#cbd5e1] bg-white hover:bg-slate-50 text-slate-700 font-medium rounded text-[13.5px] sm:text-[14px] transition-colors cursor-pointer disabled:opacity-60 shadow-2xs"
          >
            Cancel
          </button>

          {!editId && (
            <button
              type="button"
              onClick={() => handleSubmit(true)}
              disabled={saving}
              className="px-4 py-1.5 border border-[#cbd5e1] bg-white hover:bg-slate-50 text-slate-700 font-medium rounded text-[13.5px] sm:text-[14px] transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60 shadow-2xs"
            >
              <span>Save and New</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleSubmit(false)}
            disabled={saving}
            className="px-6 py-1.5 rounded bg-[#1976d2] hover:bg-[#1565c0] text-white font-medium text-[13.5px] sm:text-[14px] shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : null}
            <span>Save</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-16 text-center">
          <Loader2 className="w-7 h-7 animate-spin mx-auto text-[#1976d2] mb-3" />
          <p className="text-[14px] text-slate-500 font-medium">Loading lead details...</p>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit(false);
          }}
          className="space-y-8"
        >
          {/* Linked Contact Banner / Callout for existing Lead */}
          {editId && (
            linkedContact ? (
              <div className="bg-emerald-50/80 border border-emerald-200/90 rounded-lg p-3 sm:p-3.5 flex flex-wrap items-center justify-between gap-3 text-[12.5px] shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-emerald-950">Linked Contact Record:</span>
                      <span className="font-medium text-emerald-900">{linkedContact.name}</span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                        {linkedContact.contactType}
                      </span>
                    </div>
                    <div className="text-[11.5px] text-emerald-700 mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                      {linkedContact.designation && (
                        <span>Designation: <strong>{linkedContact.designation}</strong></span>
                      )}
                      {linkedContact.email && <span>Email: {linkedContact.email}</span>}
                      {linkedContact.phoneNumber && <span>Phone: {linkedContact.phoneNumber}</span>}
                      {linkedContact.contactOwner && <span>Owner: {linkedContact.contactOwner}</span>}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      `/contacts?search=${encodeURIComponent(
                        linkedContact.name || linkedContact.email || ""
                      )}`
                    )
                  }
                  className="px-3.5 py-1.5 bg-white hover:bg-emerald-50 border border-emerald-300 text-emerald-800 font-medium rounded text-[12px] transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                >
                  <span>Open in Contacts</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            ) : (
              <div className="bg-sky-50/70 border border-sky-200/80 rounded-lg p-3 sm:p-3.5 flex flex-wrap items-center justify-between gap-3 text-[12.5px] shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-sky-100 border border-sky-200 flex items-center justify-center text-[#1976d2] shrink-0">
                    <UserPlus className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">No Contact Linked:</span>
                    <span className="text-slate-600 ml-1.5">
                      You can convert this lead into a permanent Contact record with custom designation and role.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleOpenCreateContactModal}
                  disabled={loading}
                  className="px-3.5 py-1.5 bg-[#1976d2] hover:bg-[#1565c0] text-white font-medium rounded text-[12px] transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Create Contact</span>
                </button>
              </div>
            )
          )}

          {/* SECTION 1: Lead Information (Fields strictly from Mongoose Model) */}
          <div className="space-y-4">
            <h2 className="text-[15px] sm:text-[16px] font-semibold text-slate-800">
              Lead Information
            </h2>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-x-12 gap-y-3.5">
              
              {/* LEFT COLUMN: Row 1 - First Name (Required: Red Left Bar) */}
              <div className="flex flex-col sm:flex-row sm:items-center">
                <label className="sm:w-44 text-left sm:text-right sm:pr-4 text-[13.5px] sm:text-[14px] text-slate-600 font-normal mb-1 sm:mb-0 shrink-0">
                  First Name
                </label>
                <div className="flex-1 max-w-md">
                  <input
                    type="text"
                    required
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    placeholder=""
                    className="w-full h-[38px] bg-white border border-[#cbd5e1] border-l-[3.5px] border-l-[#ef4444] hover:border-slate-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600/30 rounded px-3 text-[13.5px] sm:text-[14px] text-slate-800 placeholder:text-slate-400 transition-colors"
                  />
                </div>
              </div>

              {/* RIGHT COLUMN: Row 1 - Last Name (Required: Red Left Bar) */}
              <div className="flex flex-col sm:flex-row sm:items-center">
                <label className="sm:w-44 text-left sm:text-right sm:pr-4 text-[13.5px] sm:text-[14px] text-slate-600 font-normal mb-1 sm:mb-0 shrink-0">
                  Last Name
                </label>
                <div className="flex-1 max-w-md">
                  <input
                    type="text"
                    required
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    placeholder=""
                    className="w-full h-[38px] bg-white border border-[#cbd5e1] border-l-[3.5px] border-l-[#ef4444] hover:border-slate-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600/30 rounded px-3 text-[13.5px] sm:text-[14px] text-slate-800 placeholder:text-slate-400 transition-colors"
                  />
                </div>
              </div>

              {/* LEFT COLUMN: Row 2 - Email (Optional) */}
              <div className="flex flex-col sm:flex-row sm:items-center">
                <label className="sm:w-44 text-left sm:text-right sm:pr-4 text-[13.5px] sm:text-[14px] text-slate-600 font-normal mb-1 sm:mb-0 shrink-0">
                  Email
                </label>
                <div className="flex-1 max-w-md">
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder=""
                    className="w-full h-[38px] bg-white border border-[#cbd5e1] hover:border-slate-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600/30 rounded px-3 text-[13.5px] sm:text-[14px] text-slate-800 placeholder:text-slate-400 transition-colors"
                  />
                </div>
              </div>

              {/* RIGHT COLUMN: Row 2 - Company (Optional) */}
              <div className="flex flex-col sm:flex-row sm:items-center">
                <label className="sm:w-44 text-left sm:text-right sm:pr-4 text-[13.5px] sm:text-[14px] text-slate-600 font-normal mb-1 sm:mb-0 shrink-0">
                  Company
                </label>
                <div className="flex-1 max-w-md">
                  <input
                    type="text"
                    name="company"
                    value={formData.company}
                    onChange={handleChange}
                    placeholder=""
                    className="w-full h-[38px] bg-white border border-[#cbd5e1] hover:border-slate-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600/30 rounded px-3 text-[13.5px] sm:text-[14px] text-slate-800 placeholder:text-slate-400 transition-colors"
                  />
                </div>
              </div>

              {/* LEFT COLUMN: Row 3 - Phone Number (Required: Red Left Bar) */}
              <div className="flex flex-col sm:flex-row sm:items-center">
                <label className="sm:w-44 text-left sm:text-right sm:pr-4 text-[13.5px] sm:text-[14px] text-slate-600 font-normal mb-1 sm:mb-0 shrink-0">
                  Phone Number
                </label>
                <div className="flex-1 max-w-md">
                  <input
                    type="tel"
                    required
                    name="phoneNumber"
                    value={formData.phoneNumber}
                    onChange={handleChange}
                    placeholder=""
                    className="w-full h-[38px] bg-white border border-[#cbd5e1] border-l-[3.5px] border-l-[#ef4444] hover:border-slate-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600/30 rounded px-3 text-[13.5px] sm:text-[14px] text-slate-800 placeholder:text-slate-400 transition-colors"
                  />
                </div>
              </div>

              {/* RIGHT COLUMN: Row 3 - Lead Owner */}
              <div className="flex flex-col sm:flex-row sm:items-center">
                <label className="sm:w-44 text-left sm:text-right sm:pr-4 text-[13.5px] sm:text-[14px] text-slate-600 font-normal mb-1 sm:mb-0 shrink-0">
                  Lead Owner
                </label>
                <div className="flex-1 max-w-md relative flex items-center">
                  {isAdmin ? (
                    <>
                      <select
                        required
                        name="leadOwner"
                        value={formData.leadOwner}
                        onChange={handleChange}
                        className="w-full h-[38px] bg-white border border-[#cbd5e1] border-l-[3.5px] border-l-[#ef4444] hover:border-slate-400 focus:border-blue-600 focus:outline-none rounded pl-3 pr-14 text-[13.5px] sm:text-[14px] text-slate-800 font-normal cursor-pointer appearance-none transition-colors"
                      >
                        <option value="" disabled>Select Owner</option>
                        {admins.map((adm) => (
                          <option key={adm.id} value={adm.name}>
                            {adm.name}
                          </option>
                        ))}
                      </select>
                      <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5 pointer-events-none text-slate-500">
                        <ChevronDown className="w-3.5 h-3.5" />
                        <User className="w-4 h-4 text-slate-400" />
                      </div>
                    </>
                  ) : (
                    <>
                      <input
                        type="text"
                        readOnly
                        disabled
                        value={`${formData.leadOwner || currentUser?.name || "You"} (Assigned to You)`}
                        className="w-full h-[38px] bg-slate-50 border border-[#cbd5e1] border-l-[3.5px] border-l-[#1976d2] rounded pl-3 pr-10 text-[13.5px] sm:text-[14px] text-slate-700 font-medium cursor-not-allowed"
                      />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center pointer-events-none text-slate-400">
                        <User className="w-4 h-4 text-slate-400" />
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* LEFT COLUMN: Row 4 - Lead Status (Enum: 15 Statuses) */}
              <div className="flex flex-col sm:flex-row sm:items-center">
                <label className="sm:w-44 text-left sm:text-right sm:pr-4 text-[13.5px] sm:text-[14px] text-slate-600 font-normal mb-1 sm:mb-0 shrink-0">
                  Lead Status
                </label>
                <div className="flex-1 max-w-md relative flex items-center">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-blue-500 pointer-events-none" />
                  <select
                    name="leadStatus"
                    value={formData.leadStatus}
                    onChange={handleChange}
                    className="w-full h-[38px] bg-white border border-[#cbd5e1] hover:border-slate-400 focus:border-blue-600 focus:outline-none rounded pl-7 pr-8 text-[13.5px] sm:text-[14px] text-slate-800 font-normal cursor-pointer appearance-none transition-colors"
                  >
                    {LEAD_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* RIGHT COLUMN: Row 4 - Lead Source (Required: Red Left Bar) */}
              <div className="flex flex-col sm:flex-row sm:items-center">
                <label className="sm:w-44 text-left sm:text-right sm:pr-4 text-[13.5px] sm:text-[14px] text-slate-600 font-normal mb-1 sm:mb-0 shrink-0">
                  Lead Source
                </label>
                <div className="flex-1 max-w-md relative flex items-center">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#f59e0b] pointer-events-none" />
                  <select
                    required
                    name="leadSource"
                    value={formData.leadSource}
                    onChange={handleChange}
                    className="w-full h-[38px] bg-white border border-[#cbd5e1] border-l-[3.5px] border-l-[#ef4444] hover:border-slate-400 focus:border-blue-600 focus:outline-none rounded pl-8 pr-8 text-[13.5px] sm:text-[14px] text-slate-800 font-normal cursor-pointer appearance-none transition-colors"
                  >
                    {SOURCE_OPTIONS.map((src) => (
                      <option key={src} value={src}>
                        {src === "-None-" ? "-None-" : src}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* LEFT COLUMN: Row 5 - Next Follow-up Date */}
              <div className="flex flex-col sm:flex-row sm:items-center">
                <label className="sm:w-44 text-left sm:text-right sm:pr-4 text-[13.5px] sm:text-[14px] text-slate-600 font-normal mb-1 sm:mb-0 shrink-0">
                  Next Follow-up
                </label>
                <div className="flex-1 max-w-md">
                  <input
                    type="datetime-local"
                    name="nextFollowupDate"
                    value={formData.nextFollowupDate}
                    onChange={handleChange}
                    className="w-full h-[38px] bg-white border border-[#cbd5e1] hover:border-slate-400 focus:border-blue-600 focus:outline-none rounded px-3 text-[13.5px] sm:text-[14px] text-slate-800 transition-colors cursor-pointer"
                  />
                </div>
              </div>

              {/* RIGHT COLUMN: Row 5 - Industry */}
              <div className="flex flex-col sm:flex-row sm:items-center">
                <label className="sm:w-44 text-left sm:text-right sm:pr-4 text-[13.5px] sm:text-[14px] text-slate-600 font-normal mb-1 sm:mb-0 shrink-0">
                  Industry
                </label>
                <div className="flex-1 max-w-md relative flex items-center">
                  <select
                    name="industry"
                    value={formData.industry}
                    onChange={handleChange}
                    className="w-full h-[38px] bg-white border border-[#cbd5e1] hover:border-slate-400 focus:border-blue-600 focus:outline-none rounded px-3 pr-8 text-[13.5px] sm:text-[14px] text-slate-800 font-normal cursor-pointer appearance-none transition-colors"
                  >
                    {INDUSTRY_OPTIONS.map((ind) => (
                      <option key={ind} value={ind}>
                        {ind}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

            </div>
          </div>

          {/* SECTION 2: Address Information (Strictly from Mongoose Model) */}
          <div className="space-y-4 pt-4 border-t border-slate-200/70">
            <h2 className="text-[15px] sm:text-[16px] font-semibold text-slate-800">
              Address Information
            </h2>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-x-12 gap-y-3.5">
              {/* Street */}
              <div className="flex flex-col sm:flex-row sm:items-center">
                <label className="sm:w-44 text-left sm:text-right sm:pr-4 text-[13.5px] sm:text-[14px] text-slate-600 font-normal mb-1 sm:mb-0 shrink-0">
                  Street
                </label>
                <div className="flex-1 max-w-md">
                  <input
                    type="text"
                    name="street"
                    value={formData.street}
                    onChange={handleChange}
                    placeholder=""
                    className="w-full h-[38px] bg-white border border-[#cbd5e1] hover:border-slate-400 focus:border-blue-600 focus:outline-none rounded px-3 text-[13.5px] sm:text-[14px] text-slate-800 placeholder:text-slate-400 transition-colors"
                  />
                </div>
              </div>

              {/* Zip / Postal Code */}
              <div className="flex flex-col sm:flex-row sm:items-center">
                <label className="sm:w-44 text-left sm:text-right sm:pr-4 text-[13.5px] sm:text-[14px] text-slate-600 font-normal mb-1 sm:mb-0 shrink-0">
                  Zip / Postal Code
                </label>
                <div className="flex-1 max-w-md">
                  <input
                    type="text"
                    name="zipCode"
                    value={formData.zipCode}
                    onChange={handleChange}
                    placeholder=""
                    className="w-full h-[38px] bg-white border border-[#cbd5e1] hover:border-slate-400 focus:border-blue-600 focus:outline-none rounded px-3 text-[13.5px] sm:text-[14px] text-slate-800 placeholder:text-slate-400 transition-colors"
                  />
                </div>
              </div>

              {/* City */}
              <div className="flex flex-col sm:flex-row sm:items-center">
                <label className="sm:w-44 text-left sm:text-right sm:pr-4 text-[13.5px] sm:text-[14px] text-slate-600 font-normal mb-1 sm:mb-0 shrink-0">
                  City
                </label>
                <div className="flex-1 max-w-md">
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    placeholder=""
                    className="w-full h-[38px] bg-white border border-[#cbd5e1] hover:border-slate-400 focus:border-blue-600 focus:outline-none rounded px-3 text-[13.5px] sm:text-[14px] text-slate-800 placeholder:text-slate-400 transition-colors"
                  />
                </div>
              </div>

              {/* Country */}
              <div className="flex flex-col sm:flex-row sm:items-center">
                <label className="sm:w-44 text-left sm:text-right sm:pr-4 text-[13.5px] sm:text-[14px] text-slate-600 font-normal mb-1 sm:mb-0 shrink-0">
                  Country
                </label>
                <div className="flex-1 max-w-md">
                  <input
                    type="text"
                    name="country"
                    value={formData.country}
                    onChange={handleChange}
                    placeholder=""
                    className="w-full h-[38px] bg-white border border-[#cbd5e1] hover:border-slate-400 focus:border-blue-600 focus:outline-none rounded px-3 text-[13.5px] sm:text-[14px] text-slate-800 placeholder:text-slate-400 transition-colors"
                  />
                </div>
              </div>

              {/* State */}
              <div className="flex flex-col sm:flex-row sm:items-center">
                <label className="sm:w-44 text-left sm:text-right sm:pr-4 text-[13.5px] sm:text-[14px] text-slate-600 font-normal mb-1 sm:mb-0 shrink-0">
                  State / Province
                </label>
                <div className="flex-1 max-w-md">
                  <input
                    type="text"
                    name="state"
                    value={formData.state}
                    onChange={handleChange}
                    placeholder=""
                    className="w-full h-[38px] bg-white border border-[#cbd5e1] hover:border-slate-400 focus:border-blue-600 focus:outline-none rounded px-3 text-[13.5px] sm:text-[14px] text-slate-800 placeholder:text-slate-400 transition-colors"
                  />
                </div>
              </div>

            </div>
          </div>

          {/* SECTION 3: Notes (Strictly from Mongoose Model: notes) */}
          <div className="space-y-4 pt-4 border-t border-slate-200/70">
            <h2 className="text-[15px] sm:text-[16px] font-semibold text-slate-800">
              Notes
            </h2>

            <div className="flex flex-col sm:flex-row sm:items-start">
              <label className="sm:w-44 text-left sm:text-right sm:pr-4 text-[13.5px] sm:text-[14px] text-slate-600 font-normal mb-1 sm:mb-0 sm:pt-2 shrink-0">
                Notes
              </label>
              <div className="flex-1 max-w-2xl">
                <textarea
                  rows={4}
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder="Enter prospect discussion notes, requirements, or follow-up details..."
                  className="w-full bg-white border border-[#cbd5e1] hover:border-slate-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600/30 rounded px-3 py-2 text-[13.5px] sm:text-[14px] text-slate-800 placeholder:text-slate-400 transition-colors resize-y"
                />
              </div>
            </div>
          </div>

          {/* Bottom Action Bar: Same buttons as top for quick workflow */}
          <div className="flex items-center justify-end gap-2.5 pt-6 border-t border-slate-200">
            <button
              type="button"
              onClick={() => router.push("/leads")}
              disabled={saving}
              className="px-4 py-1.5 border border-[#cbd5e1] bg-white hover:bg-slate-50 text-slate-700 font-medium rounded text-[13.5px] sm:text-[14px] transition-colors cursor-pointer disabled:opacity-60 shadow-2xs"
            >
              Cancel
            </button>

            {!editId && (
              <button
                type="button"
                onClick={() => handleSubmit(true)}
                disabled={saving}
                className="px-4 py-1.5 border border-[#cbd5e1] bg-white hover:bg-slate-50 text-slate-700 font-medium rounded text-[13.5px] sm:text-[14px] transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60 shadow-2xs"
              >
                <span>Save and New</span>
              </button>
            )}

            <button
              type="submit"
              disabled={saving}
              className="px-6 py-1.5 rounded bg-[#1976d2] hover:bg-[#1565c0] text-white font-medium text-[13.5px] sm:text-[14px] shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : null}
              <span>Save</span>
            </button>
          </div>
        </form>
      )}

      {/* RELATED DEALS SECTION (Only in Edit / Detail Mode) */}
      {editId && (
        <div className="mt-8 pt-6 border-t border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-[#1976d2]" />
              <h2 className="text-[16px] font-semibold text-slate-900">
                Related Deals ({relatedDeals.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={handleOpenCreateDealModal}
              className="px-3 py-1.5 rounded bg-[#1976d2] hover:bg-[#1565c0] text-white text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Deal</span>
            </button>
          </div>

          {dealsLoading ? (
            <div className="py-8 text-center text-slate-400">
              <Loader2 className="w-5 h-5 animate-spin mx-auto text-[#1976d2] mb-1" />
              <span className="text-xs">Loading related deals...</span>
            </div>
          ) : relatedDeals.length === 0 ? (
            <div className="p-6 rounded-lg border border-dashed border-slate-300 text-center text-slate-500 bg-slate-50/50">
              <p className="text-[13px] font-medium text-slate-700">No deals linked to this lead yet</p>
              <p className="text-[11.5px] text-slate-400 mt-1">
                Click "Add Deal" to associate sales opportunities, proposal values, and forecasts.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
              <table className="w-full text-left text-[12.5px] border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold text-[11px] uppercase tracking-wider">
                    <th className="py-2.5 px-3">Title</th>
                    <th className="py-2.5 px-3">Service</th>
                    <th className="py-2.5 px-3">Deal Value</th>
                    <th className="py-2.5 px-3">Stage</th>
                    <th className="py-2.5 px-3">Probability</th>
                    <th className="py-2.5 px-3">Weighted Value</th>
                    <th className="py-2.5 px-3">Owner</th>
                    <th className="py-2.5 px-3">Expected Close</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {relatedDeals.map((dl) => (
                    <tr key={dl.id || dl._id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3 font-semibold text-slate-900">{dl.title}</td>
                      <td className="py-2.5 px-3 text-slate-700">{dl.service}</td>
                      <td className="py-2.5 px-3 font-bold text-slate-900">AED {dl.dealValue?.toLocaleString()}</td>
                      <td className="py-2.5 px-3 font-medium text-blue-700">{dl.stage}</td>
                      <td className="py-2.5 px-3 text-slate-600">{dl.probability}%</td>
                      <td className="py-2.5 px-3 font-semibold text-purple-700">AED {dl.weightedValue?.toLocaleString()}</td>
                      <td className="py-2.5 px-3 text-slate-600">{dl.ownerName}</td>
                      <td className="py-2.5 px-3 text-slate-500">
                        {dl.expectedCloseDate ? new Date(dl.expectedCloseDate).toLocaleDateString() : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {/* Interactive Lead Notes (Matching Decimal CRM / Zoho CRM) */}
          <LeadNotesSection
            leadId={editId}
            leadName={`${formData.firstName} ${formData.lastName}`.trim() || "Lead"}
            className="mt-6"
          />

          {/* Related Tasks & Follow-ups */}
          <RelatedTasksSection
            key={`tasks-${activityRefreshKey}`}
            relatedType="Lead"
            relatedId={editId}
            recordTitle={`${formData.firstName} ${formData.lastName}`.trim()}
          />

          {/* Related Meetings */}
          <RelatedMeetingsSection
            key={`meetings-${activityRefreshKey}`}
            relatedType="Lead"
            relatedId={editId}
            recordTitle={`${formData.firstName} ${formData.lastName}`.trim()}
          />

          {/* Related Calls */}
          <RelatedCallsSection
            key={`calls-${activityRefreshKey}`}
            relatedType="Lead"
            relatedId={editId}
            recordTitle={`${formData.firstName} ${formData.lastName}`.trim()}
          />
        </div>
      )}

      {/* TOP "ADD NEW" MODALS FOR LEAD */}
      {editId && (
        <>
          <ZohoCreateTaskModal
            isOpen={isTopTaskModalOpen}
            onClose={() => setIsTopTaskModalOpen(false)}
            prefillRelatedType="Lead"
            prefillRelatedId={editId}
            prefillContactName={`${formData.firstName} ${formData.lastName}`.trim()}
            onTaskCreated={() => setActivityRefreshKey((k) => k + 1)}
          />

          <ZohoCreateMeetingModal
            isOpen={isTopMeetingModalOpen}
            onClose={() => setIsTopMeetingModalOpen(false)}
            prefillRelatedType="Lead"
            prefillRelatedId={editId}
            prefillRelatedName={`${formData.firstName} ${formData.lastName}`.trim()}
            onMeetingCreated={() => setActivityRefreshKey((k) => k + 1)}
          />

          <ZohoCallModal
            isOpen={isTopCallModalOpen}
            onClose={() => setIsTopCallModalOpen(false)}
            mode={topCallModalMode}
            prefillCallFor="Lead"
            prefillRelatedId={editId}
            prefillRelatedName={`${formData.firstName} ${formData.lastName}`.trim()}
            onCallSaved={() => setActivityRefreshKey((k) => k + 1)}
          />
        </>
      )}

      {/* CREATE CONTACT FROM LEAD MODAL */}
      {createContactModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={() => !creatingContact && setCreateContactModalOpen(false)}
          />

          <div className="relative bg-white rounded-lg border border-slate-300 shadow-2xl max-w-lg w-full p-5 sm:p-6 z-10 animate-scaleUp">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-[#1976d2]">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Create Contact from Lead
                  </h3>
                  <p className="text-[12px] text-slate-500">
                    Convert this lead into a permanent Contact record with custom designation.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !creatingContact && setCreateContactModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <div className="py-4 space-y-3.5 text-xs">
              {/* Readonly Summary of Lead Info */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-md">
                <div className="grid grid-cols-2 gap-2 text-[11.5px]">
                  <div>
                    <span className="text-slate-400 block">Lead Name</span>
                    <span className="font-semibold text-slate-800">
                      {formData.firstName} {formData.lastName}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Email</span>
                    <span className="font-medium text-slate-700 truncate block">
                      {formData.email || "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Phone</span>
                    <span className="font-medium text-slate-700">
                      {formData.phoneNumber}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Company</span>
                    <span className="font-medium text-slate-700">
                      {formData.company || "—"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Extra Field: Designation / Title */}
              <div>
                <label className="block text-slate-700 font-semibold mb-1 flex items-center justify-between">
                  <span>Designation / Job Title</span>
                  <span className="text-[10px] text-blue-600 bg-blue-50 px-1.5 py-0.2 rounded font-medium">Extra Field</span>
                </label>
                <input
                  type="text"
                  value={contactDesignation}
                  onChange={(e) => setContactDesignation(e.target.value)}
                  placeholder="e.g. Managing Director, VP of Sales, Operations Head"
                  className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500 font-medium text-xs"
                />
              </div>

              {/* Contact Type */}
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Contact Type
                </label>
                <select
                  value={contactType}
                  onChange={(e) => setContactType(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500 cursor-pointer text-xs"
                >
                  {CONTACT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              {/* Contact Notes */}
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Notes / Relationship Description
                </label>
                <textarea
                  rows={2}
                  value={contactNotes}
                  onChange={(e) => setContactNotes(e.target.value)}
                  placeholder="Add specific notes about this contact..."
                  className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500 text-xs"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setCreateContactModalOpen(false)}
                disabled={creatingContact}
                className="px-4 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium rounded text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmCreateContact}
                disabled={creatingContact}
                className="px-5 py-1.5 rounded bg-[#1976d2] hover:bg-[#1565c0] text-white font-medium text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {creatingContact && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Create Contact</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE DEAL MODAL */}
      {createDealModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={() => !creatingDeal && setCreateDealModalOpen(false)}
          />

          <div className="relative bg-white rounded-lg border border-slate-300 shadow-2xl max-w-lg w-full p-5 sm:p-6 z-10 animate-scaleUp">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-600">
                  <Briefcase className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900">Create Deal for Lead</h3>
                  <p className="text-[12px] text-slate-500">
                    Lead: {formData.firstName} {formData.lastName} ({formData.company || "No Company"})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !creatingDeal && setCreateDealModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmCreateDeal} className="py-4 space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Deal Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={dealForm.title}
                  onChange={(e) => setDealForm({ ...dealForm, title: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500 font-medium text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Service <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={dealForm.service}
                    onChange={(e) => setDealForm({ ...dealForm, service: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500 cursor-pointer text-xs"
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
                    value={dealForm.dealValue}
                    onChange={(e) => setDealForm({ ...dealForm, dealValue: Number(e.target.value) })}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 font-bold focus:outline-none focus:border-blue-500 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Deal Stage <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={dealForm.stage}
                    onChange={(e) => {
                      const stg = e.target.value as DealStage;
                      setDealForm({
                        ...dealForm,
                        stage: stg,
                        probability: STAGE_PROBABILITIES[stg] ?? 10,
                      });
                    }}
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500 cursor-pointer text-xs"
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
                    value={dealForm.expectedCloseDate}
                    onChange={(e) => setDealForm({ ...dealForm, expectedCloseDate: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Description / Proposal Notes
                </label>
                <textarea
                  rows={2}
                  value={dealForm.description}
                  onChange={(e) => setDealForm({ ...dealForm, description: e.target.value })}
                  placeholder="Key scope, pricing terms, or follow-up details..."
                  className="w-full bg-white border border-slate-300 rounded px-3 py-1.5 text-slate-800 focus:outline-none focus:border-blue-500 text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setCreateDealModalOpen(false)}
                  disabled={creatingDeal}
                  className="px-4 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium rounded text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingDeal}
                  className="px-5 py-1.5 rounded bg-[#1976d2] hover:bg-[#1565c0] text-white font-medium text-xs shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {creatingDeal && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Deal</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CreateLeadPage() {
  return (
    <DashboardShell title="Leads" subtitle="Create Lead">
      <Suspense
        fallback={
          <div className="p-16 text-center text-slate-400">
            <Loader2 className="w-7 h-7 animate-spin mx-auto text-[#1976d2] mb-3" />
            <span className="text-[14px] font-medium">Loading Create Lead form...</span>
          </div>
        }
      >
        <CreateLeadContent />
      </Suspense>
    </DashboardShell>
  );
}
