import { apiClient } from "./index";
import { AuthUser } from "../../utils/auth";

export interface AdminProfileStats {
  assignedLeadsCount: number;
  openTasksCount: number;
  completedTasksCount: number;
  openDealsCount: number;
  wonDealsCount: number;
}

export interface AdminProfileResponse {
  success: boolean;
  admin: AuthUser & {
    _id: string;
    name: string;
    email: string;
    role: string;
    status: string;
    permissions?: {
      manageUsers: boolean;
      createAccounts: boolean;
      editAccounts: boolean;
      deleteAccounts: boolean;
      assignAccounts: boolean;
      viewReports: boolean;
    };
    createdAt: string;
    updatedAt: string;
  };
  stats: AdminProfileStats;
}

export interface UpdateProfilePayload {
  name?: string;
  currentPassword?: string;
  newPassword?: string;
}

/**
 * Fetch current logged-in admin's profile and live activity stats
 */
export const getAdminProfileClient = async (): Promise<AdminProfileResponse> => {
  try {
    const res = await apiClient.get("admin/profile");
    return res.data;
  } catch (error: any) {
    console.error("Failed to fetch admin profile:", error);
    throw new Error(error?.response?.data?.message || "Failed to fetch profile");
  }
};

/**
 * Update profile details (e.g. name or change password)
 */
export const updateAdminProfileClient = async (
  payload: UpdateProfilePayload
): Promise<{ success: boolean; message: string; admin: any }> => {
  try {
    const res = await apiClient.patch("admin/profile", payload);
    return res.data;
  } catch (error: any) {
    console.error("Failed to update admin profile:", error);
    throw new Error(error?.response?.data?.message || "Failed to update profile");
  }
};

