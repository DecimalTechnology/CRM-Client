import { apiClient } from "./index";

export interface ProfitMetrics {
  totalRevenue: number;
  totalCost: number;
  netProfit: number;
  profitMarginPercent: number;
  projectedOpenProfit: number;
  openPipelineValue: number;
  wonDealsCount: number;
}

export interface ServiceProfitItem {
  service: string;
  dealCount: number;
  revenue: number;
  cost: number;
  netProfit: number;
  marginPercent: number;
}

export interface TeamProfitItem {
  adminId: string;
  name: string;
  email: string;
  role: string;
  dealsCount: number;
  revenue: number;
  cost: number;
  netProfit: number;
  marginPercent: number;
}

export interface MonthlyTrendItem {
  label: string;
  month: number;
  year: number;
  revenue: number;
  cost: number;
  netProfit: number;
  marginPercent: number;
  dealsCount: number;
}

export interface TopDealProfitItem {
  id: string;
  title: string;
  service: string;
  dealValue: number;
  cost: number;
  profit: number;
  marginPercent: number;
  ownerName: string;
  closedDate: string;
}

export interface ProfitAnalyticsResponse {
  success: boolean;
  period: {
    startDate: string;
    endDate: string;
    label: string;
    targetType: string;
    year: number;
    month?: number;
  };
  currency: string;
  metrics: ProfitMetrics;
  serviceProfitability: ServiceProfitItem[];
  teamProfitContribution: TeamProfitItem[];
  monthlyTrends: MonthlyTrendItem[];
  topDeals: TopDealProfitItem[];
}

export const getProfitAnalyticsClient = async (params?: {
  targetType?: string;
  year?: number | string;
  month?: number | string;
  quarter?: number | string;
}): Promise<ProfitAnalyticsResponse> => {
  try {
    const res = await apiClient.get("admin/profit", { params });
    return res.data;
  } catch (error: any) {
    console.error("Failed to fetch profit analytics:", error);
    throw new Error(error?.response?.data?.message || "Failed to load profit analytics");
  }
};

