export const CALL_TYPES = ["Outbound", "Inbound"] as const;
export type CallType = (typeof CALL_TYPES)[number];

export const CALL_STATUSES = [
  "Scheduled",
  "Completed",
  "Cancelled",
  "Missed",
  "Overdue",
] as const;
export type CallStatus = (typeof CALL_STATUSES)[number];

export const CALL_REMINDERS = [
  "None",
  "5 minutes before",
  "10 minutes before",
  "15 minutes before",
  "30 minutes before",
  "1 hours before",
] as const;
export type CallReminder = (typeof CALL_REMINDERS)[number];

export const CALL_PURPOSES = [
  "Follow-up",
  "Prospecting",
  "Proposal Discussion",
  "Negotiation",
  "Demo",
  "Project Update",
  "Support",
  "General",
] as const;
export type CallPurpose = (typeof CALL_PURPOSES)[number];

export const CALL_RESULTS = [
  "Interested",
  "Not Interested",
  "Follow-up Needed",
  "Call Back Later",
  "Left Voicemail",
  "Busy",
  "Wrong Number",
  "Meeting Scheduled",
] as const;
export type CallResult = (typeof CALL_RESULTS)[number];

export const CALL_FOR_TYPES = [
  "Lead",
  "Contact",
  "Deal",
  "Others",
] as const;
export type CallForType = (typeof CALL_FOR_TYPES)[number];

export const STATUS_CONFIG: Record<
  CallStatus,
  { label: string; badge: string; border: string; bg: string; text: string }
> = {
  Scheduled: {
    label: "Scheduled",
    badge: "bg-blue-50 text-blue-700 border-blue-200",
    border: "border-blue-500",
    bg: "bg-blue-50",
    text: "text-blue-700",
  },
  Completed: {
    label: "Completed",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    border: "border-emerald-500",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
  },
  Cancelled: {
    label: "Cancelled",
    badge: "bg-slate-100 text-slate-600 border-slate-200",
    border: "border-slate-400",
    bg: "bg-slate-50",
    text: "text-slate-600",
  },
  Missed: {
    label: "Missed",
    badge: "bg-rose-50 text-rose-700 border-rose-200",
    border: "border-rose-500",
    bg: "bg-rose-50",
    text: "text-rose-700",
  },
  Overdue: {
    label: "Overdue",
    badge: "bg-amber-50 text-amber-700 border-amber-200",
    border: "border-amber-500",
    bg: "bg-amber-50",
    text: "text-amber-700",
  },
};

