export const SIDEBAR_WIDTH = 260;
export const SIDEBAR_COLLAPSED_WIDTH = 72;

export const SIDEBAR_COLLAPSED_STORAGE_KEY = "wms-sidebar-collapsed";

export const SIDE_PANEL_WIDTHS = {
  xs: 420,
  sm: 520,
  md: 720,
  lg: 1100,
} as const;

export type SidePanelWidth = keyof typeof SIDE_PANEL_WIDTHS | "full";

/** Right-attached drawer chrome — matches reference side-modal design */
export const SIDE_PANEL_THEME = {
  shell: "#2e2a45",
  shellMuted: "rgba(255, 255, 255, 0.65)",
  shellBorder: "rgba(255, 255, 255, 0.1)",
  title: "#ffffff",
  body: "#ffffff",
  backdrop: "rgba(15, 23, 42, 0.55)",
} as const;
