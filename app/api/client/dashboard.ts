import { apiClient } from "./index";

export interface DashboardMetrics {
  wonRevenue: number;
  totalWonRevenue: number;
  estimatedCosts: number;
  netProfit: number;
  profitMarginPercent: number;
  projectedPipelineProfit: number;
  openPipelineValue: number;
  openDealsCount: number;
  weightedPipelineForecast: number;
  totalDealsCount: number;
  targetAmount: number;
  hasTargetSet: boolean;
  targetAchievement: number;
  targetGap: number;
  totalLeads: number;
  qualifiedLeads: number;
  totalTasks: number;
  pendingTasks: number;
  inProgressTasks: number;
  completedTasks: number;
  rejectedTasks: number;
  overdueTasks: number;
  todayTasks: number;
}

export interface UrgentTaskItem {
  id: string;
  title: string;
  taskType: string;
  priority: string;
  status: string;
  dueAt: string;
  isOverdue: boolean;
  assignedTo: string;
  relatedType: string;
}

export interface RecentLeadItem {
  _id: string;
  name: string;
  company?: string;
  email: string;
  phoneNumber?: string;
  leadStatus?: string;
  leadStage?: string;
  stage?: string;
  leadOwner?: string;
  createdAt: string;
}

export interface StageFunnelItem {
  stage: string;
  probability: number;
  count: number;
  totalValue: number;
  weightedValue: number;
}

export interface ServiceBreakdownItem {
  service: string;
  dealCount: number;
  wonRevenue: number;
  openPipeline: number;
  estimatedCost: number;
  grossProfit: number;
  profitMarginPercent: number;
}

export interface TeamLeaderboardItem {
  id: string;
  name: string;
  email: string;
  role: string;
  wonDealsCount: number;
  wonRevenue: number;
  completedTasks: number;
  pendingTasks: number;
}

export interface DashboardSummaryResponse {
  success: boolean;
  period: {
    startDate: string;
    endDate: string;
    label: string;
    targetType: string;
    year: number;
    month?: number;
    quarter?: number;
  };
  scope: {
    isCompanyView: boolean;
    currency: string;
  };
  metrics: DashboardMetrics;
  urgentTasks: UrgentTaskItem[];
  recentLeads: RecentLeadItem[];
  pipelineByStage: StageFunnelItem[];
  serviceBreakdown: ServiceBreakdownItem[];
  teamLeaderboard: TeamLeaderboardItem[];
}

export const getDashboardSummaryClient = async (params?: {
  targetType?: string;
  year?: number | string;
  month?: number | string;
  quarter?: number | string;
}): Promise<DashboardSummaryResponse> => {
  try {
    const res = await apiClient.get("admin/dashboard", { params });
    return res.data;
  } catch (error: any) {
    console.error("Failed to fetch dashboard summary:", error);
    throw new Error(error?.response?.data?.message || "Failed to load dashboard");
  }
};

