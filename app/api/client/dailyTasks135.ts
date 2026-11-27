import { apiClient } from "./index";

export type DailyTask135Priority = "major" | "medium" | "low";
export type DailyTaskProgress = 0 | 25 | 50 | 75 | 100;
export type DayReviewStatus = "Open" | "Closed";

export interface IDailyDay135ReviewSummary {
  totalTasks: number;
  completedTasks: number;
  partiallyCompletedTasks: number;
  notDoneTasks: number;
  movedToTomorrowCount: number;
  remainingIncompleteCount: number;
}

export interface DailyTask135Item {
  id?: string;
  _id: string;
  user: string;
  userName?: string | null;
  date: string; // YYYY-MM-DD
  plannedDate?: string | null;
  priority: DailyTask135Priority;
  title: string;
  description: string;
  completed: boolean;
  completedAt?: string | null;
  progressPercentage: DailyTaskProgress;
  isCarriedForward: boolean;
  originalTaskId?: string | null;
  carriedForwardFrom?: string | null;
  dayReviewStatus?: DayReviewStatus;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface DailyTask135Stats {
  total: number;
  activeTasksCount: number;
  completed: number;
  pending: number;
  partiallyCompleted: number;
  notDone: number;
  majorCount: number;
  majorCompleted: number;
  mediumCount: number;
  mediumCompleted: number;
  lowCount: number;
  lowCompleted: number;
  percentage: number;
  isFullyPlanned: boolean;
  isAllCompleted: boolean;
}

export interface DailyTask135DayResponse {
  success: boolean;
  date: string;
  user: {
    id: string;
    name: string;
  };
  dayReviewStatus: DayReviewStatus;
  dayStartedAt?: string | null;
  dayClosedAt?: string | null;
  dayReviewSummary?: IDailyDay135ReviewSummary | null;
  major: DailyTask135Item[];
  medium: DailyTask135Item[];
  low: DailyTask135Item[];
  stats: DailyTask135Stats;
}

export interface CreateDailyTaskPayload {
  date: string;
  priority: DailyTask135Priority;
  title: string;
  description?: string;
  userId?: string;
  progressPercentage?: DailyTaskProgress;
}

export interface UpdateDailyTaskPayload {
  title?: string;
  description?: string;
  priority?: DailyTask135Priority;
  date?: string;
  completed?: boolean;
  progressPercentage?: DailyTaskProgress;
}

export interface CloseDayTaskUpdate {
  taskId: string;
  progressPercentage: DailyTaskProgress;
  moveToTomorrow: boolean;
}

export interface CloseDayPayload {
  date: string;
  userId?: string;
  taskUpdates?: CloseDayTaskUpdate[];
  notes?: string;
}

export interface CloseDayResponse {
  success: boolean;
  message: string;
  date: string;
  tomorrowDate: string;
  summary: IDailyDay135ReviewSummary;
  carriedForwardCount: number;
}

export interface RolloverResult {
  success: boolean;
  message: string;
  rolledOverCount: number;
  skippedCount: number;
}

/**
 * Fetch daily 1-3-5 tasks for a given date
 */
export const getDailyTasks = async (
  date?: string,
  userId?: string
): Promise<DailyTask135DayResponse> => {
  try {
    const res = await apiClient.get("daily-tasks", {
      params: { date, userId },
    });
    return res.data;
  } catch (error: any) {
    console.error("Failed to fetch daily 1-3-5 tasks:", error);
    throw new Error(error?.response?.data?.message || "Failed to fetch daily tasks");
  }
};

/**
 * Create a new 1-3-5 daily task item
 */
export const createDailyTask = async (
  payload: CreateDailyTaskPayload
): Promise<DailyTask135Item> => {
  try {
    const res = await apiClient.post("daily-tasks", payload);
    return res.data?.task;
  } catch (error: any) {
    console.error("Failed to create daily task:", error);
    throw new Error(error?.response?.data?.message || "Failed to create daily task");
  }
};

/**
 * Update task title, description, priority, or progress
 */
export const updateDailyTask = async (
  id: string,
  payload: UpdateDailyTaskPayload
): Promise<DailyTask135Item> => {
  try {
    const res = await apiClient.patch(`daily-tasks/${id}`, payload);
    return res.data?.task;
  } catch (error: any) {
    console.error("Failed to update daily task:", error);
    throw new Error(error?.response?.data?.message || "Failed to update daily task");
  }
};

/**
 * Toggle task completed status (box tick)
 */
export const toggleDailyTask = async (
  id: string,
  completed?: boolean
): Promise<DailyTask135Item> => {
  try {
    const res = await apiClient.patch(`daily-tasks/${id}/toggle`, {
      completed,
    });
    return res.data?.task;
  } catch (error: any) {
    console.error("Failed to toggle task:", error);
    throw new Error(error?.response?.data?.message || "Failed to update task state");
  }
};

/**
 * Update task progress percentage (0, 25, 50, 75, 100)
 */
export const updateTaskProgress = async (
  id: string,
  progressPercentage: DailyTaskProgress
): Promise<DailyTask135Item> => {
  try {
    const res = await apiClient.patch(`daily-tasks/${id}/progress`, {
      progressPercentage,
    });
    return res.data?.task;
  } catch (error: any) {
    console.error("Failed to update task progress:", error);
    throw new Error(error?.response?.data?.message || "Failed to update task progress");
  }
};

/**
 * Start My Day
 */
export const startDay = async (
  date: string,
  userId?: string
): Promise<{ success: boolean; message: string }> => {
  try {
    const res = await apiClient.post("daily-tasks/start-day", { date, userId });
    return res.data;
  } catch (error: any) {
    console.error("Failed to start day:", error);
    throw new Error(error?.response?.data?.message || "Failed to start day");
  }
};

/**
 * Reopen a closed day
 */
export const reopenDay = async (
  date: string,
  userId?: string
): Promise<{ success: boolean; message: string }> => {
  try {
    const res = await apiClient.post("daily-tasks/reopen-day", { date, userId });
    return res.data;
  } catch (error: any) {
    console.error("Failed to reopen day:", error);
    throw new Error(error?.response?.data?.message || "Failed to reopen day");
  }
};

/**
 * Review & Close My Day
 */
export const closeDayAndReview = async (
  payload: CloseDayPayload
): Promise<CloseDayResponse> => {
  try {
    const res = await apiClient.post("daily-tasks/close-day", payload);
    return res.data;
  } catch (error: any) {
    console.error("Failed to close day:", error);
    throw new Error(error?.response?.data?.message || "Failed to close day");
  }
};

/**
 * Delete a daily task item
 */
export const deleteDailyTask = async (id: string): Promise<void> => {
  try {
    await apiClient.delete(`daily-tasks/${id}`);
  } catch (error: any) {
    console.error("Failed to delete daily task:", error);
    throw new Error(error?.response?.data?.message || "Failed to delete daily task");
  }
};

/**
 * Roll over uncompleted tasks from fromDate to toDate (e.g. today to tomorrow)
 */
export const rolloverDailyTasks = async (
  fromDate: string,
  toDate: string,
  userId?: string
): Promise<RolloverResult> => {
  try {
    const res = await apiClient.post("daily-tasks/rollover", {
      fromDate,
      toDate,
      userId,
    });
    return res.data;
  } catch (error: any) {
    console.error("Failed to rollover tasks:", error);
    throw new Error(error?.response?.data?.message || "Failed to rollover daily tasks");
  }
};

/**
 * Get monthly completion breakdown calendar
 */
export const getDailyTaskCalendar = async (
  month: string,
  userId?: string
): Promise<
  Record<
    string,
    {
      total: number;
      completed: number;
      major: number;
      medium: number;
      low: number;
      dayReviewStatus: "Open" | "Closed";
    }
  >
> => {
  try {
    const res = await apiClient.get("daily-tasks/calendar", {
      params: { month, userId },
    });
    return res.data?.calendar || {};
  } catch (error: any) {
    console.error("Failed to fetch task calendar:", error);
    return {};
  }
};
