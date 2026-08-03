"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { RouteGuard } from "@/components/auth/RouteGuard";
import { AppShell } from "@/components/layout/AppShell";
import { isPublicRoute } from "@/lib/auth/access";

export function ShellGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const publicRoute = isPublicRoute(pathname);

  return (
    <RouteGuard>
      {publicRoute ? children : <AppShell>{children}</AppShell>}
    </RouteGuard>
  );
}
