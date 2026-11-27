import { apiClient } from ".";

export interface LoginParams {
  email: string;
  password: string;
}

export interface SubAdminData {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  password?: string;
  role?: string;
  status?: "active" | "inactive" | string;
  permissions?: {
    manageLeads?: boolean;
    manageUsers?: boolean;
    viewReports?: boolean;
    manageStages?: boolean;
    exportData?: boolean;
    [key: string]: any;
  } | string[];
  createdAt?: string;
  updatedAt?: string;
}

// ==================== AUTH APIs ====================
export const adminLogin = async (params: LoginParams) => {
  try {
    const response = await apiClient.post("admin/login", params);
    return response.data;
  } catch (error: any) {
    console.error("Failed to login:", error);
    const message =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      "Invalid login credentials";
    throw new Error(message);
  }
};

// ==================== SUB-ADMIN CLIENT MUTATION APIs ====================

// Create Sub-Admin
export const createSubAdmin = async (data: SubAdminData) => {
  try {
    const response = await apiClient.post("admin/sub-admins", data);
    return response.data;
  } catch (error: any) {
    console.error("Failed to create sub-admin:", error);
    const message =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      "Failed to create sub-admin";
    throw new Error(message);
  }
};

// Update Sub-Admin
export const updateSubAdmin = async (id: string, data: Partial<SubAdminData>) => {
  try {
    const response = await apiClient.put(`admin/sub-admins/${id}`, data);
    return response.data;
  } catch (error: any) {
    console.error(`Failed to update sub-admin ${id}:`, error);
    const message =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      "Failed to update sub-admin";
    throw new Error(message);
  }
};

// Change Sub-Admin Status (active/inactive)
export const changeSubAdminStatus = async (id: string, status: "active" | "inactive" | string) => {
  try {
    const response = await apiClient.patch(`admin/sub-admins/${id}/status`, { status });
    return response.data;
  } catch (error: any) {
    console.error(`Failed to change sub-admin status ${id}:`, error);
    const message =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      "Failed to change status";
    throw new Error(message);
  }
};

// Change Sub-Admin Access / Permissions
export const changeSubAdminAccess = async (id: string, permissions: any) => {
  try {
    const response = await apiClient.patch(`admin/sub-admins/${id}/access`, { permissions });
    return response.data;
  } catch (error: any) {
    console.error(`Failed to change sub-admin permissions ${id}:`, error);
    const message =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      "Failed to update permissions";
    throw new Error(message);
  }
};

// Delete Sub-Admin
export const deleteSubAdmin = async (id: string) => {
  try {
    const response = await apiClient.delete(`admin/sub-admins/${id}`);
    return response.data;
  } catch (error: any) {
    console.error(`Failed to delete sub-admin ${id}:`, error);
    const message =
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      "Failed to delete sub-admin";
    throw new Error(message);
  }
};

// Client-side fetch all Sub-Admins (for immediate cache updates)
export const getSubAdminsClient = async () => {
  try {
    const response = await apiClient.get("admin/sub-admins");
    return response.data;
  } catch (error: any) {
    console.error("Failed to fetch sub-admins client-side:", error);
    throw error;
  }
};
