"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, startTransition, type ReactNode } from "react";
import Box from "@mui/material/Box";
import { DataLoader } from "@/components/ui/DataLoader";
import { canAccessRoute, getDefaultRoute, isPublicRoute } from "@/lib/auth/access";
import { useAuth } from "@/providers/auth-provider";

export function RouteGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, isLoading, user } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || isLoading) return;

    let target: string | null = null;

    if (!isAuthenticated && !isPublicRoute(pathname)) {
      target = "/login";
    } else if (isAuthenticated && pathname === "/login") {
      target = user ? getDefaultRoute(user.role) : "/dashboard";
    } else if (isAuthenticated && user && !isPublicRoute(pathname) && !canAccessRoute(pathname, user.role)) {
      target = getDefaultRoute(user.role);
    }

    if (!target || target === pathname) return;

    const timeoutId = window.setTimeout(() => {
      startTransition(() => {
        router.replace(target);
      });
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [mounted, isLoading, isAuthenticated, pathname, user, router]);

  if (!mounted || isLoading) {
    return (
      <Box sx={{ display: "flex", minHeight: "100vh", alignItems: "center", justifyContent: "center" }}>
        <DataLoader centered size="lg" />
      </Box>
    );
  }

  if (!isAuthenticated && !isPublicRoute(pathname)) return null;
  if (isAuthenticated && pathname === "/login") return null;
  if (isAuthenticated && user && !isPublicRoute(pathname) && !canAccessRoute(pathname, user.role)) {
    return null;
  }

  return children;
}
