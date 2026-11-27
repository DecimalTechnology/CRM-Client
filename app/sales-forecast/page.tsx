import React, { Suspense } from "react";
import SalesForecastClient from "../../components/SalesForecastClient";
import DashboardShell from "../../components/DashboardShell";
import { Loader2 } from "lucide-react";

export const metadata = {
  title: "Sales Target & Forecast | Decimal CRM",
  description: "Sales target management, pipeline forecasting, and revenue projections",
};

export default function SalesForecastPage() {
  return (
    <DashboardShell title="Sales Target & Forecast" subtitle="Revenue Projections & Goal Tracking">
      <Suspense
        fallback={
          <div className="w-full h-96 flex flex-col items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#1976d2] mb-3" />
            <p className="text-[13px] text-slate-500 font-medium">Loading sales forecast...</p>
          </div>
        }
      >
        <SalesForecastClient />
      </Suspense>
    </DashboardShell>
  );
}

