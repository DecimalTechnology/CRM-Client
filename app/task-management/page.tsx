import React, { Suspense } from "react";
import DailyTask135Client from "../../components/DailyTask135Client";
import DashboardShell from "../../components/DashboardShell";
import { Loader2 } from "lucide-react";

export const metadata = {
  title: "Task Management (1-3-5 Rule) | Decimal CRM",
  description: "Daily task planning and execution with the 1-3-5 productivity framework",
};

export default function TaskManagementPage() {
  return (
    <DashboardShell
      title="Task Management"
      subtitle="1-3-5 Daily Productivity System: 1 Major Task, 3 Medium Tasks, and 5 Low-priority Tasks"
    >
      <Suspense
        fallback={
          <div className="w-full h-96 flex flex-col items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#1976d2] mb-3" />
            <p className="text-[13px] text-slate-500 font-medium">Loading daily tasks...</p>
          </div>
        }
      >
        <DailyTask135Client />
      </Suspense>
    </DashboardShell>
  );
}
