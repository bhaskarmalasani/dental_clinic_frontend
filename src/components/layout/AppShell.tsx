"use client";

import { useCallback, useEffect, useState } from "react";
import { AppHeader } from "@/components/layout/AppHeader";
import { Sidebar } from "@/components/layout/Sidebar";
import { SIDEBAR_COLLAPSED_STORAGE_KEY } from "@/config/layout";
import { LabSettingsProvider } from "@/providers/lab-settings-provider";
import { UserAccountProvider } from "@/providers/user-account-provider";
import Box from "@mui/material/Box";

function AppShellLayout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY);
    if (stored === "true") setSidebarCollapsed(true);
  }, []);

  const toggleSidebarCollapsed = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(next));
      return next;
    });
  }, []);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100vh", bgcolor: "background.default" }}>
      <AppHeader onMenuClick={() => setMobileOpen(true)} />
      <Box sx={{ display: "flex", flex: 1, minHeight: 0 }}>
        <Sidebar
          mobileOpen={mobileOpen}
          onMobileOpenChange={setMobileOpen}
          collapsed={sidebarCollapsed}
          onCollapsedChange={toggleSidebarCollapsed}
        />
        <Box component="main" sx={{ flex: 1, minHeight: 0, overflow: "auto" }}>
          <Box sx={{ mx: "auto", width: "100%", maxWidth: "xl", px: { xs: 1.5, sm: 2 }, py: { xs: 1.5, sm: 2 } }}>
            {children}
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <LabSettingsProvider>
      <UserAccountProvider>
        <AppShellLayout>{children}</AppShellLayout>
      </UserAccountProvider>
    </LabSettingsProvider>
  );
}
