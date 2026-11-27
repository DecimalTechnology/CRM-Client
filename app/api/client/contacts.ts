import { apiClient } from ".";

export const CONTACT_TYPES = [
  "Prospect",
  "Customer",
  "Partner",
  "Vendor",
  "Other",
] as const;

export type ContactType = (typeof CONTACT_TYPES)[number];

export interface LinkedLeadSummary {
  _id?: string;
  id?: string;
  firstName?: string;
  lastName?: string;
  company?: string;
  leadStatus?: string;
  leadStage?: string;
  email?: string;
  phoneNumber?: string;
}

export interface Contact {
  id: string;
  _id?: string;
  leadId?: string | LinkedLeadSummary | null;
  firstName: string;
  lastName?: string;
  name: string;
  email?: string;
  phoneNumber: string;
  phone?: string;
  mobile?: string;
  company?: string;
  industry?: string;
  designation?: string;
  contactType: ContactType | string;
  contactOwner: string;
  contactOwnerId?: string;
  contactOwnerEmail?: string;
  source?: string;
  notes?: string;
  lead?: LinkedLeadSummary;
  createdAt: string;
  updatedAt?: string;
}

export interface ContactQueryParams {
  page?: number | string;
  limit?: number | string;
  search?: string;
  contactType?: string;
  type?: string;
  contactOwner?: string;
  owner?: string;
  industry?: string;
  source?: string;
  leadSource?: string;
  company?: string;
  sortBy?: string;
  sortOrder?: string;
  tab?: string;
}

export interface GetContactsResponse {
  success?: boolean;
  contacts: Contact[];
  totalRecords: number;
  totalPages: number;
  currentPage: number;
  limit: number;
}

// Normalize server contact object
export const mapServerContact = (c: any, idx = 0): Contact => {
  const fName = c.firstName || "";
  const lName = c.lastName || "";
  const fullName = c.name || `${fName} ${lName}`.trim() || "Contact";
  const ownerName =
    typeof c.contactOwner === "object"
      ? c.contactOwner?.name
      : c.contactOwner || "Super Admin";

  const linkedLead =
    c.lead ||
    (c.leadId && typeof c.leadId === "object" ? c.leadId : undefined);

  return {
    id: c._id || c.id || `contact-${idx}`,
    _id: c._id || c.id,
    leadId: typeof c.leadId === "string" ? c.leadId : c.leadId?._id || null,
    firstName: fName,
    lastName: lName,
    name: fullName,
    email: c.email || "",
    phoneNumber: c.phoneNumber || c.phone || c.mobile || "",
    phone: c.phoneNumber || c.phone || c.mobile || "",
    mobile: c.mobile || c.phoneNumber || c.phone || "",
    company: c.company || "",
    industry: c.industry || "",
    designation: c.designation || "",
    contactType: c.contactType || "Prospect",
    contactOwner: ownerName,
    contactOwnerId:
      typeof c.contactOwner === "object"
        ? c.contactOwner?._id
        : c.contactOwner,
    contactOwnerEmail:
      typeof c.contactOwner === "object" ? c.contactOwner?.email : undefined,
    source: c.source || "",
    notes: c.notes || c.description || "",
    lead: linkedLead,
    createdAt: c.createdAt || new Date().toISOString(),
    updatedAt: c.updatedAt,
  };
};

// GET: Fetch contacts with server-side filters and pagination
export const getContactsClient = async (
  params?: ContactQueryParams
): Promise<GetContactsResponse> => {
  const page = Math.max(1, parseInt(String(params?.page || 1), 10));
  const limit = Math.max(1, parseInt(String(params?.limit || 20), 10));

  try {
    const response = await apiClient.get("contacts", { params });
    const data = response.data;

    if (data && Array.isArray(data.contacts)) {
      const normalized = data.contacts.map((c: any, idx: number) =>
        mapServerContact(c, idx)
      );

      return {
        success: true,
        contacts: normalized,
        totalRecords: data.totalRecords ?? normalized.length,
        totalPages:
          data.totalPages ?? Math.ceil((data.totalRecords ?? normalized.length) / limit),
        currentPage: data.currentPage ?? page,
        limit: data.limit ?? limit,
      };
    }

    if (Array.isArray(data)) {
      const normalized = data.map((c: any, idx: number) =>
        mapServerContact(c, idx)
      );

      return {
        success: true,
        contacts: normalized,
        totalRecords: normalized.length,
        totalPages: Math.ceil(normalized.length / limit) || 1,
        currentPage: page,
        limit,
      };
    }
  } catch (err: any) {
    console.error("Failed to fetch contacts from server:", err?.message || err);
  }

  return {
    success: false,
    contacts: [],
    totalRecords: 0,
    totalPages: 1,
    currentPage: page,
    limit,
  };
};

// GET: Fetch single contact by ID
export const getContactByIdClient = async (
  id: string
): Promise<Contact | null> => {
  try {
    const res = await apiClient.get(`contacts/${id}`);
    const c = res.data?.contact || res.data;
    if (!c) return null;
    return mapServerContact(c);
  } catch (err: any) {
    console.error(`Failed to fetch contact ${id}:`, err?.message || err);
    return null;
  }
};

// GET: Check if a lead already has a linked contact
export const getContactByLeadIdClient = async (
  leadId: string
): Promise<Contact | null> => {
  try {
    const res = await apiClient.get(`contacts/lead/${leadId}`);
    const c = res.data?.contact || res.data;
    if (!c) return null;
    return mapServerContact(c);
  } catch {
    // 404 is normal if no contact has been created yet
    return null;
  }
};

// POST: Create a Contact
export const createContactClient = async (
  contactData: Partial<Contact>
): Promise<Contact> => {
  try {
    const res = await apiClient.post("contacts", contactData);
    const data = res.data?.contact || res.data;
    return mapServerContact(data);
  } catch (err: any) {
    console.error("Failed to create contact on server:", err?.message || err);
    throw new Error(
      err?.response?.data?.message || "Failed to create contact on server"
    );
  }
};

// POST: Create Contact directly from a Lead
export const createContactFromLeadClient = async (
  lead: any,
  extraFields?: { designation?: string; contactType?: string; notes?: string }
): Promise<Contact> => {
  const fName = lead.firstName || (lead.name ? lead.name.split(" ")[0] : "Lead");
  const lName =
    lead.lastName ||
    (lead.name && lead.name.includes(" ")
      ? lead.name.split(" ").slice(1).join(" ")
      : "");

  const payload: Partial<Contact> = {
    leadId: lead._id || lead.id,
    firstName: fName.trim(),
    lastName: lName.trim(),
    email: (lead.email || "").trim().toLowerCase(),
    phoneNumber: lead.phoneNumber || lead.phone || lead.mobile || "",
    company: lead.company || undefined,
    industry: lead.industry === "-None-" ? undefined : lead.industry,
    designation:
      extraFields?.designation ||
      lead.companyDesignation ||
      lead.designation ||
      undefined,
    contactType: extraFields?.contactType || "Customer",
    contactOwner: lead.leadOwner || undefined,
    source: lead.leadSource === "-None-" ? undefined : lead.leadSource,
    notes: extraFields?.notes || lead.notes || lead.description || "",
  };

  return createContactClient(payload);
};

// PUT / PATCH: Update a Contact
export const updateContactClient = async (
  id: string,
  updateData: Partial<Contact>
): Promise<Contact> => {
  try {
    const res = await apiClient.put(`contacts/${id}`, updateData);
    const data = res.data?.contact || res.data;
    return mapServerContact(data);
  } catch (err: any) {
    console.error(`Failed to update contact ${id}:`, err?.message || err);
    throw new Error(
      err?.response?.data?.message || "Failed to update contact on server"
    );
  }
};

// DELETE: Delete a Contact
export const deleteContactClient = async (id: string): Promise<boolean> => {
  try {
    await apiClient.delete(`contacts/${id}`);
    return true;
  } catch (err: any) {
    console.error(`Failed to delete contact ${id}:`, err?.message || err);
    throw new Error(
      err?.response?.data?.message || "Failed to delete contact on server"
    );
  }
};
