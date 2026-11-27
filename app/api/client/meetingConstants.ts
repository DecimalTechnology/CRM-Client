export const MEETING_STATUSES = ["Scheduled", "Completed", "Cancelled"] as const;
export type MeetingStatus = (typeof MEETING_STATUSES)[number];

export const MEETING_REPEAT_TYPES = [
  "None",
  "Daily",
  "Weekly",
  "Monthly",
  "Yearly",
  "Custom",
] as const;
export type MeetingRepeatType = (typeof MEETING_REPEAT_TYPES)[number];

export const MEETING_REMINDER_OPTIONS = [
  "None",
  "At time of meeting",
  "5 minutes before",
  "10 minutes before",
  "15 minutes before",
  "30 minutes before",
  "1 hour before",
  "2 hours before",
  "1 day before",
] as const;
export type MeetingReminderOption = (typeof MEETING_REMINDER_OPTIONS)[number];

export const MEETING_RELATED_TYPES = [
  "Lead",
  "Contact",
  "Deal",
  "Others",
  "None",
] as const;
export type MeetingRelatedType = (typeof MEETING_RELATED_TYPES)[number];

export const STATUS_CONFIG: Record<
  MeetingStatus,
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
};

