export const DEAL_STAGES = [
  "Lead / Inquiry",
  "Proposal",
  "Follow-up",
  "Negotiation",
  "Won",
  "Lost",
] as const;

export type DealStage = (typeof DEAL_STAGES)[number];

export const STAGE_PROBABILITIES: Record<DealStage, number> = {
  "Lead / Inquiry": 10,
  "Proposal": 50,
  "Follow-up": 70,
  "Negotiation": 80,
  "Won": 100,
  "Lost": 0,
};

export const TARGET_TYPES = ["Monthly", "Quarterly", "Yearly"] as const;
export type TargetType = (typeof TARGET_TYPES)[number];

export const DEFAULT_SERVICES = [
  "Website Development",
  "SEO",
  "WhatsApp API",
  "Mobile Application",
  "Cloud & DevOps",
  "Digital Marketing",
  "CRM Implementation",
  "Other Services",
] as const;

export const DEFAULT_CURRENCY = "AED";

export const STAGE_COLORS: Record<DealStage, { bg: string; text: string; border: string; bar: string }> = {
  "Lead / Inquiry": {
    bg: "bg-sky-50",
    text: "text-sky-700",
    border: "border-sky-200",
    bar: "bg-sky-500",
  },
  "Proposal": {
    bg: "bg-indigo-50",
    text: "text-indigo-700",
    border: "border-indigo-200",
    bar: "bg-indigo-500",
  },
  "Follow-up": {
    bg: "bg-amber-50",
    text: "text-amber-800",
    border: "border-amber-200",
    bar: "bg-amber-500",
  },
  "Negotiation": {
    bg: "bg-purple-50",
    text: "text-purple-700",
    border: "border-purple-200",
    bar: "bg-purple-500",
  },
  "Won": {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    bar: "bg-emerald-500",
  },
  "Lost": {
    bg: "bg-slate-100",
    text: "text-slate-600",
    border: "border-slate-300",
    bar: "bg-slate-400",
  },
};

