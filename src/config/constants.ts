import type { SxProps, Theme } from "@mui/material/styles";
import type { CaseStatus, Priority, UserRole } from "@/types";

/** Case workflow statuses in production order. */
export const WORKFLOW_STAGES: CaseStatus[] = [
  "not_started",
  "in_progress_model",
  "in_progress_design",
  "in_progress_manufacturing",
  "in_progress_ceramics",
  "in_process_quality_check",
  "ready_for_dispatch",
  "completed",
];

/** User-facing case status labels (lab workflow). */
export const STATUS_LABELS: Record<CaseStatus, string> = {
  not_started: "Not Started",
  in_progress_model: "In Progress - Model",
  in_progress_design: "In Progress - Design",
  in_progress_manufacturing: "In Progress - Manufacturing",
  in_progress_ceramics: "In Progress - Ceramics",
  in_process_quality_check: "In Process - Quality Check",
  ready_for_dispatch: "Ready for Dispatch",
  completed: "Completed",
};

const LEGACY_CASE_STATUS_MAP: Record<string, CaseStatus> = {
  order_received: "not_started",
  design: "in_progress_design",
  sintering: "in_progress_ceramics",
  quality_control: "in_process_quality_check",
};

/** Friendly label for a case workflow status (use everywhere in the UI). */
export function getCaseStatusLabel(status: CaseStatus): string {
  return STATUS_LABELS[status];
}

/** Accept current or legacy status slugs from URLs and stored data. */
export function normalizeCaseStatus(value: string | null | undefined): CaseStatus | "" {
  if (!value) return "";
  if (WORKFLOW_STAGES.includes(value as CaseStatus)) return value as CaseStatus;
  return LEGACY_CASE_STATUS_MAP[value] ?? "";
}

export const STATUS_COLORS: Record<CaseStatus, SxProps<Theme>> = {
  not_started: { bgcolor: "#f1f5f9", color: "#475569" },
  in_progress_model: { bgcolor: "#dbeafe", color: "#1d4ed8" },
  in_progress_design: { bgcolor: "#f3e8ff", color: "#7e22ce" },
  in_progress_manufacturing: { bgcolor: "#ffe4e6", color: "#be123c" },
  in_progress_ceramics: { bgcolor: "#ccfbf1", color: "#0f766e" },
  in_process_quality_check: { bgcolor: "#fae8ff", color: "#a21caf" },
  ready_for_dispatch: { bgcolor: "#d1fae5", color: "#047857" },
  completed: { bgcolor: "#e2e8f0", color: "#334155" },
};

export const PRIORITY_LABELS = {
  standard: "Standard",
  urgent: "Urgent",
  rush: "Rush",
  vip: "VIP",
  same_day: "Same Day",
} as const;

/** Single source for case form + list filters — keep in sync with PRIORITY_LABELS. */
export const PRIORITY_OPTIONS: { value: Priority; label: string }[] = (
  Object.entries(PRIORITY_LABELS) as [Priority, string][]
).map(([value, label]) => ({ value, label }));

export const PRIORITY_COLORS: Record<keyof typeof PRIORITY_LABELS, SxProps<Theme>> = {
  standard: { bgcolor: "grey.100", color: "grey.700" },
  urgent: { bgcolor: "#fef3c7", color: "#92400e" },
  rush: { bgcolor: "#fee2e2", color: "#991b1b" },
  vip: { bgcolor: "#f3e8ff", color: "#6b21a8" },
  same_day: { bgcolor: "#ffe4e6", color: "#881337" },
};

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  manager: "Manager",
  technician: "Technician",
};

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: "LayoutDashboard", roles: ["admin"] as UserRole[] },
  { href: "/cases", label: "Cases", icon: "FolderOpen", roles: ["admin", "manager", "technician"] as UserRole[] },
  { href: "/workload", label: "Workload", icon: "BarChart3", roles: ["admin", "manager", "technician"] as UserRole[] },
  { href: "/schedule", label: "Schedule", icon: "CalendarMonth", roles: ["admin", "manager", "technician"] as UserRole[] },
  { href: "/revenue", label: "Revenue", icon: "AttachMoney", roles: ["admin"] as UserRole[] },
  { href: "/dentists", label: "Dentists", icon: "MedicalServices", roles: ["admin", "manager"] as UserRole[] },
  { href: "/products", label: "Products", icon: "Inventory", roles: ["admin", "manager"] as UserRole[] },
  { href: "/users", label: "User Management", icon: "Users", roles: ["admin", "manager"] as UserRole[] },
  { href: "/settings", label: "Settings", icon: "Settings", roles: ["admin", "manager"] as UserRole[] },
];
