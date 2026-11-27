import { getAuthServer } from ".";
import {
  Contact,
  ContactQueryParams,
  GetContactsResponse,
  mapServerContact,
} from "../client/contacts";

export type { Contact, ContactQueryParams, GetContactsResponse };

// Server-Side GET: Fetch Contacts with server-side filters & pagination for SSR
export const getContacts = async (
  params?: ContactQueryParams,
  token?: string
): Promise<GetContactsResponse> => {
  const page = Math.max(1, parseInt(String(params?.page || 1), 10));
  const limit = Math.max(1, parseInt(String(params?.limit || 20), 10));

  try {
    const server = await getAuthServer(token);
    const response = await server.get("contacts", { params });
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
  } catch (error: any) {
    console.error("Server-side contacts fetch failed:", error?.message || error);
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

// Server-Side GET: Fetch single Contact by ID
export const getContactById = async (
  id: string,
  token?: string
): Promise<Contact | null> => {
  try {
    const server = await getAuthServer(token);
    const response = await server.get(`contacts/${id}`);
    const c = response.data?.contact || response.data;
    if (!c) return null;
    return mapServerContact(c);
  } catch (error: any) {
    console.error(`Failed to fetch contact ${id}:`, error?.message || error);
    return null;
  }
};
