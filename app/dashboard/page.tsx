import React, { Suspense } from "react";
import DashboardClient from "../../components/DashboardClient";
import DashboardShell from "../../components/DashboardShell";
import { Loader2 } from "lucide-react";

export const metadata = {
  title: "Dashboard | Decimal CRM",
  description: "Executive and operational CRM dashboard with real-time analytics",
};

export default function DashboardPage() {
  return (
    <DashboardShell
      title="Dashboard"
      subtitle="Executive Overview, Sales Funnel & Operational Metrics"
    >
      <Suspense
        fallback={
          <div className="w-full h-96 flex flex-col items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#1976d2] mb-3" />
            <p className="text-[13px] text-slate-500 font-medium">Loading CRM dashboard...</p>
          </div>
        }
      >
        <DashboardClient />
      </Suspense>
    </DashboardShell>
  );
}
