import { getAuthServer, apiServer } from ".";

// Server-Side GET: Fetch all Sub-Admins for SSR
export const getSubAdmins = async (token?: string) => {
  try {
    const server = await getAuthServer(token);
    const response = await server.get("admin/sub-admins");
    return response.data;
  } catch (error: any) {
    console.error("Server-side failed to fetch sub-admins:", error?.message || error);
    return null;
  }
};

// Server-Side GET: Fetch single Sub-Admin by ID
export const getSubAdminById = async (id: string, token?: string) => {
  try {
    const server = await getAuthServer(token);
    const response = await server.get(`admin/sub-admins/${id}`);
    return response.data;
  } catch (error: any) {
    console.error(`Server-side failed to fetch sub-admin with id ${id}:`, error?.message || error);
    return null;
  }
};
