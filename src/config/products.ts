import type { ProductStepHours } from "@/config/workflow";

export type ProductCategory = "crowns" | "bridges" | "implants" | "full_arch" | "other";

export const PRODUCT_CATEGORY_LABELS: Record<ProductCategory, string> = {
  crowns: "Crowns",
  bridges: "Bridges",
  implants: "Implants",
  full_arch: "Full Arch",
  other: "Other",
};

export const PRODUCTS_NAV_LINKS = [
  { label: "Products", href: "/products" },
  { label: "Categories", href: "/products/categories" },
] as const;

export interface ProductCategoryItem {
  id: string;
  name: string;
  image?: string;
}

export interface ProductHours {
  modelHours: number;
  designHours: number;
  manufacturingHours: number;
  ceramicHours: number;
  qualityCheckHours: number;
}

export interface ProductStepDays {
  modelToDesignDays: number;
  designToManufacturingDays: number;
  manufacturingToCeramicDays: number;
  ceramicToQcDays: number;
  qcToDeliveryDays: number;
}

export interface Product extends ProductHours, ProductStepDays {
  id: string;
  name: string;
  category: string;
  categoryName?: string;
  price: number;
  ceramicPerUnit: boolean;
  scheduleColor?: string | null;
}

export function calcProductHours(product: Product, units: number): ProductStepHours {
  const u = Math.max(units, 1);
  return {
    modelHours: product.modelHours * u,
    designHours: product.designHours * u,
    millingHours: product.manufacturingHours * u,
    ceramicHours: product.ceramicHours * u,
    qcHours: product.qualityCheckHours * u,
  };
}

/** @deprecated Use calcProductHours — kept for schedule code expecting design/ceramic split. */
export function calcLegacyDeptHours(product: Product, units: number) {
  const h = calcProductHours(product, units);
  return { designHours: h.designHours + h.millingHours, ceramicHours: h.ceramicHours + h.qcHours };
}

export const PRODUCT_STEP_COLUMNS: { key: keyof ProductHours; label: string }[] = [
  { key: "modelHours", label: "Model (h)" },
  { key: "designHours", label: "Design (h)" },
  { key: "manufacturingHours", label: "Manufacturing (h)" },
  { key: "ceramicHours", label: "Ceramic (h)" },
  { key: "qualityCheckHours", label: "Quality Check (h)" },
];

export const PRODUCT_STEP_DAY_COLUMNS: { key: keyof ProductStepDays; label: string }[] = [
  { key: "modelToDesignDays", label: "Model → Design (days)" },
  { key: "designToManufacturingDays", label: "Design → Manufacturing (days)" },
  { key: "manufacturingToCeramicDays", label: "Manufacturing → Ceramic (days)" },
  { key: "ceramicToQcDays", label: "Ceramic → Quality Check (days)" },
  { key: "qcToDeliveryDays", label: "Quality Check → Delivery (days)" },
];

export const EMPTY_PRODUCT_STEP_DAYS: ProductStepDays = {
  modelToDesignDays: 0,
  designToManufacturingDays: 0,
  manufacturingToCeramicDays: 0,
  ceramicToQcDays: 0,
  qcToDeliveryDays: 0,
};

export function normalizeProductStepDays(product: Partial<ProductStepDays>): ProductStepDays {
  const day = (value: unknown, fallback = 1) => {
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  };
  return {
    modelToDesignDays: day(product.modelToDesignDays),
    designToManufacturingDays: day(product.designToManufacturingDays),
    manufacturingToCeramicDays: day(product.manufacturingToCeramicDays),
    ceramicToQcDays: day(product.ceramicToQcDays),
    qcToDeliveryDays: day(product.qcToDeliveryDays),
  };
}
