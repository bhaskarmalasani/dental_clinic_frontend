"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import BarChartIcon from "@mui/icons-material/BarChart";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import CloseIcon from "@mui/icons-material/Close";
import DashboardIcon from "@mui/icons-material/Dashboard";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import FolderOpenIcon from "@mui/icons-material/FolderOpen";
import SettingsIcon from "@mui/icons-material/Settings";
import GroupIcon from "@mui/icons-material/Group";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import AttachMoneyIcon from "@mui/icons-material/AttachMoney";
import MedicalServicesIcon from "@mui/icons-material/MedicalServices";
import MenuIcon from "@mui/icons-material/Menu";
import { Suspense, useEffect, useState } from "react";
import Box from "@mui/material/Box";
import Collapse from "@mui/material/Collapse";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Typography from "@mui/material/Typography";
import { LabLogo } from "@/components/ui/LabLogo";
import { NAV_ITEMS, STATUS_LABELS, WORKFLOW_STAGES } from "@/config/constants";
import { getLabName } from "@/config/lab";
import { PRODUCTS_NAV_LINKS } from "@/config/products";
import { SIDEBAR_COLLAPSED_WIDTH, SIDEBAR_WIDTH } from "@/config/layout";
import { useAuth } from "@/providers/auth-provider";
import { useLabBranding } from "@/providers/lab-branding-provider";
import { useLabSettings } from "@/providers/lab-settings-provider";
import type { CaseStatus } from "@/types";
const ICONS: Record<string, React.ElementType> = {
  LayoutDashboard: DashboardIcon,
  FolderOpen: FolderOpenIcon,
  CalendarMonth: CalendarMonthIcon,
  BarChart3: BarChartIcon,
  MedicalServices: MedicalServicesIcon,
  Inventory: Inventory2Icon,
  Users: GroupIcon,
  Settings: SettingsIcon,
  AttachMoney: AttachMoneyIcon,
};

const CASES_STATUS_LINKS: { label: string; href: string; status: CaseStatus | "" }[] = [
  { label: "All", href: "/cases", status: "" },
  ...WORKFLOW_STAGES.map((status) => ({
    label: STATUS_LABELS[status],
    href: `/cases?status=${status}`,
    status,
  })),
];

const SCHEDULE_LINKS = [
  { label: "Day Calendar", href: "/schedule/day" },
  { label: "Capacity", href: "/schedule/capacity" },
  // { label: "Technician Schedule", href: "/schedule/technician" },
  { label: "Technician Availability", href: "/schedule/availability" },
  // { label: "Production", href: "/schedule/production" },
] as const;

function SidebarContent({
  onNavigate,
  onCollapse,
  collapsed = false,
}: {
  onNavigate?: () => void;
  onCollapse?: () => void;
  collapsed?: boolean;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { profile, loaded } = useLabSettings();
  const { labName: brandingName, logo: brandingLogo } = useLabBranding();
  const { user } = useAuth();
  // Prefer live settings when loaded; otherwise use cached branding to avoid static flash.
  const labName = (loaded ? profile.labName : brandingName).trim() || getLabName(user?.lab);
  const logo = profile.logo || brandingLogo;
  const items = NAV_ITEMS.filter((item) => user && item.roles.includes(user.role));
  const onCasesSection = pathname === "/cases" || pathname.startsWith("/cases/");
  const onScheduleSection = pathname === "/schedule" || pathname.startsWith("/schedule/");
  const onProductsSection = pathname === "/products" || pathname.startsWith("/products/");
  const activeStatus = searchParams.get("status") ?? "";
  const [casesOpen, setCasesOpen] = useState(onCasesSection);
  const [scheduleOpen, setScheduleOpen] = useState(onScheduleSection);
  const [productsOpen, setProductsOpen] = useState(onProductsSection);

  useEffect(() => {
    if (onCasesSection) setCasesOpen(true);
  }, [onCasesSection]);

  useEffect(() => {
    if (onScheduleSection) setScheduleOpen(true);
  }, [onScheduleSection]);

  useEffect(() => {
    if (onProductsSection) setProductsOpen(true);
  }, [onProductsSection]);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", bgcolor: "#0f172a", color: "#fff" }}>
      <Box
        sx={{
          display: "flex",
          flexShrink: 0,
          alignItems: "center",
          justifyContent: collapsed ? "center" : "flex-start",
          gap: 1.25,
          borderBottom: 1,
          borderColor: "#1e293b",
          px: collapsed ? 1 : 2,
          py: 1.75,
          minHeight: collapsed ? 56 : 72,
        }}
      >
        {collapsed ? (
          <LabLogo labName={labName} logo={logo} size={36} variant="mark" />
        ) : (
          <>
            <LabLogo
              labName={labName}
              logo={logo}
              size={44}
              variant="mark"
            />
            <Typography
              variant="body2"
              sx={{
                flex: 1,
                minWidth: 0,
                fontWeight: 600,
                lineHeight: 1.25,
                color: "#fff",
                fontSize: 13,
              }}
            >
              {labName}
            </Typography>
          </>
        )}
        {onCollapse && (
          <IconButton
            onClick={onCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            size="small"
            sx={{
              display: { xs: "none", lg: "inline-flex" },
              flexShrink: 0,
              color: "#94a3b8",
              "&:hover": { color: "#fff", bgcolor: "#1e293b" },
            }}
          >
            <MenuIcon sx={{ fontSize: 20 }} />
          </IconButton>
        )}
      </Box>

      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          scrollbarWidth: "none",
          msOverflowStyle: "none",
          "&::-webkit-scrollbar": { display: "none" },
        }}
      >
        <List sx={{ px: collapsed ? 1 : 1.5, py: 1.5 }}>
        {items.map((item) => {
          const Icon = ICONS[item.icon];
          const isCases = item.href === "/cases";
          const isSchedule = item.href === "/schedule";
          const isProducts = item.href === "/products";
          const active =
            pathname === item.href ||
            (isCases && onCasesSection) ||
            (isSchedule && onScheduleSection) ||
            (isProducts && onProductsSection) ||
            (item.href !== "/dashboard" && !isCases && !isSchedule && !isProducts && pathname.startsWith(item.href));

          if (collapsed) {
            return (
              <ListItemButton
                key={item.href}
                component={Link}
                href={item.href}
                onClick={onNavigate}
                aria-label={item.label}
                title={item.label}
                sx={{
                  borderRadius: 0,
                  mb: 0.5,
                  minHeight: 44,
                  justifyContent: "center",
                  px: 0,
                  color: active ? "#fff" : "#cbd5e1",
                  bgcolor: active ? "primary.main" : "transparent",
                  "&:hover": { bgcolor: active ? "primary.dark" : "#1e293b", color: "#fff" },
                }}
              >
                {Icon && (
                  <ListItemIcon sx={{ minWidth: 0, color: "inherit", justifyContent: "center" }}>
                    <Icon sx={{ fontSize: 20 }} />
                  </ListItemIcon>
                )}
              </ListItemButton>
            );
          }

          if (isCases) {
            return (
              <Box key={item.href}>
                <ListItemButton
                  onClick={() => setCasesOpen((open) => !open)}
                  sx={{
                    borderRadius: 0,
                    mb: 0.5,
                    color: active ? "#fff" : "#cbd5e1",
                    bgcolor: active ? "primary.main" : "transparent",
                    "&:hover": { bgcolor: active ? "primary.dark" : "#1e293b", color: "#fff" },
                  }}
                >
                  {Icon && (
                    <ListItemIcon sx={{ minWidth: 36, color: "inherit" }}>
                      <Icon sx={{ fontSize: 18 }} />
                    </ListItemIcon>
                  )}
                  <ListItemText
                    primary={item.label}
                    slotProps={{ primary: { sx: { fontSize: 14, fontWeight: 500 } } }}
                  />
                  {casesOpen ? (
                    <ExpandLessIcon sx={{ fontSize: 18, opacity: 0.85 }} />
                  ) : (
                    <ExpandMoreIcon sx={{ fontSize: 18, opacity: 0.85 }} />
                  )}
                </ListItemButton>
                <Collapse in={casesOpen} timeout="auto" unmountOnExit>
                  <List dense disablePadding sx={{ pl: 1.5, pb: 0.5 }}>
                    {CASES_STATUS_LINKS.map((sub) => {
                      const subActive =
                        onCasesSection &&
                        pathname === "/cases" &&
                        (sub.status === "" ? !activeStatus : activeStatus === sub.status);
                      return (
                        <ListItemButton
                          key={sub.href}
                          component={Link}
                          href={sub.href}
                          onClick={onNavigate}
                          sx={{
                            borderRadius: 0,
                            py: 0.75,
                            pl: 4.5,
                            mb: 0.25,
                            color: subActive ? "#fff" : "#94a3b8",
                            bgcolor: subActive ? "#1e293b" : "transparent",
                            "&:hover": { bgcolor: "#1e293b", color: "#fff" },
                          }}
                        >
                          <ListItemText
                            primary={sub.label}
                            slotProps={{ primary: { sx: { fontSize: 13, fontWeight: subActive ? 600 : 400 } } }}
                          />
                        </ListItemButton>
                      );
                    })}
                  </List>
                </Collapse>
              </Box>
            );
          }

          if (isSchedule) {
            return (
              <Box key={item.href}>
                <ListItemButton
                  onClick={() => setScheduleOpen((open) => !open)}
                  sx={{
                    borderRadius: 0,
                    mb: 0.5,
                    color: active ? "#fff" : "#cbd5e1",
                    bgcolor: active ? "primary.main" : "transparent",
                    "&:hover": { bgcolor: active ? "primary.dark" : "#1e293b", color: "#fff" },
                  }}
                >
                  {Icon && (
                    <ListItemIcon sx={{ minWidth: 36, color: "inherit" }}>
                      <Icon sx={{ fontSize: 18 }} />
                    </ListItemIcon>
                  )}
                  <ListItemText
                    primary={item.label}
                    slotProps={{ primary: { sx: { fontSize: 14, fontWeight: 500 } } }}
                  />
                  {scheduleOpen ? (
                    <ExpandLessIcon sx={{ fontSize: 18, opacity: 0.85 }} />
                  ) : (
                    <ExpandMoreIcon sx={{ fontSize: 18, opacity: 0.85 }} />
                  )}
                </ListItemButton>
                <Collapse in={scheduleOpen} timeout="auto" unmountOnExit>
                  <List dense disablePadding sx={{ pl: 1.5, pb: 0.5 }}>
                    {SCHEDULE_LINKS.map((sub) => {
                      const subActive = pathname === sub.href;
                      return (
                        <ListItemButton
                          key={sub.href}
                          component={Link}
                          href={sub.href}
                          onClick={onNavigate}
                          sx={{
                            borderRadius: 0,
                            py: 0.75,
                            pl: 4.5,
                            mb: 0.25,
                            color: subActive ? "#fff" : "#94a3b8",
                            bgcolor: subActive ? "#1e293b" : "transparent",
                            "&:hover": { bgcolor: "#1e293b", color: "#fff" },
                          }}
                        >
                          <ListItemText
                            primary={sub.label}
                            slotProps={{ primary: { sx: { fontSize: 13, fontWeight: subActive ? 600 : 400 } } }}
                          />
                        </ListItemButton>
                      );
                    })}
                  </List>
                </Collapse>
              </Box>
            );
          }

          if (isProducts) {
            return (
              <Box key={item.href}>
                <ListItemButton
                  onClick={() => setProductsOpen((open) => !open)}
                  sx={{
                    borderRadius: 0,
                    mb: 0.5,
                    color: active ? "#fff" : "#cbd5e1",
                    bgcolor: active ? "primary.main" : "transparent",
                    "&:hover": { bgcolor: active ? "primary.dark" : "#1e293b", color: "#fff" },
                  }}
                >
                  {Icon && (
                    <ListItemIcon sx={{ minWidth: 36, color: "inherit" }}>
                      <Icon sx={{ fontSize: 18 }} />
                    </ListItemIcon>
                  )}
                  <ListItemText
                    primary={item.label}
                    slotProps={{ primary: { sx: { fontSize: 14, fontWeight: 500 } } }}
                  />
                  {productsOpen ? (
                    <ExpandLessIcon sx={{ fontSize: 18, opacity: 0.85 }} />
                  ) : (
                    <ExpandMoreIcon sx={{ fontSize: 18, opacity: 0.85 }} />
                  )}
                </ListItemButton>
                <Collapse in={productsOpen} timeout="auto" unmountOnExit>
                  <List dense disablePadding sx={{ pl: 1.5, pb: 0.5 }}>
                    {PRODUCTS_NAV_LINKS.map((sub) => {
                      const subActive = pathname === sub.href;
                      return (
                        <ListItemButton
                          key={sub.href}
                          component={Link}
                          href={sub.href}
                          onClick={onNavigate}
                          sx={{
                            borderRadius: 0,
                            py: 0.75,
                            pl: 4.5,
                            mb: 0.25,
                            color: subActive ? "#fff" : "#94a3b8",
                            bgcolor: subActive ? "#1e293b" : "transparent",
                            "&:hover": { bgcolor: "#1e293b", color: "#fff" },
                          }}
                        >
                          <ListItemText
                            primary={sub.label}
                            slotProps={{ primary: { sx: { fontSize: 13, fontWeight: subActive ? 600 : 400 } } }}
                          />
                        </ListItemButton>
                      );
                    })}
                  </List>
                </Collapse>
              </Box>
            );
          }

          return (
            <ListItemButton
              key={item.href}
              component={Link}
              href={item.href}
              onClick={onNavigate}
              sx={{
                borderRadius: 0,
                mb: 0.5,
                color: active ? "#fff" : "#cbd5e1",
                bgcolor: active ? "primary.main" : "transparent",
                "&:hover": { bgcolor: active ? "primary.dark" : "#1e293b", color: "#fff" },
              }}
            >
              {Icon && (
                <ListItemIcon sx={{ minWidth: 36, color: "inherit" }}>
                  <Icon sx={{ fontSize: 18 }} />
                </ListItemIcon>
              )}
              <ListItemText primary={item.label} slotProps={{ primary: { sx: { fontSize: 14, fontWeight: 500 } } }} />
            </ListItemButton>
          );
        })}
        </List>
      </Box>
    </Box>
  );
}

function SidebarFallback() {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", bgcolor: "#0f172a" }} />
  );
}

export function Sidebar({
  mobileOpen = false,
  onMobileOpenChange,
  collapsed = false,
  onCollapsedChange,
}: {
  mobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
  collapsed?: boolean;
  onCollapsedChange?: () => void;
}) {
  const closeMobile = () => onMobileOpenChange?.(false);
  const drawerTransition = (theme: { transitions: { create: (props: string, options: object) => string; easing: { sharp: string }; duration: { enteringScreen: number; leavingScreen: number } } }) =>
    theme.transitions.create("width", {
      easing: theme.transitions.easing.sharp,
      duration: collapsed
        ? theme.transitions.duration.leavingScreen
        : theme.transitions.duration.enteringScreen,
    });

  return (
    <>
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={closeMobile}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: "block", lg: "none" },
          "& .MuiDrawer-paper": { width: SIDEBAR_WIDTH, boxSizing: "border-box" },
        }}
      >
        <Box sx={{ position: "absolute", top: 8, right: 8, zIndex: 1 }}>
          <IconButton onClick={closeMobile} sx={{ color: "#94a3b8" }}>
            <CloseIcon />
          </IconButton>
        </Box>
        <Suspense fallback={<SidebarFallback />}>
          <SidebarContent onNavigate={closeMobile} />
        </Suspense>
      </Drawer>

      <Drawer
        variant="permanent"
        open
        sx={{
          display: { xs: "none", lg: "block" },
          width: collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH,
          flexShrink: 0,
          transition: drawerTransition,
          "& .MuiDrawer-paper": {
            width: collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH,
            boxSizing: "border-box",
            border: "none",
            overflowX: "hidden",
            transition: drawerTransition,
          },
        }}
      >
        <Suspense fallback={<SidebarFallback />}>
          <SidebarContent collapsed={collapsed} onCollapse={onCollapsedChange} />
        </Suspense>
      </Drawer>
    </>
  );
}
