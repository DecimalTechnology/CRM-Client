import React, { Suspense } from "react";
import MeetingsClient from "../../components/MeetingsClient";
import DashboardShell from "../../components/DashboardShell";
import { Loader2 } from "lucide-react";

export const metadata = {
  title: "Meetings & Calls | Decimal CRM",
  description: "Schedule, coordinate, and track client meetings, product demos, and discussions",
};

export default function MeetingsPage() {
  return (
    <DashboardShell
      title="Meetings & Calls"
      subtitle="Schedule, coordinate, and track client demos, meetings, and follow-up discussions"
    >
      <Suspense
        fallback={
          <div className="w-full h-96 flex flex-col items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#1976d2] mb-3" />
            <p className="text-[13px] text-slate-500 font-medium">Loading meetings...</p>
          </div>
        }
      >
        <MeetingsClient />
      </Suspense>
    </DashboardShell>
  );
}

