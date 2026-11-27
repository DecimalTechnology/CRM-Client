import { apiClient } from "./index";
import {
  DealStage,
  TargetType,
  DEFAULT_CURRENCY,
} from "./salesConstants";

export interface SalesTargetHistory {
  targetAmount: number;
  targetType: TargetType;
  periodStart: string;
  periodEnd: string;
  updatedBy: any;
  updatedAt: string;
  note?: string;
}

export interface SalesTarget {
  id: string;
  _id: string;
  targetType: TargetType;
  targetAmount: number;
  assignedTo?: string | any | null;
  assignedToName: string;
  assignedToEmail?: string | null;
  isCompanyTarget: boolean;
  periodStart: string;
  periodEnd: string;
  createdBy: any;
  createdByName: string;
  updatedBy?: any;
  updatedByName?: string | null;
  history?: SalesTargetHistory[];
  createdAt: string;
  updatedAt?: string;
}

export interface Deal {
  id: string;
  _id: string;
  title: string;
  leadId?: string | any | null;
  leadName?: string | null;
  contactId?: string | any | null;
  contactName?: string | null;
  company?: string;
  owner: string | any;
  ownerId?: string;
  ownerName: string;
  ownerEmail?: string | null;
  service: string;
  dealValue: number;
  weightedValue?: number;
  currency: string;
  stage: DealStage;
  probability: number;
  expectedCloseDate?: string | null;
  actualClosedDate?: string | null;
  description?: string;
  nextFollowupDate?: string | null;
  createdBy: any;
  createdByName?: string;
  updatedBy?: any;
  updatedByName?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface StageSummary {
  stage: DealStage;
  probability: number;
  count: number;
  totalValue: number;
  weightedValue: number;
  deals?: Deal[];
}

export interface ForecastMetrics {
  salesTarget: number;
  hasTargetSet: boolean;
  targetDocId?: string | null;
  actualWonRevenue: number;
  openPipelineValue: number;
  weightedPipelineForecast: number;
  projectedTotalSales: number;
  targetGap: number;
  overachievement: number;
  forecastCoverage: number;
  targetAchievement: number;
  forecastToTargetGap: number;
  wonDealsCount: number;
  openDealsCount: number;
  lostDealsCount: number;
  totalDealsCount: number;
}

export interface SalesForecastOverview {
  period: {
    startDate: string;
    endDate: string;
    label: string;
    targetType: TargetType;
    year: number;
    month?: number;
    quarter?: number;
  };
  scope: {
    isCompanyView: boolean;
    ownerId?: string | null;
    currency: string;
  };
  metrics: ForecastMetrics;
  pipelineByStage: StageSummary[];
}

export interface SalespersonPerformance {
  adminId: string;
  name: string;
  email: string;
  role: string;
  target: number;
  wonRevenue: number;
  wonCount: number;
  forecast: number;
  openPipelineValue: number;
  openCount: number;
  projectedTotal: number;
  achievement: number;
  targetGap: number;
  overachievement: number;
  currency: string;
}

export interface ServicePipelineSummary {
  service: string;
  openDealsCount: number;
  openPipelineValue: number;
  weightedForecast: number;
  wonRevenue: number;
  wonDealsCount: number;
  totalDealsCount: number;
  currency: string;
}

export interface ForecastHistoryItem {
  periodLabel: string;
  startDate: string;
  endDate: string;
  target: number;
  wonRevenue: number;
  wonCount: number;
  achievement: number;
}

export interface ForecastFilterParams {
  targetType?: TargetType;
  year?: number | string;
  month?: number | string;
  quarter?: number | string;
  startDate?: string;
  endDate?: string;
  owner?: string;
  service?: string;
  stage?: string;
}

// ==================== SALES TARGET CLIENT APIs ====================

export const getSalesTargets = async (params?: any): Promise<{ targets: SalesTarget[]; totalRecords: number }> => {
  try {
    const res = await apiClient.get("admin/sales-targets", { params });
    return {
      targets: res.data?.targets || [],
      totalRecords: res.data?.totalRecords || 0,
    };
  } catch (error: any) {
    console.error("Failed to fetch sales targets:", error);
    throw new Error(error?.response?.data?.message || "Failed to fetch sales targets");
  }
};

export const createSalesTarget = async (data: {
  targetType: TargetType;
  targetAmount: number;
  assignedTo?: string | null;
  periodStart: string;
  periodEnd: string;
  note?: string;
}): Promise<SalesTarget> => {
  try {
    const res = await apiClient.post("admin/sales-targets", data);
    return res.data?.target;
  } catch (error: any) {
    console.error("Failed to create sales target:", error);
    throw new Error(error?.response?.data?.message || "Failed to create sales target");
  }
};

export const updateSalesTarget = async (
  id: string,
  data: Partial<SalesTarget> & { note?: string }
): Promise<SalesTarget> => {
  try {
    const res = await apiClient.patch(`admin/sales-targets/${id}`, data);
    return res.data?.target;
  } catch (error: any) {
    console.error("Failed to update sales target:", error);
    throw new Error(error?.response?.data?.message || "Failed to update sales target");
  }
};

export const deleteSalesTarget = async (id: string): Promise<boolean> => {
  try {
    await apiClient.delete(`admin/sales-targets/${id}`);
    return true;
  } catch (error: any) {
    console.error("Failed to delete sales target:", error);
    throw new Error(error?.response?.data?.message || "Failed to delete sales target");
  }
};

// ==================== DEALS CLIENT APIs ====================

export const getDeals = async (params?: any): Promise<{ deals: Deal[]; totalRecords: number }> => {
  try {
    const res = await apiClient.get("admin/deals", { params });
    return {
      deals: res.data?.deals || [],
      totalRecords: res.data?.totalRecords || 0,
    };
  } catch (error: any) {
    console.error("Failed to fetch deals:", error);
    throw new Error(error?.response?.data?.message || "Failed to fetch deals");
  }
};

export const getDealById = async (id: string): Promise<Deal | null> => {
  try {
    const res = await apiClient.get(`admin/deals/${id}`);
    return res.data?.deal || null;
  } catch (error: any) {
    console.error("Failed to fetch deal:", error);
    return null;
  }
};

export const createDeal = async (dealData: Partial<Deal>): Promise<Deal> => {
  try {
    const res = await apiClient.post("admin/deals", dealData);
    return res.data?.deal;
  } catch (error: any) {
    console.error("Failed to create deal:", error);
    throw new Error(error?.response?.data?.message || "Failed to create deal");
  }
};

export const updateDeal = async (id: string, updateData: Partial<Deal>): Promise<Deal> => {
  try {
    const res = await apiClient.patch(`admin/deals/${id}`, updateData);
    return res.data?.deal;
  } catch (error: any) {
    console.error("Failed to update deal:", error);
    throw new Error(error?.response?.data?.message || "Failed to update deal");
  }
};

export const updateDealStage = async (id: string, stage: DealStage): Promise<Deal> => {
  try {
    const res = await apiClient.patch(`admin/deals/${id}/stage`, { stage });
    return res.data?.deal;
  } catch (error: any) {
    console.error("Failed to move deal stage:", error);
    throw new Error(error?.response?.data?.message || "Failed to move deal stage");
  }
};

export const deleteDeal = async (id: string): Promise<boolean> => {
  try {
    await apiClient.delete(`admin/deals/${id}`);
    return true;
  } catch (error: any) {
    console.error("Failed to delete deal:", error);
    throw new Error(error?.response?.data?.message || "Failed to delete deal");
  }
};

export const getDealsByLeadId = async (leadId: string): Promise<Deal[]> => {
  try {
    const res = await apiClient.get(`admin/deals/lead/${leadId}`);
    return res.data?.deals || [];
  } catch (error: any) {
    console.error("Failed to fetch deals for lead:", error);
    return [];
  }
};

export const getDealsByContactId = async (contactId: string): Promise<Deal[]> => {
  try {
    const res = await apiClient.get(`admin/deals/contact/${contactId}`);
    return res.data?.deals || [];
  } catch (error: any) {
    console.error("Failed to fetch deals for contact:", error);
    return [];
  }
};

// ==================== SALES FORECAST CLIENT APIs ====================

export const getSalesForecastOverview = async (
  params?: ForecastFilterParams
): Promise<SalesForecastOverview> => {
  try {
    const res = await apiClient.get("admin/sales-forecast/overview", { params });
    return res.data;
  } catch (error: any) {
    console.error("Failed to fetch sales forecast overview:", error);
    throw new Error(error?.response?.data?.message || "Failed to fetch sales forecast overview");
  }
};

export const getSalesForecastByOwner = async (
  params?: ForecastFilterParams
): Promise<SalespersonPerformance[]> => {
  try {
    const res = await apiClient.get("admin/sales-forecast/by-owner", { params });
    return res.data?.salespeople || [];
  } catch (error: any) {
    console.error("Failed to fetch forecast by owner:", error);
    throw new Error(error?.response?.data?.message || "Failed to fetch forecast by owner");
  }
};

export const getSalesForecastByService = async (
  params?: ForecastFilterParams
): Promise<ServicePipelineSummary[]> => {
  try {
    const res = await apiClient.get("admin/sales-forecast/by-service", { params });
    return res.data?.services || [];
  } catch (error: any) {
    console.error("Failed to fetch forecast by service:", error);
    throw new Error(error?.response?.data?.message || "Failed to fetch forecast by service");
  }
};

export const getSalesPipeline = async (
  params?: ForecastFilterParams
): Promise<{ columns: StageSummary[]; totalDeals: number }> => {
  try {
    const res = await apiClient.get("admin/sales-forecast/pipeline", { params });
    return {
      columns: res.data?.columns || [],
      totalDeals: res.data?.totalDeals || 0,
    };
  } catch (error: any) {
    console.error("Failed to fetch sales pipeline:", error);
    throw new Error(error?.response?.data?.message || "Failed to fetch sales pipeline");
  }
};

export const getSalesForecastHistory = async (
  params?: ForecastFilterParams
): Promise<ForecastHistoryItem[]> => {
  try {
    const res = await apiClient.get("admin/sales-forecast/history", { params });
    return res.data?.history || [];
  } catch (error: any) {
    console.error("Failed to fetch forecast history:", error);
    return [];
  }
};

