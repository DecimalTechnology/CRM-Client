import React, { Suspense } from "react";
import SmartSuggestionsClient from "../../components/SmartSuggestionsClient";
import DashboardShell from "../../components/DashboardShell";
import { Sparkles } from "lucide-react";

export const metadata = {
  title: "Action Desk | Decimal CRM",
  description: "Your intelligent daily action centre analyzing activities, tasks, meetings, calls, and sales opportunities",
};

export default function SmartSuggestionsPage() {
  return (
    <DashboardShell
      title="Action Desk"
      subtitle="Your intelligent daily action centre"
    >
      <Suspense
        fallback={
          <div className="w-full h-96 flex flex-col items-center justify-center">
            <div className="w-10 h-10 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 animate-pulse mb-3">
              <Sparkles className="w-5 h-5 animate-spin [animation-duration:3s]" />
            </div>
            <p className="text-[13px] text-slate-500 font-medium">
              Loading Action Desk...
            </p>
          </div>
        }
      >
        <SmartSuggestionsClient />
      </Suspense>
    </DashboardShell>
  );
}
