import React, { Suspense } from "react";
import CallsClient from "../../components/CallsClient";
import DashboardShell from "../../components/DashboardShell";
import { Loader2 } from "lucide-react";

export const metadata = {
  title: "Calls & Follow-ups | Decimal CRM",
  description: "Schedule, log, and track client calls, discussions, and follow-ups",
};

export default function CallsPage() {
  return (
    <DashboardShell
      title="Calls & Follow-ups"
      subtitle="Schedule, log, and monitor client calls, touchpoints, and call outcomes"
    >
      <Suspense
        fallback={
          <div className="w-full h-96 flex flex-col items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#1976d2] mb-3" />
            <p className="text-[13px] text-slate-500 font-medium">Loading calls...</p>
          </div>
        }
      >
        <CallsClient />
      </Suspense>
    </DashboardShell>
  );
}

