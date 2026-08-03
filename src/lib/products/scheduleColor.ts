export const DEFAULT_SCHEDULE_COLOR = "#94a3b8";

const NAME_COLOR_FALLBACKS: { match: RegExp; color: string }[] = [
  { match: /implant/i, color: "#db2777" },
  { match: /zirconia/i, color: "#ca8a04" },
  { match: /e-max|emax/i, color: "#2563eb" },
  { match: /gold/i, color: "#16a34a" },
];

export function normalizeScheduleColor(value: unknown): string {
  if (typeof value === "string" && /^#[0-9A-Fa-f]{6}$/.test(value.trim())) {
    return value.trim().toLowerCase();
  }
  return DEFAULT_SCHEDULE_COLOR;
}

export function fallbackScheduleColorFromName(productName: string): string {
  for (const { match, color } of NAME_COLOR_FALLBACKS) {
    if (match.test(productName)) return color;
  }
  return DEFAULT_SCHEDULE_COLOR;
}

export interface ScheduleColorStyles {
  bg: string;
  border: string;
  accent: string;
}

export function scheduleColorStyles(hex: string): ScheduleColorStyles {
  const color = normalizeScheduleColor(hex);
  return {
    bg: color,
    border: color,
    accent: color,
  };
}

/** Text color that contrasts with a solid schedule swatch / card background. */
export function scheduleTextOnColor(hex: string, alpha = 1): string {
  const color = normalizeScheduleColor(hex);
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const base = luminance > 0.62 ? "#0f172a" : "#ffffff";
  if (alpha >= 1) return base;
  if (base === "#ffffff") return `rgba(255, 255, 255, ${alpha})`;
  return `rgba(15, 23, 42, ${alpha})`;
}

export function resolveScheduleProduct(
  products: { id: string; name: string; scheduleColor?: string | null }[],
  productId?: string,
  productName?: string,
): { id: string; name: string; scheduleColor?: string | null } | { name: string; scheduleColor?: null } | undefined {
  if (productId) {
    const byId = products.find((p) => String(p.id) === String(productId));
    if (byId) return byId;
  }
  if (productName) {
    const normalized = productName.trim().toLowerCase();
    const byName = products.find((p) => p.name.trim().toLowerCase() === normalized);
    if (byName) return byName;
  }
  if (productName) return { name: productName, scheduleColor: null };
  return undefined;
}

export function getProductScheduleColors(product?: {
  scheduleColor?: string | null;
  name?: string;
}): ScheduleColorStyles {
  if (product?.scheduleColor) {
    return scheduleColorStyles(product.scheduleColor);
  }
  return scheduleColorStyles(fallbackScheduleColorFromName(product?.name ?? ""));
}

/** Solid hex for swatches (color picker, table column) — not the faded schedule card tint. */
export function getProductScheduleHex(product?: {
  scheduleColor?: string | null;
  name?: string;
}): string {
  return getProductScheduleColors(product).accent;
}
