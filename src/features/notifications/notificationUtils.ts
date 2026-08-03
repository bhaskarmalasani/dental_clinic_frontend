import type { AppNotification, NotificationType } from "@/types";

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  case_created: "New case",
  case_due_soon: "Due soon",
  case_overdue: "Overdue",
  case_ready_for_dispatch: "Ready to dispatch",
  components_order_reminder: "Order components",
  component_eta_reminder: "Component delivery",
};

export interface NotificationTypeTheme {
  accent: string;
  iconBg: string;
  chipBg: string;
  chipColor: string;
}

export const NOTIFICATION_TYPE_THEME: Record<NotificationType, NotificationTypeTheme> = {
  case_created: {
    accent: "#0d9488",
    iconBg: "#ccfbf1",
    chipBg: "#f0fdfa",
    chipColor: "#0f766e",
  },
  case_due_soon: {
    accent: "#d97706",
    iconBg: "#ffedd5",
    chipBg: "#fffbeb",
    chipColor: "#b45309",
  },
  case_overdue: {
    accent: "#dc2626",
    iconBg: "#fee2e2",
    chipBg: "#fef2f2",
    chipColor: "#b91c1c",
  },
  case_ready_for_dispatch: {
    accent: "#2563eb",
    iconBg: "#dbeafe",
    chipBg: "#eff6ff",
    chipColor: "#1d4ed8",
  },
  components_order_reminder: {
    accent: "#7c3aed",
    iconBg: "#ede9fe",
    chipBg: "#f5f3ff",
    chipColor: "#6d28d9",
  },
  component_eta_reminder: {
    accent: "#0891b2",
    iconBg: "#cffafe",
    chipBg: "#ecfeff",
    chipColor: "#0e7490",
  },
};

export const NOTIFICATION_READ_STATUS = {
  unread: {
    accent: "#dc2626",
    bg: "#fef2f2",
    hoverBg: "#fee2e2",
    chipBg: "#fee2e2",
    chipColor: "#b91c1c",
    label: "Unread",
  },
  read: {
    accent: "#16a34a",
    bg: "#f0fdf4",
    hoverBg: "#dcfce7",
    chipBg: "#dcfce7",
    chipColor: "#15803d",
    label: "Read",
  },
} as const;

export interface NotificationDisplay {
  headline: string;
  caseRef: string;
  lines: string[];
}

function formatDueDate(dateStr?: string): string {
  if (!dateStr) return "";
  const d = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-NZ", { day: "numeric", month: "short", year: "numeric" });
}

function formatDentistLabel(name?: string): string {
  const trimmed = name?.trim() ?? "";
  if (!trimmed) return "";
  return /^dr\.?\s/i.test(trimmed) ? trimmed : `Dr ${trimmed}`;
}

export function componentEtaHeadline(): string {
  return "Component expected";
}

function formatCaseRef(caseNumber?: string, caseId?: string): string {
  const num = caseNumber?.trim();
  if (num) return `Case #${num}`;
  if (caseId) return `Case ID ${caseId}`;
  return "";
}

function caseLines(m: NonNullable<AppNotification["metadata"]>): string[] {
  const lines: string[] = [];
  const patient = m.patientName?.trim();
  const dentist = formatDentistLabel(m.dentistName);
  const due = formatDueDate(m.dueDate);

  const who: string[] = [];
  if (patient) who.push(`Patient ${patient}`);
  if (dentist) who.push(dentist);
  if (who.length) lines.push(who.join(" · "));

  if (due) lines.push(`Due ${due}`);

  return lines;
}

export function getNotificationDisplay(notification: AppNotification): NotificationDisplay {
  const m = notification.metadata ?? {};
  const eta = formatDueDate(m.orderEta);
  const component = m.componentName?.trim() || "Component";
  const caseRef = formatCaseRef(m.caseNumber, notification.caseId);

  switch (notification.type) {
    case "case_created":
      return { headline: "New case created", caseRef, lines: caseLines(m) };
    case "case_due_soon":
      return { headline: "Due in 2 days", caseRef, lines: caseLines(m) };
    case "case_overdue":
      return { headline: "Case overdue", caseRef, lines: caseLines(m) };
    case "case_ready_for_dispatch":
      return { headline: "Ready for dispatch", caseRef, lines: caseLines(m) };
    case "components_order_reminder":
      return { headline: "Components not ordered", caseRef, lines: caseLines(m) };
    case "component_eta_reminder": {
      const lines: string[] = [];
      const patient = m.patientName?.trim();
      const dentist = formatDentistLabel(m.dentistName);
      const who: string[] = [];
      if (patient) who.push(`Patient ${patient}`);
      if (dentist) who.push(dentist);
      if (who.length) lines.push(who.join(" · "));
      lines.push(`Component ${component}`);
      if (eta) lines.push(`Expected ${eta}`);
      return { headline: componentEtaHeadline(), caseRef, lines };
    }
    default: {
      const lines: string[] = [];
      if (notification.message) lines.push(notification.message);
      return {
        headline: notification.title,
        caseRef,
        lines,
      };
    }
  }
}

export function formatNotificationWhen(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-NZ", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatNotificationRelative(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";

  const now = Date.now();
  const diffMs = now - d.getTime();
  const diffMins = Math.floor(diffMs / 60_000);
  const diffHours = Math.floor(diffMs / 3_600_000);
  const diffDays = Math.floor(diffMs / 86_400_000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatNotificationWhen(iso);
}
