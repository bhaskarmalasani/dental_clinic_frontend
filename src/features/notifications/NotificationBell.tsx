"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SvgIconComponent } from "@mui/icons-material";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import NoteAddOutlinedIcon from "@mui/icons-material/NoteAddOutlined";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import OpenInNewOutlinedIcon from "@mui/icons-material/OpenInNewOutlined";
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import Badge from "@mui/material/Badge";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { DataLoader } from "@/components/ui/DataLoader";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Popover from "@mui/material/Popover";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import {
  formatNotificationRelative,
  getNotificationDisplay,
  NOTIFICATION_READ_STATUS,
  NOTIFICATION_TYPE_THEME,
} from "@/features/notifications/notificationUtils";
import { useAuth } from "@/providers/auth-provider";
import {
  useGetUnreadNotificationCountQuery,
  useListNotificationsQuery,
} from "@/store/api/notificationsApi";
import type { AppNotification, NotificationType } from "@/types";

const PREVIEW_LIMIT = 8;

const NOTIFICATION_TYPE_ICONS: Record<NotificationType, SvgIconComponent> = {
  case_created: NoteAddOutlinedIcon,
  case_due_soon: ScheduleOutlinedIcon,
  case_overdue: WarningAmberIcon,
  case_ready_for_dispatch: LocalShippingOutlinedIcon,
  components_order_reminder: ShoppingCartOutlinedIcon,
  component_eta_reminder: EventOutlinedIcon,
};

function NotificationPreviewItem({
  notification,
  onSelect,
  onViewCase,
}: {
  notification: AppNotification;
  onSelect: () => void;
  onViewCase: (notification: AppNotification) => void;
}) {
  const unread = !notification.readAt;
  const typeTheme = NOTIFICATION_TYPE_THEME[notification.type];
  const TypeIcon = NOTIFICATION_TYPE_ICONS[notification.type];
  const display = getNotificationDisplay(notification);
  const unreadTheme = NOTIFICATION_READ_STATUS.unread;
  const timeAgo = formatNotificationRelative(notification.createdAt);

  return (
    <Box
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      sx={{
        display: "flex",
        alignItems: "flex-start",
        gap: 0.75,
        width: "100%",
        px: 1,
        py: 0.75,
        border: 0,
        borderBottom: "1px solid",
        borderColor: "divider",
        bgcolor: unread ? alpha(unreadTheme.bg, 0.6) : "transparent",
        cursor: "pointer",
        textAlign: "left",
        font: "inherit",
        color: "inherit",
        transition: "background-color 0.15s ease",
        "&:hover": { bgcolor: unread ? unreadTheme.hoverBg : "action.hover" },
        "&:last-of-type": { borderBottom: 0 },
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 26,
          height: 26,
          borderRadius: 1,
          bgcolor: typeTheme.iconBg,
          color: typeTheme.accent,
          flexShrink: 0,
        }}
      >
        <TypeIcon sx={{ fontSize: 14 }} />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", mb: 0.25 }}>
          <Typography
            variant="body2"
            sx={{
              fontWeight: unread ? 700 : 500,
              lineHeight: 1.25,
              fontSize: "0.8125rem",
              flex: 1,
              minWidth: 0,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {display.headline}
          </Typography>
          {unread && (
            <Box
              sx={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                bgcolor: unreadTheme.accent,
                flexShrink: 0,
              }}
            />
          )}
        </Stack>
        <Stack spacing={0.1}>
          {display.lines.map((line) => (
            <Typography
              key={line}
              variant="caption"
              color="text.secondary"
              sx={{
                display: "block",
                lineHeight: 1.3,
                fontSize: "0.75rem",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {line}
            </Typography>
          ))}
        </Stack>
        <Box
          component="button"
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onViewCase(notification);
          }}
          sx={{
            display: "inline-flex",
            alignItems: "center",
            gap: 0.35,
            mt: 0.35,
            p: 0,
            border: 0,
            bgcolor: "transparent",
            cursor: "pointer",
            color: "primary.main",
            font: "inherit",
            fontSize: "0.7rem",
            fontWeight: 500,
            "&:hover": { textDecoration: "underline" },
          }}
        >
          View case
          <OpenInNewOutlinedIcon sx={{ fontSize: 11 }} />
        </Box>
      </Box>
      <Stack spacing={0.2} sx={{ alignItems: "flex-end", flexShrink: 0, minWidth: 64 }}>
        {display.caseRef && (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ whiteSpace: "nowrap", fontSize: "0.65rem", fontWeight: 600, lineHeight: 1.2 }}
          >
            {display.caseRef}
          </Typography>
        )}
        <Typography variant="caption" color="text.disabled" sx={{ fontSize: "0.625rem", whiteSpace: "nowrap", lineHeight: 1.2 }}>
          {timeAgo}
        </Typography>
      </Stack>
    </Box>
  );
}

export function NotificationBell() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const { data: countData } = useGetUnreadNotificationCountQuery(undefined, {
    pollingInterval: 60_000,
    skip: !isAuthenticated,
  });

  const { data, isLoading, isFetching } = useListNotificationsQuery(
    { limit: PREVIEW_LIMIT, unreadOnly: true },
    { skip: !isAuthenticated || !open },
  );

  const unreadCount = countData?.count ?? 0;
  const notifications = data?.notifications ?? [];

  const handleOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const openNotifications = () => {
    handleClose();
    router.push("/notifications");
  };

  const openCase = (notification: AppNotification) => {
    handleClose();
    router.push(`/cases/${notification.caseId}`);
  };

  const showAll = () => {
    openNotifications();
  };

  return (
    <>
      <IconButton
        onClick={handleOpen}
        aria-label="Notifications"
        aria-controls={open ? "notification-menu" : undefined}
        aria-haspopup="true"
        aria-expanded={open ? "true" : undefined}
        sx={{ color: "text.primary" }}
      >
        <Badge badgeContent={unreadCount} color="error" max={99}>
          <NotificationsNoneOutlinedIcon />
        </Badge>
      </IconButton>

      <Popover
        id="notification-menu"
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
        transformOrigin={{ horizontal: "right", vertical: "top" }}
        slotProps={{
          paper: {
            elevation: 3,
            sx: {
              width: { xs: "min(100vw - 24px, 360px)", sm: 360 },
              mt: 0.75,
              overflow: "hidden",
            },
          },
        }}
      >
        <Stack
          direction="row"
          spacing={1}
          sx={{
            alignItems: "center",
            justifyContent: "space-between",
            px: 1.25,
            py: 0.75,
          }}
        >
          <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: "0.8125rem" }}>
            New notifications
          </Typography>
          {unreadCount > 0 && (
            <Typography variant="caption" color="error.main" sx={{ fontWeight: 600 }}>
              {unreadCount} unread
            </Typography>
          )}
        </Stack>

        <Divider />

        <Box sx={{ maxHeight: 360, overflowY: "auto" }}>
          {isLoading || (isFetching && notifications.length === 0) ? (
            <DataLoader centered size="sm" />
          ) : notifications.length === 0 ? (
            <Stack sx={{ py: 4, px: 2, alignItems: "center", gap: 0.75 }}>
              <NotificationsNoneOutlinedIcon sx={{ color: "text.disabled", fontSize: 32 }} />
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center" }}>
                No new notifications.
              </Typography>
            </Stack>
          ) : (
            notifications.map((notification) => (
              <NotificationPreviewItem
                key={notification.id}
                notification={notification}
                onSelect={openNotifications}
                onViewCase={openCase}
              />
            ))
          )}
        </Box>

        <Divider />

        <Box sx={{ p: 0.75 }}>
          <Button fullWidth size="small" onClick={showAll} sx={{ fontWeight: 600, fontSize: "0.75rem", py: 0.5 }}>
            Show more
          </Button>
        </Box>
      </Popover>
    </>
  );
}
