"use client";

import type { ReactNode } from "react";
import { CasesProvider } from "@/providers/cases-provider";

/** Loads cases + products only on routes that need shared case catalog data. */
export function CasesDataScope({ children }: { children: ReactNode }) {
  return <CasesProvider>{children}</CasesProvider>;
}
