import { apiClient } from "./index";
import {
  CallType,
  CallStatus,
  CallReminder,
  CallPurpose,
  CallResult,
  CallForType,
} from "./callConstants";

export interface CallOwner {
  id: string;
  _id?: string;
  name: string;
  email?: string;
  role?: string;
}

export interface CallRelatedSummary {
  id: string;
  name?: string;
  company?: string;
  phoneNumber?: string;
  email?: string;
  status?: string;
  designation?: string;
  title?: string;
}

export interface CallClientItem {
  id: string;
  _id: string;
  callFor: CallForType;
  relatedId?: string | null;
  relatedName?: string | null;
  relatedSummary?: CallRelatedSummary | null;
  callType: CallType;
  callStatus: CallStatus;
  callStartTime: string;
  callStartTimeStr?: string | null;
  callDuration: number;
  callDurationMinutes: number;
  callDurationSeconds: number;
  callOwner: CallOwner;
  callOwnerName?: string;
  subject: string;
  reminder: CallReminder;
  callPurpose?: string | null;
  callResult?: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCallPayload {
  callFor?: CallForType;
  relatedId?: string | null;
  relatedName?: string;
  callType?: CallType;
  callStatus?: CallStatus;
  callStartTime: string;
  callStartTimeStr?: string;
  callDurationMinutes?: number;
  callDurationSeconds?: number;
  callOwner?: string;
  callOwnerName?: string;
  subject: string;
  reminder?: CallReminder;
  callPurpose?: string;
  callResult?: string;
  notes?: string;
}

export interface CallSummaryStats {
  total: number;
  scheduled: number;
  completed: number;
  cancelled: number;
  today: number;
  overdue: number;
}

export interface CallQueryParams {
  status?: string;
  callType?: string;
  owner?: string;
  callFor?: string;
  relatedId?: string;
  fromDate?: string;
  toDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}

// ==================== CALL APIs ====================

export const getCalls = async (
  params?: CallQueryParams
): Promise<{
  calls: CallClientItem[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}> => {
  try {
    const res = await apiClient.get("calls", { params });
    return {
      calls: res.data?.calls || [],
      pagination: res.data?.pagination || {
        total: 0,
        page: 1,
        limit: 50,
        totalPages: 1,
      },
    };
  } catch (error: any) {
    console.error("Failed to fetch calls:", error);
    throw new Error(error?.response?.data?.message || "Failed to fetch calls");
  }
};

export const getCallsSummary = async (): Promise<CallSummaryStats> => {
  try {
    const res = await apiClient.get("calls/summary");
    return (
      res.data?.summary || {
        total: 0,
        scheduled: 0,
        completed: 0,
        cancelled: 0,
        today: 0,
        overdue: 0,
      }
    );
  } catch (error: any) {
    console.error("Failed to fetch calls summary:", error);
    return {
      total: 0,
      scheduled: 0,
      completed: 0,
      cancelled: 0,
      today: 0,
      overdue: 0,
    };
  }
};

export const getRelatedCalls = async (
  relatedType: string,
  relatedId: string
): Promise<CallClientItem[]> => {
  try {
    const res = await apiClient.get(`calls/related/${relatedType}/${relatedId}`);
    return res.data?.calls || [];
  } catch (error: any) {
    console.error("Failed to fetch related calls:", error);
    return [];
  }
};

export const getCallById = async (id: string): Promise<CallClientItem> => {
  try {
    const res = await apiClient.get(`calls/${id}`);
    return res.data?.call;
  } catch (error: any) {
    console.error("Failed to fetch call:", error);
    throw new Error(error?.response?.data?.message || "Failed to fetch call");
  }
};

export const createCall = async (
  payload: CreateCallPayload
): Promise<CallClientItem> => {
  try {
    const res = await apiClient.post("calls", payload);
    return res.data?.call;
  } catch (error: any) {
    console.error("Failed to create call:", error);
    throw new Error(error?.response?.data?.message || "Failed to create call");
  }
};

export const updateCall = async (
  id: string,
  payload: Partial<CreateCallPayload> & {
    callStatus?: CallStatus;
  }
): Promise<CallClientItem> => {
  try {
    const res = await apiClient.patch(`calls/${id}`, payload);
    return res.data?.call;
  } catch (error: any) {
    console.error("Failed to update call:", error);
    throw new Error(error?.response?.data?.message || "Failed to update call");
  }
};

export const updateCallStatus = async (
  id: string,
  status: CallStatus,
  details?: {
    callDurationMinutes?: number;
    callDurationSeconds?: number;
    callResult?: string;
    notes?: string;
  }
): Promise<CallClientItem> => {
  try {
    const res = await apiClient.patch(`calls/${id}/status`, {
      status,
      ...details,
    });
    return res.data?.call;
  } catch (error: any) {
    console.error("Failed to update call status:", error);
    throw new Error(error?.response?.data?.message || "Failed to update call status");
  }
};

export const deleteCall = async (id: string): Promise<void> => {
  try {
    await apiClient.delete(`calls/${id}`);
  } catch (error: any) {
    console.error("Failed to delete call:", error);
    throw new Error(error?.response?.data?.message || "Failed to delete call");
  }
};

