import { getAuthServer } from ".";
import { Lead, LeadQueryParams, GetLeadsResponse } from "../client/leads";

export type { Lead, LeadQueryParams, GetLeadsResponse };

// Server-Side GET: Fetch Leads with server-side filters & pagination for SSR
export const getLeads = async (
  params?: LeadQueryParams,
  token?: string
): Promise<GetLeadsResponse> => {
  const page = Math.max(1, parseInt(String(params?.page || 1), 10));
  const limit = Math.max(1, parseInt(String(params?.limit || 20), 10));

  try {
    const server = await getAuthServer(token);
    const response = await server.get("leads", { params });

    const data = response.data;

    // Check if backend returns structured pagination object { leads, totalRecords, totalPages, currentPage, limit }
    if (data && Array.isArray(data.leads)) {
      return {
        success: true,
        leads: data.leads,
        totalRecords: data.totalRecords ?? data.leads.length,
        totalPages: data.totalPages ?? Math.ceil((data.totalRecords ?? data.leads.length) / limit),
        currentPage: data.currentPage ?? page,
        limit: data.limit ?? limit,
      };
    }

    // If backend returns array of leads directly
    if (Array.isArray(data)) {
      return {
        success: true,
        leads: data,
        totalRecords: data.length,
        totalPages: Math.ceil(data.length / limit) || 1,
        currentPage: page,
        limit,
      };
    }
  } catch (error: any) {
    console.error("Server-side leads fetch failed:", error?.message || error);
  }

  // Pure server fallback with 0 records when DB is empty or unreachable
  return {
    success: false,
    leads: [],
    totalRecords: 0,
    totalPages: 1,
    currentPage: page,
    limit,
  };
};

// Server-Side GET: Fetch single Lead by ID from Node.js server
export const getLeadById = async (
  id: string,
  token?: string
): Promise<Lead | null> => {
  try {
    const server = await getAuthServer(token);
    const response = await server.get(`leads/${id}`);
    return response.data?.lead || response.data || null;
  } catch (error: any) {
    console.error(`Failed to fetch lead ${id}:`, error?.message || error);
    return null;
  }
};
