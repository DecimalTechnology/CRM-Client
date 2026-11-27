import { apiClient } from "./index";

export type SuggestionPriority = "Critical" | "High" | "Medium" | "Low";
export type SuggestionTimeframe = "all" | "critical" | "overdue" | "today" | "upcoming" | "snoozed";
export type SuggestionSourceModule =
  | "all"
  | "task"
  | "meeting"
  | "call"
  | "daily_task_135"
  | "lead"
  | "deal"
  | "sales_target";

export interface ISmartSuggestion {
  id: string;
  recordId: string;
  sourceModule: "task" | "meeting" | "call" | "daily_task_135" | "lead" | "deal" | "sales_target";
  sourceModuleName: string;
  title: string;
  description: string;
  reason: string;
  priority: SuggestionPriority;
  priorityScore: number;
  entityName?: string;
  dueDate?: string | null;
  overdueDuration?: string | null;
  timeframe: "overdue" | "today" | "upcoming";
  recommendedAction: string;
  primaryActionLabel: string;
  targetUrl: string;
  dealValue?: number;
  currency?: string;
  isSnoozed: boolean;
  snoozedUntil?: string | null;
  isDismissed: boolean;
  assignedTo?: { id: string; name: string };
  completionPercentage?: number;
}

export interface ISmartSuggestionsSummary {
  total: number;
  immediateAttention: number;
  overdue: number;
  today: number;
  upcoming: number;
  salesOpportunities: number;
  dailyTaskProgress: number;
  snoozedCount: number;
}

export interface IProductivityInsights {
  activitiesCompletedToday: number;
  activitiesRemainingToday: number;
  overdueActivitiesCount: number;
  daily135CompletionPercentage: number;
  upcomingMeetingsCount: number;
  pendingFollowupsCount: number;
}

export interface ITimelineItem {
  id: string;
  sourceModule: "task" | "meeting" | "call" | "daily_task_135" | "lead" | "deal" | "sales_target";
  title: string;
  timeStr: string;
  group: "today" | "tomorrow" | "this_week";
  priority: SuggestionPriority;
  targetUrl: string;
  entityName?: string;
}

export interface ISmartSuggestionsResponse {
  success: boolean;
  lastAnalysedAt: string;
  user: {
    id: string;
    name: string;
    role: string;
  };
  summary: ISmartSuggestionsSummary;
  top3Priorities: ISmartSuggestion[];
  productivityInsights: IProductivityInsights;
  timelineItems: ITimelineItem[];
  suggestions: ISmartSuggestion[];
}

export interface ISmartSuggestionsCountResponse {
  success: boolean;
  count: number;
  criticalCount: number;
  overdueCount: number;
}

export interface ISnoozePayload {
  sourceModule: string;
  recordId: string;
  duration: "30_mins" | "1_hour" | "3_hours" | "tomorrow" | "custom";
  customDate?: string;
}

/**
 * Fetch all smart suggestions with optional filters
 */
export const getSmartSuggestions = async (params?: {
  timeframe?: SuggestionTimeframe;
  sourceModule?: SuggestionSourceModule;
  viewMode?: "my" | "team";
  userId?: string;
  search?: string;
}): Promise<ISmartSuggestionsResponse> => {
  const queryParams = new URLSearchParams();

  if (params?.timeframe && params.timeframe !== "all") {
    queryParams.append("timeframe", params.timeframe);
  }
  if (params?.sourceModule && params.sourceModule !== "all") {
    queryParams.append("sourceModule", params.sourceModule);
  }
  if (params?.viewMode) {
    queryParams.append("viewMode", params.viewMode);
  }
  if (params?.userId) {
    queryParams.append("userId", params.userId);
  }
  if (params?.search && params.search.trim()) {
    queryParams.append("search", params.search.trim());
  }

  const qs = queryParams.toString();
  const url = qs ? `smart-suggestions?${qs}` : `smart-suggestions`;

  const response = await apiClient.get<ISmartSuggestionsResponse>(url);
  return response.data;
};

/**
 * Get quick count for sidebar badge
 */
export const getSmartSuggestionsCount = async (): Promise<ISmartSuggestionsCountResponse> => {
  const response = await apiClient.get<ISmartSuggestionsCountResponse>("smart-suggestions/count");
  return response.data;
};

/**
 * Snooze a suggestion
 */
export const snoozeSuggestion = async (payload: ISnoozePayload): Promise<{ success: boolean; message: string }> => {
  const response = await apiClient.post("smart-suggestions/snooze", payload);
  return response.data;
};

/**
 * Unsnooze a suggestion
 */
export const unsnoozeSuggestion = async (payload: {
  sourceModule: string;
  recordId: string;
}): Promise<{ success: boolean; message: string }> => {
  const response = await apiClient.post("smart-suggestions/unsnooze", payload);
  return response.data;
};

/**
 * Dismiss an advisory suggestion
 */
export const dismissSuggestion = async (payload: {
  sourceModule: string;
  recordId: string;
}): Promise<{ success: boolean; message: string }> => {
  const response = await apiClient.post("smart-suggestions/dismiss", payload);
  return response.data;
};
