import { apiClient } from "./index";
import {
  TaskType,
  TaskStatus,
  TaskPriority,
  RelatedType,
} from "./taskConstants";

export interface RelatedRecordInfo {
  id: string;
  title?: string;
  name?: string;
  email?: string;
  phone?: string;
  company?: string;
  type: string;
  link?: string;
}

export interface TaskClientItem {
  id: string;
  _id: string;
  title: string;
  description: string;
  taskType: TaskType;
  relatedType: RelatedType;
  relatedId?: string | null;
  relatedRecord?: RelatedRecordInfo | null;
  assignedTo: {
    _id: string;
    id?: string;
    name: string;
    email: string;
    role: string;
  };
  assignedBy?: {
    _id: string;
    name: string;
    email: string;
  } | null;
  dueAt: string;
  priority: TaskPriority;
  status: TaskStatus;
  isOverdue: boolean;
  completionNotes?: string | null;
  rejectionReason?: string | null;
  completedAt?: string | null;
  rejectedAt?: string | null;
  assignmentVersion: number;
  createdBy?: {
    _id: string;
    name: string;
    email: string;
  } | null;
  updatedBy?: {
    _id: string;
    name: string;
    email: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface TaskActivityItem {
  id: string;
  _id: string;
  taskId: string;
  action: string;
  performedBy: {
    _id: string;
    name: string;
    email: string;
    role?: string;
  };
  previousValues?: any;
  newValues?: any;
  notes?: string;
  createdAt: string;
}

export interface TaskSummaryMetrics {
  totalTasks: number;
  pending: number;
  inProgress: number;
  completed: number;
  rejected: number;
  overdue: number;
  today: number;
  upcoming: number;
}

export interface TaskNotificationItem {
  _id: string;
  id?: string;
  taskId: TaskClientItem;
  userId: string;
  assignmentVersion: number;
  type: "ASSIGNED" | "REASSIGNED" | "REOPENED";
  isDismissed: boolean;
  createdAt: string;
}

export interface TaskQueryParams {
  tab?: string;
  status?: string;
  priority?: string;
  taskType?: string;
  relatedType?: string;
  assignedTo?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

// ==================== TASK APIs ====================

export const getTasks = async (
  params?: TaskQueryParams
): Promise<{ tasks: TaskClientItem[]; totalRecords: number; page: number; totalPages: number }> => {
  try {
    const res = await apiClient.get("admin/tasks", { params });
    return {
      tasks: res.data?.tasks || [],
      totalRecords: res.data?.totalRecords || 0,
      page: res.data?.page || 1,
      totalPages: res.data?.totalPages || 1,
    };
  } catch (error: any) {
    console.error("Failed to fetch tasks:", error);
    throw new Error(error?.response?.data?.message || "Failed to fetch tasks");
  }
};

export const getTaskSummary = async (assignedTo?: string): Promise<TaskSummaryMetrics> => {
  try {
    const params = assignedTo ? { assignedTo } : undefined;
    const res = await apiClient.get("admin/tasks/summary", { params });
    return (
      res.data?.summary || {
        totalTasks: 0,
        pending: 0,
        inProgress: 0,
        completed: 0,
        rejected: 0,
        overdue: 0,
        today: 0,
        upcoming: 0,
      }
    );
  } catch (error: any) {
    console.error("Failed to fetch task summary:", error);
    throw new Error(error?.response?.data?.message || "Failed to fetch task summary");
  }
};

export const getTaskById = async (id: string): Promise<TaskClientItem> => {
  try {
    const res = await apiClient.get(`admin/tasks/${id}`);
    return res.data?.task;
  } catch (error: any) {
    console.error("Failed to fetch task details:", error);
    throw new Error(error?.response?.data?.message || "Failed to fetch task details");
  }
};

export interface CreateTaskPayload {
  title?: string;
  subject?: string;
  description?: string;
  taskType?: TaskType;
  relatedType?: RelatedType;
  relatedId?: string | null;
  assignedTo?: string;
  owner?: string;
  dueAt?: string;
  dueDate?: string;
  dueTime?: string;
  priority?: TaskPriority | string;
  status?: TaskStatus | string;

  // Zoho Reminder Fields
  reminder?: boolean;
  reminderEnabled?: boolean;
  reminderType?: "popup" | "email" | "both";
  reminderAt?: string;
  reminderTime?: string;

  // Zoho Repeat Fields
  repeat?: boolean;
  repeatEnabled?: boolean;
  repeatFrequency?: "Daily" | "Weekly" | "Monthly" | "Yearly";
  repeatInterval?: number;
  repeatDays?: string[];
  repeatEnds?: "Never" | "After" | "On";
  repeatCount?: number;
  repeatUntil?: string;

  // Zoho Contact Name / Lead lookup
  contactName?: string;
  contactId?: string;
}

export const createTask = async (payload: CreateTaskPayload): Promise<TaskClientItem> => {
  try {
    const res = await apiClient.post("admin/tasks", payload);
    return res.data?.task;
  } catch (error: any) {
    console.error("Failed to create task:", error);
    throw new Error(error?.response?.data?.message || "Failed to create task");
  }
};

export const updateTask = async (
  id: string,
  payload: Partial<{
    title: string;
    description: string;
    taskType: TaskType;
    relatedType: RelatedType;
    relatedId: string | null;
    priority: TaskPriority;
    dueDate: string;
    dueTime: string;
  }>
): Promise<TaskClientItem> => {
  try {
    const res = await apiClient.patch(`admin/tasks/${id}`, payload);
    return res.data?.task;
  } catch (error: any) {
    console.error("Failed to update task:", error);
    throw new Error(error?.response?.data?.message || "Failed to update task");
  }
};

export const updateTaskStatus = async (
  id: string,
  payload: {
    status: TaskStatus;
    completionNotes?: string;
    rejectionReason?: string;
  }
): Promise<TaskClientItem> => {
  try {
    const res = await apiClient.patch(`admin/tasks/${id}/status`, payload);
    return res.data?.task;
  } catch (error: any) {
    console.error("Failed to update task status:", error);
    throw new Error(error?.response?.data?.message || "Failed to update task status");
  }
};

export const reassignTask = async (
  id: string,
  payload: {
    assignedTo: string;
    notes?: string;
  }
): Promise<TaskClientItem> => {
  try {
    const res = await apiClient.patch(`admin/tasks/${id}/reassign`, payload);
    return res.data?.task;
  } catch (error: any) {
    console.error("Failed to reassign task:", error);
    throw new Error(error?.response?.data?.message || "Failed to reassign task");
  }
};

export const reopenTask = async (
  id: string,
  payload?: {
    notes?: string;
  }
): Promise<TaskClientItem> => {
  try {
    const res = await apiClient.patch(`admin/tasks/${id}/reopen`, payload || {});
    return res.data?.task;
  } catch (error: any) {
    console.error("Failed to reopen task:", error);
    throw new Error(error?.response?.data?.message || "Failed to reopen task");
  }
};

export const deleteTask = async (id: string): Promise<boolean> => {
  try {
    await apiClient.delete(`admin/tasks/${id}`);
    return true;
  } catch (error: any) {
    console.error("Failed to delete task:", error);
    throw new Error(error?.response?.data?.message || "Failed to delete task");
  }
};

export const getTaskHistory = async (id: string): Promise<TaskActivityItem[]> => {
  try {
    const res = await apiClient.get(`admin/tasks/${id}/history`);
    return res.data?.activities || [];
  } catch (error: any) {
    console.error("Failed to fetch task history:", error);
    throw new Error(error?.response?.data?.message || "Failed to fetch task history");
  }
};

export const getRelatedTasks = async (
  relatedType: string,
  relatedId: string
): Promise<TaskClientItem[]> => {
  try {
    const res = await apiClient.get(`admin/tasks/related/${relatedType}/${relatedId}`);
    return res.data?.tasks || [];
  } catch (error: any) {
    console.error("Failed to fetch related tasks:", error);
    return [];
  }
};

// ==================== NOTIFICATIONS APIs ====================

export const getUnseenNotifications = async (): Promise<TaskNotificationItem[]> => {
  try {
    const res = await apiClient.get("admin/task-notifications/unseen");
    return res.data?.notifications || [];
  } catch (error: any) {
    console.error("Failed to fetch unseen task notifications:", error);
    return [];
  }
};

export const dismissTaskNotifications = async (
  notificationIds?: string[]
): Promise<boolean> => {
  try {
    await apiClient.post("admin/task-notifications/dismiss", {
      notificationIds: notificationIds && notificationIds.length > 0 ? notificationIds : undefined,
    });
    return true;
  } catch (error: any) {
    console.error("Failed to dismiss notifications:", error);
    return false;
  }
};

export const getActionableTaskCount = async (): Promise<{ count: number; label: string; role: string }> => {
  try {
    const res = await apiClient.get("admin/task-notifications/count");
    return {
      count: res.data?.count || 0,
      label: res.data?.label || "tasks",
      role: res.data?.role || "sub_admin",
    };
  } catch (error: any) {
    console.error("Failed to fetch actionable task count:", error);
    return { count: 0, label: "tasks", role: "sub_admin" };
  }
};

