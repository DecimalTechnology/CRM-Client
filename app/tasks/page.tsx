import React, { Suspense } from "react";
import TasksClient from "../../components/TasksClient";
import DashboardShell from "../../components/DashboardShell";
import { Loader2 } from "lucide-react";

export const metadata = {
  title: "Tasks & Follow-ups | Decimal CRM",
  description: "Manage, track, and assign daily tasks, follow-ups, and customer touchpoints",
};

export default function TasksPage() {
  return (
    <DashboardShell
      title="Tasks & Follow-ups"
      subtitle="Operational Task Management, Follow-ups & Activity Audit"
    >
      <Suspense
        fallback={
          <div className="w-full h-96 flex flex-col items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#1976d2] mb-3" />
            <p className="text-[13px] text-slate-500 font-medium">Loading tasks...</p>
          </div>
        }
      >
        <TasksClient />
      </Suspense>
    </DashboardShell>
  );
}

