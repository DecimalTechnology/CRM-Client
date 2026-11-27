import { apiClient } from ".";
import { getSubAdminsClient } from "./admin";
import { getCurrentUser } from "../../utils/auth";

export const LEAD_STATUSES = [
  "Not Contacted",
  "Not Reachable",
  "Contacted",
  "Qualified",
  "Demo To be Fixed",
  "Demo Fixed",
  "Demo Completed",
  "Proposal Send",
  "Follow up",
  "Negotiation",
  "Closed Deal",
  "Lost Lead",
  "Junk Lead",
  "Not Qualified",
  "Meeting to be fixed",
  "Meeting completed",
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_STAGES = [
  "New Lead",
  "Contacting",
  "Qualification",
  "Demo Scheduling",
  "Demo Completed",
  "Proposal Sent",
  "Negotiation",
  "Closed Won",
  "Closed Loss",
] as const;

export type LeadStage = (typeof LEAD_STAGES)[number];

export interface LeadNote {
  _id?: string;
  id?: string;
  content: string;
  authorName: string;
  authorId?: string | null;
  createdAt: string;
}

export interface Lead {
  id: string;
  _id?: string;
  salutation?: string;
  firstName: string;
  lastName?: string;
  name: string;
  email: string;
  phoneNumber: string;
  phone?: string;
  mobile?: string;
  company?: string;
  companyDesignation?: string;
  industry?: string;
  leadSource?: string;
  leadStatus: LeadStatus | string;
  leadStage?: LeadStage | string;
  stage?: LeadStage | string;
  street?: string;
  city?: string;
  state?: string;
  country?: string;
  zipCode?: string;
  leadOwner: string; // The person who received / owns the lead
  leadOwnerId?: string;
  leadOwnerEmail?: string;
  createdBy: string; // The person who created the lead
  createdById?: string;
  createdByRole?: string;
  notes?: string;
  notesList?: LeadNote[];
  description?: string;
  socialLeadId?: string;
  website?: string;
  nextFollowupDate?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminAssignee {
  id: string;
  name: string;
  email: string;
  role: "SUPER_ADMIN" | "SUB_ADMIN" | string;
  label: string;
}

export interface LeadQueryParams {
  page?: number | string;
  limit?: number | string;
  search?: string;
  status?: string;
  leadStatus?: string;
  leadStage?: string;
  stage?: string;
  leadOwner?: string;
  owner?: string;
  leadSource?: string;
  source?: string;
  industry?: string;
  tab?: string;
  sortBy?: string;
  sortOrder?: string;
}

export interface GetLeadsResponse {
  success?: boolean;
  leads: Lead[];
  totalRecords: number;
  totalPages: number;
  currentPage: number;
  limit: number;
}

// ==================== DYNAMIC ADMINS FOR LEAD ASSIGNMENT ====================
// Fetches admins directly from server API + current session
export const getAllAdminsForAssignment = async (): Promise<AdminAssignee[]> => {
  const adminList: AdminAssignee[] = [];

  // 1. Add current authenticated user
  const currentUser = getCurrentUser();
  if (currentUser) {
    const isSuper =
      currentUser.role === "SUPER_ADMIN" ||
      currentUser.role === "ADMIN" ||
      currentUser.isSuperAdmin === true;
    adminList.push({
      id: currentUser.id || currentUser._id || "current-user",
      name: currentUser.name || currentUser.email || "Current Admin",
      email: currentUser.email || "",
      role: isSuper ? "SUPER_ADMIN" : "SUB_ADMIN",
      label: `${currentUser.name || currentUser.email} (${isSuper ? "Super Admin" : "Sub-Admin"})`,
    });
  }

  // 2. Fetch all registered sub-admins from server API
  try {
    const subAdminsRes = await getSubAdminsClient();
    const fetchedSubAdmins = Array.isArray(subAdminsRes)
      ? subAdminsRes
      : subAdminsRes?.subAdmins || subAdminsRes?.data || [];

    fetchedSubAdmins.forEach((sa: any) => {
      const id = sa._id || sa.id;
      const name = sa.name || sa.email;
      if (!adminList.some((a) => a.id === id || a.email.toLowerCase() === (sa.email || "").toLowerCase())) {
        adminList.push({
          id: id,
          name: name,
          email: sa.email || "",
          role: "SUB_ADMIN",
          label: `${name} (Sub-Admin)`,
        });
      }
    });
  } catch (err) {
    console.error("Failed to fetch sub-admins for assignment:", err);
  }

  // If no user session found, default to generic Super Admin entry
  if (adminList.length === 0) {
    adminList.push({
      id: "super-admin",
      name: "Super Admin",
      email: "admin@crm.com",
      role: "SUPER_ADMIN",
      label: "Super Admin (Global Administrator)",
    });
  }

  return adminList;
};

// ==================== LEAD CLIENT APIs (CALLS NODE.JS SERVER) ====================

// Normalize server lead object to match clean schema fields
const mapServerLead = (l: any, idx = 0): Lead => {
  const fName = l.firstName || "";
  const lName = l.lastName || "";
  const fullName = l.name || `${fName} ${lName}`.trim() || "Lead";
  const ownerName = typeof l.leadOwner === "object" ? l.leadOwner?.name : (l.leadOwner || "Super Admin");
  const creatorName = typeof l.createdBy === "object" ? l.createdBy?.name : (l.createdBy || "Super Admin");

  return {
    id: l._id || l.id || `lead-${idx}`,
    _id: l._id || l.id,
    salutation: l.salutation || "-None-",
    firstName: fName,
    lastName: lName,
    name: fullName,
    company: l.company || "",
    companyDesignation: l.companyDesignation || "",
    email: l.email || "",
    phoneNumber: l.phoneNumber || l.phone || l.mobile || "",
    phone: l.phoneNumber || l.phone || l.mobile || "",
    mobile: l.mobile || l.phoneNumber || l.phone || "",
    industry: l.industry || "",
    leadSource: l.leadSource || "",
    leadStatus: l.leadStatus || l.status || "Not Contacted",
    leadStage: l.leadStage || l.stage || "New Lead",
    stage: l.leadStage || l.stage || "New Lead",
    street: l.street || "",
    city: l.city || "",
    state: l.state || "",
    country: l.country || "",
    zipCode: l.zipCode || "",
    leadOwner: ownerName,
    leadOwnerId: typeof l.leadOwner === "object" ? l.leadOwner?._id : l.leadOwner,
    leadOwnerEmail: typeof l.leadOwner === "object" ? l.leadOwner?.email : (typeof l.leadOwnerEmail === "string" ? l.leadOwnerEmail : undefined),
    createdBy: creatorName,
    createdById: typeof l.createdBy === "object" ? l.createdBy?._id : l.createdBy,
    notes: l.notes || l.description || "",
    description: l.description || l.notes || "",
    socialLeadId: l.socialLeadId || "",
    website: l.website || "",
    nextFollowupDate: l.nextFollowupDate || null,
    createdAt: l.createdAt || new Date().toISOString(),
    updatedAt: l.updatedAt,
  };
};

// GET: Fetch Leads with server-side filters & pagination from backend API
export const getLeadsClient = async (params?: LeadQueryParams): Promise<GetLeadsResponse> => {
  const page = Math.max(1, parseInt(String(params?.page || 1), 10));
  const limit = Math.max(1, parseInt(String(params?.limit || 20), 10));

  try {
    const response = await apiClient.get("leads", { params });
    const data = response.data;

    // Backend returns structured object: { success, totalRecords, totalPages, currentPage, limit, leads }
    if (data && Array.isArray(data.leads)) {
      const normalized = data.leads.map((l: any, idx: number) => mapServerLead(l, idx));

      return {
        success: true,
        leads: normalized,
        totalRecords: data.totalRecords ?? normalized.length,
        totalPages: data.totalPages ?? Math.ceil((data.totalRecords ?? normalized.length) / limit),
        currentPage: data.currentPage ?? page,
        limit: data.limit ?? limit,
      };
    }

    // Backend returns array of leads directly
    if (Array.isArray(data)) {
      const normalized = data.map((l: any, idx: number) => mapServerLead(l, idx));

      return {
        success: true,
        leads: normalized,
        totalRecords: normalized.length,
        totalPages: Math.ceil(normalized.length / limit) || 1,
        currentPage: page,
        limit,
      };
    }
  } catch (err: any) {
    console.error("Failed to fetch leads from server:", err?.message || err);
  }

  return {
    success: false,
    leads: [],
    totalRecords: 0,
    totalPages: 1,
    currentPage: page,
    limit,
  };
};

// GET: Fetch single lead by ID from backend API
export const getLeadByIdClient = async (id: string): Promise<Lead | null> => {
  try {
    const res = await apiClient.get(`leads/${id}`);
    const l = res.data?.lead || res.data;
    if (!l) return null;
    return mapServerLead(l);
  } catch (err: any) {
    console.error(`Failed to fetch lead ${id} from server:`, err?.message || err);
    return null;
  }
};

// POST: Create a Lead on the Node.js server
export const createLead = async (leadData: Partial<Lead>): Promise<Lead> => {
  try {
    const res = await apiClient.post("leads", leadData);
    const data = res.data?.lead || res.data;
    return {
      ...leadData,
      id: data._id || data.id,
      _id: data._id || data.id,
      name: data.name || `${leadData.firstName || ""} ${leadData.lastName || ""}`.trim(),
      createdAt: data.createdAt || new Date().toISOString(),
    } as Lead;
  } catch (err: any) {
    console.error("Failed to create lead on server:", err?.message || err);
    throw new Error(err?.response?.data?.message || "Failed to create lead on server");
  }
};

// PUT: Update a Lead on the Node.js server
export const updateLead = async (
  id: string,
  updateData: Partial<Lead>
): Promise<Lead> => {
  try {
    const res = await apiClient.put(`leads/${id}`, updateData);
    return res.data?.lead || res.data;
  } catch (err: any) {
    console.error(`Failed to update lead ${id} on server:`, err?.message || err);
    throw new Error(err?.response?.data?.message || "Failed to update lead on server");
  }
};

// PATCH: Reassign Lead Owner on the Node.js server
export const reassignLeadOwnerApi = async (id: string, newLeadOwner: string) => {
  try {
    const res = await apiClient.patch(`leads/${id}/reassign`, {
      leadOwner: newLeadOwner,
    });
    return res.data;
  } catch {
    return updateLead(id, { leadOwner: newLeadOwner });
  }
};

// PATCH: Update Lead Status on the Node.js server
export const updateLeadStatusApi = async (
  id: string,
  newStatus: string
): Promise<Lead> => {
  try {
    const res = await apiClient.patch(`leads/${id}`, {
      leadStatus: newStatus,
      status: newStatus,
    });
    const updated = res.data?.lead || res.data;
    return mapServerLead(updated);
  } catch {
    return updateLead(id, { leadStatus: newStatus as any });
  }
};

// PATCH: Update Lead Stage (Deprecated: redirects to updateLeadStatusApi)
export const updateLeadStageApi = async (
  id: string,
  newStage: string
): Promise<Lead> => {
  return updateLeadStatusApi(id, newStage);
};

// DELETE: Delete a Lead on the Node.js server
export const deleteLead = async (id: string): Promise<boolean> => {
  try {
    await apiClient.delete(`leads/${id}`);
    return true;
  } catch (err: any) {
    console.error(`Failed to delete lead ${id} on server:`, err?.message || err);
    throw new Error(err?.response?.data?.message || "Failed to delete lead on server");
  }
};

// ==================== LEAD NOTES CLIENT APIS ====================

// GET: Fetch notes for a lead
export const getLeadNotesClient = async (
  leadId: string
): Promise<LeadNote[]> => {
  try {
    const res = await apiClient.get(`leads/${leadId}/notes`);
    return res.data?.notes || [];
  } catch (err: any) {
    console.error(`Failed to fetch notes for lead ${leadId}:`, err);
    return [];
  }
};

// POST: Add a new note to a lead
export const addLeadNoteClient = async (
  leadId: string,
  content: string,
  authorName?: string
): Promise<{ success: boolean; note?: LeadNote; notes?: LeadNote[] }> => {
  try {
    const res = await apiClient.post(`leads/${leadId}/notes`, {
      content,
      authorName,
    });
    return res.data;
  } catch (err: any) {
    console.error(`Failed to add note to lead ${leadId}:`, err);
    throw new Error(err?.response?.data?.message || "Failed to add note");
  }
};

// DELETE: Delete a note from a lead
export const deleteLeadNoteClient = async (
  leadId: string,
  noteId: string
): Promise<boolean> => {
  try {
    await apiClient.delete(`leads/${leadId}/notes/${noteId}`);
    return true;
  } catch (err: any) {
    console.error(`Failed to delete note ${noteId}:`, err);
    throw new Error(err?.response?.data?.message || "Failed to delete note");
  }
};

// ==================== BULK IMPORT & EXPORT CLIENT APIS ====================

export interface ImportLeadsResult {
  success: boolean;
  message: string;
  importedCount: number;
  skippedCount?: number;
  errors?: Array<{ index: number; error: string }>;
}

export const importLeadsClient = async (
  leadsPayload: any[],
  defaultOwnerId?: string
): Promise<ImportLeadsResult> => {
  try {
    // 1. Attempt fast bulk import endpoint on backend
    const res = await apiClient.post("leads/import", {
      leads: leadsPayload,
      defaultOwnerId,
    });
    return {
      success: true,
      message: res.data?.message || `Successfully imported ${res.data?.importedCount || leadsPayload.length} leads.`,
      importedCount: res.data?.importedCount || leadsPayload.length,
      skippedCount: res.data?.skippedCount || 0,
      errors: res.data?.errors,
    };
  } catch (err: any) {
    console.warn("Direct bulk import failed or endpoint not available, falling back to batch creation:", err);

    // 2. Fallback: Create leads sequentially in batches
    let successful = 0;
    const errors: Array<{ index: number; error: string }> = [];

    for (let i = 0; i < leadsPayload.length; i++) {
      const item = leadsPayload[i];
      try {
        await createLead({
          ...item,
          leadOwnerId: defaultOwnerId || item.leadOwnerId,
        });
        successful++;
      } catch (e: any) {
        errors.push({
          index: i + 1,
          error: e?.message || "Failed to create lead",
        });
      }
    }

    if (successful === 0 && errors.length > 0) {
      throw new Error(errors[0].error || "Failed to import leads");
    }

    return {
      success: true,
      message: `Successfully imported ${successful} of ${leadsPayload.length} leads.`,
      importedCount: successful,
      skippedCount: errors.length,
      errors: errors.length > 0 ? errors : undefined,
    };
  }
};

// GET: Fetch all leads for CSV export without page pagination limit
export const getAllLeadsForExport = async (
  params?: LeadQueryParams
): Promise<Lead[]> => {
  try {
    const res = await getLeadsClient({
      ...params,
      page: 1,
      limit: 10000,
    });
    return res.leads || [];
  } catch (err) {
    console.error("Failed to fetch leads for export:", err);
    return [];
  }
};
