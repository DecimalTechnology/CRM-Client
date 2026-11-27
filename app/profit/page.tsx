import React, { Suspense } from "react";
import ProfitClient from "../../components/ProfitClient";
import DashboardShell from "../../components/DashboardShell";
import { Loader2 } from "lucide-react";

export const metadata = {
  title: "Profit Analytics & Revenue | Decimal CRM",
  description: "Comprehensive profit, margin analysis, and service revenue breakdown",
};

export default function ProfitPage() {
  return (
    <DashboardShell
      title="Profit Analytics"
      subtitle="Financial Performance, Net Margins & Revenue Breakdown"
    >
      <Suspense
        fallback={
          <div className="w-full h-96 flex flex-col items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#1976d2] mb-3" />
            <p className="text-[13px] text-slate-500 font-medium">Loading profit analytics...</p>
          </div>
        }
      >
        <ProfitClient />
      </Suspense>
    </DashboardShell>
  );
}

