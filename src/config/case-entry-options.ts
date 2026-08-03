export const SHADE_OPTION_GROUPS = [
  ["A1", "A2", "A3", "A3.5", "A4"],
  ["B1", "B2", "B3", "B4"],
  ["C1", "C2", "C3", "C4"],
  ["D2", "D3", "D4"],
] as const;

export const IMPRESSION_OPTIONS = [
  { value: "digital", label: "Digital" },
  { value: "analog", label: "Analog" },
] as const;

export const REDO_OPTIONS = [
  { value: "no", label: "No" },
  { value: "modification", label: "Yes - Modification" },
  { value: "shade_change", label: "Yes - Shade change" },
  { value: "complete_remake", label: "Yes - Complete remake" },
] as const;

export const YES_NO_OPTIONS = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
] as const;

export const COMPONENTS_ORDERED_OPTIONS = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
] as const;