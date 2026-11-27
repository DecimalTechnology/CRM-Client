import { apiClient } from "./index";
import {
  MeetingStatus,
  MeetingRepeatType,
  MeetingReminderOption,
  MeetingRelatedType,
} from "./meetingConstants";

export interface MeetingHost {
  id: string;
  _id?: string;
  name: string;
  email?: string;
  role?: string;
}

export interface MeetingRelatedSummary {
  id: string;
  name?: string;
  company?: string;
  phoneNumber?: string;
  email?: string;
  status?: string;
  designation?: string;
  title?: string;
  dealValue?: number;
  currency?: string;
  stage?: string;
}

export interface MeetingClientItem {
  id: string;
  _id: string;
  title: string;
  location?: string;
  allDay: boolean;
  from: string;
  to: string;
  fromTime?: string | null;
  toTime?: string | null;
  host: MeetingHost;
  hostName?: string;
  participants: string[];
  relatedType: MeetingRelatedType;
  relatedId?: string | null;
  relatedName?: string | null;
  relatedSummary?: MeetingRelatedSummary | null;
  addRelatedAsParticipant: boolean;
  repeat: MeetingRepeatType;
  reminder: MeetingReminderOption;
  description: string;
  status: MeetingStatus;
  outcomeNotes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMeetingPayload {
  title?: string;
  location?: string;
  allDay?: boolean;
  from: string;
  to: string;
  fromTime?: string;
  toTime?: string;
  host?: string;
  hostName?: string;
  participants?: string[];
  relatedType?: MeetingRelatedType;
  relatedId?: string | null;
  relatedName?: string;
  addRelatedAsParticipant?: boolean;
  repeat?: MeetingRepeatType;
  reminder?: MeetingReminderOption;
  description?: string;
}

export interface MeetingSummaryStats {
  total: number;
  scheduled: number;
  completed: number;
  cancelled: number;
  today: number;
  upcoming: number;
}

export interface MeetingQueryParams {
  status?: string;
  host?: string;
  relatedType?: string;
  relatedId?: string;
  fromDate?: string;
  toDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}

// ==================== MEETING APIs ====================

export const getMeetings = async (
  params?: MeetingQueryParams
): Promise<{
  meetings: MeetingClientItem[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}> => {
  try {
    const res = await apiClient.get("meetings", { params });
    return {
      meetings: res.data?.meetings || [],
      pagination: res.data?.pagination || {
        total: 0,
        page: 1,
        limit: 50,
        totalPages: 1,
      },
    };
  } catch (error: any) {
    console.error("Failed to fetch meetings:", error);
    throw new Error(error?.response?.data?.message || "Failed to fetch meetings");
  }
};

export const getMeetingsSummary = async (): Promise<MeetingSummaryStats> => {
  try {
    const res = await apiClient.get("meetings/summary");
    return (
      res.data?.summary || {
        total: 0,
        scheduled: 0,
        completed: 0,
        cancelled: 0,
        today: 0,
        upcoming: 0,
      }
    );
  } catch (error: any) {
    console.error("Failed to fetch meetings summary:", error);
    return {
      total: 0,
      scheduled: 0,
      completed: 0,
      cancelled: 0,
      today: 0,
      upcoming: 0,
    };
  }
};

export const getRelatedMeetings = async (
  relatedType: string,
  relatedId: string
): Promise<MeetingClientItem[]> => {
  try {
    const res = await apiClient.get(`meetings/related/${relatedType}/${relatedId}`);
    return res.data?.meetings || [];
  } catch (error: any) {
    console.error("Failed to fetch related meetings:", error);
    return [];
  }
};

export const getMeetingById = async (id: string): Promise<MeetingClientItem> => {
  try {
    const res = await apiClient.get(`meetings/${id}`);
    return res.data?.meeting;
  } catch (error: any) {
    console.error("Failed to fetch meeting:", error);
    throw new Error(error?.response?.data?.message || "Failed to fetch meeting");
  }
};

export const createMeeting = async (
  payload: CreateMeetingPayload
): Promise<MeetingClientItem> => {
  try {
    const res = await apiClient.post("meetings", payload);
    return res.data?.meeting;
  } catch (error: any) {
    console.error("Failed to create meeting:", error);
    throw new Error(error?.response?.data?.message || "Failed to create meeting");
  }
};

export const updateMeeting = async (
  id: string,
  payload: Partial<CreateMeetingPayload> & {
    status?: MeetingStatus;
    outcomeNotes?: string;
  }
): Promise<MeetingClientItem> => {
  try {
    const res = await apiClient.patch(`meetings/${id}`, payload);
    return res.data?.meeting;
  } catch (error: any) {
    console.error("Failed to update meeting:", error);
    throw new Error(error?.response?.data?.message || "Failed to update meeting");
  }
};

export const updateMeetingStatus = async (
  id: string,
  status: MeetingStatus,
  outcomeNotes?: string
): Promise<MeetingClientItem> => {
  try {
    const res = await apiClient.patch(`meetings/${id}/status`, {
      status,
      outcomeNotes,
    });
    return res.data?.meeting;
  } catch (error: any) {
    console.error("Failed to update meeting status:", error);
    throw new Error(error?.response?.data?.message || "Failed to update meeting status");
  }
};

export const deleteMeeting = async (id: string): Promise<void> => {
  try {
    await apiClient.delete(`meetings/${id}`);
  } catch (error: any) {
    console.error("Failed to delete meeting:", error);
    throw new Error(error?.response?.data?.message || "Failed to delete meeting");
  }
};

