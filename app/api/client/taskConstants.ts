export const TASK_TYPES = [
  "Follow-up",
  "Call",
  "Meeting",
  "Email",
  "Send Proposal",
  "Demo",
  "Other",
] as const;

export type TaskType = (typeof TASK_TYPES)[number];

export const TASK_STATUSES = [
  "Pending",
  "In Progress",
  "Completed",
  "Rejected",
  "Cancelled",
] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ["Low", "Medium", "High"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const RELATED_TYPES = [
  "Lead",
  "Contact",
  "Deal",
  "General",
  "General Task",
] as const;

export type RelatedType = (typeof RELATED_TYPES)[number];

export const STATUS_CONFIG: Record<
  TaskStatus,
  { label: string; bg: string; text: string; border: string; dot: string }
> = {
  Pending: {
    label: "Pending",
    bg: "bg-amber-50/50",
    text: "text-amber-800",
    border: "border-amber-200/60",
    dot: "bg-amber-500",
  },
  "In Progress": {
    label: "In Progress",
    bg: "bg-blue-50/50",
    text: "text-blue-800",
    border: "border-blue-200/60",
    dot: "bg-blue-500",
  },
  Completed: {
    label: "Completed",
    bg: "bg-emerald-50/50",
    text: "text-emerald-800",
    border: "border-emerald-200/60",
    dot: "bg-emerald-500",
  },
  Rejected: {
    label: "Rejected",
    bg: "bg-rose-50/50",
    text: "text-rose-800",
    border: "border-rose-200/60",
    dot: "bg-rose-500",
  },
  Cancelled: {
    label: "Cancelled",
    bg: "bg-slate-50",
    text: "text-slate-600",
    border: "border-slate-200",
    dot: "bg-slate-400",
  },
};

export const PRIORITY_CONFIG: Record<
  TaskPriority,
  { label: string; bg: string; text: string; border: string; badge: string }
> = {
  High: {
    label: "High",
    bg: "bg-rose-50/50",
    text: "text-rose-700",
    border: "border-rose-200/50",
    badge: "bg-rose-50/60 text-rose-700 border-rose-200/60",
  },
  Medium: {
    label: "Medium",
    bg: "bg-amber-50/50",
    text: "text-amber-800",
    border: "border-amber-200/50",
    badge: "bg-amber-50/60 text-amber-800 border-amber-200/60",
  },
  Low: {
    label: "Low",
    bg: "bg-slate-50",
    text: "text-slate-600",
    border: "border-slate-200",
    badge: "bg-slate-50 text-slate-600 border-slate-200",
  },
};

export const TYPE_CONFIG: Record<
  TaskType,
  { label: string; bg: string; text: string }
> = {
  "Follow-up": {
    label: "Follow-up",
    bg: "bg-slate-50",
    text: "text-slate-600",
  },
  Call: {
    label: "Call",
    bg: "bg-slate-50",
    text: "text-slate-600",
  },
  Meeting: {
    label: "Meeting",
    bg: "bg-slate-50",
    text: "text-slate-600",
  },
  Email: {
    label: "Email",
    bg: "bg-slate-50",
    text: "text-slate-600",
  },
  "Send Proposal": {
    label: "Send Proposal",
    bg: "bg-slate-50",
    text: "text-slate-600",
  },
  Demo: {
    label: "Demo",
    bg: "bg-slate-50",
    text: "text-slate-600",
  },
  Other: {
    label: "Other",
    bg: "bg-slate-50",
    text: "text-slate-600",
  },
};

export const TASK_TABS = [
  { id: "all", label: "All Tasks" },
  { id: "today", label: "Today" },
  { id: "upcoming", label: "Upcoming" },
  { id: "overdue", label: "Overdue" },
  { id: "completed", label: "Completed" },
  { id: "rejected", label: "Rejected" },
] as const;

export type TaskTabId = (typeof TASK_TABS)[number]["id"];

