"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SvgIconComponent } from "@mui/icons-material";
import DoneAllOutlinedIcon from "@mui/icons-material/DoneAllOutlined";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import NoteAddOutlinedIcon from "@mui/icons-material/NoteAddOutlined";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import OpenInNewOutlinedIcon from "@mui/icons-material/OpenInNewOutlined";
import ScheduleOutlinedIcon from "@mui/icons-material/ScheduleOutlined";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import { DataLoader } from "@/components/ui/DataLoader";
import Divider from "@mui/material/Divider";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import { PageFilterBar, PageFilterSelect, pageFilterCompactFieldSx } from "@/components/layout/PageFilterBar";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { TablePaginationBar } from "@/components/ui/TablePaginationBar";
import {
  formatNotificationRelative,
  getNotificationDisplay,
  NOTIFICATION_TYPE_LABELS,
  NOTIFICATION_TYPE_THEME,
  NOTIFICATION_READ_STATUS,
} from "@/features/notifications/notificationUtils";
import { usePagination } from "@/hooks/usePagination";
import { useAuth } from "@/providers/auth-provider";
import {
  useGetUnreadNotificationCountQuery,
  useListNotificationsQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useMarkNotificationUnreadMutation,
} from "@/store/api/notificationsApi";
import type { AppNotification, NotificationType } from "@/types";

type FilterMode = "all" | "unread" | "read";

const NOTIFICATION_TYPE_ICONS: Record<NotificationType, SvgIconComponent> = {
  case_created: NoteAddOutlinedIcon,
  case_due_soon: ScheduleOutlinedIcon,
  case_overdue: WarningAmberIcon,
  case_ready_for_dispatch: LocalShippingOutlinedIcon,
  components_order_reminder: ShoppingCartOutlinedIcon,
  component_eta_reminder: EventOutlinedIcon,
};

function NotificationItem({
  notification,
  onOpen,
  onMarkRead,
  onMarkUnread,
}: {
  notification: AppNotification;
  onOpen: (notification: AppNotification) => void;
  onMarkRead: (notification: AppNotification) => void;
  onMarkUnread: (notification: AppNotification) => void;
}) {
  const unread = !notification.readAt;
  const typeTheme = NOTIFICATION_TYPE_THEME[notification.type];
  const TypeIcon = NOTIFICATION_TYPE_ICONS[notification.type];
  const display = getNotificationDisplay(notification);
  const timeAgo = formatNotificationRelative(notification.createdAt);

  const readTheme = NOTIFICATION_READ_STATUS.read;
  const unreadTheme = NOTIFICATION_READ_STATUS.unread;

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "stretch",
        gap: 1,
        mx: { xs: 0.75, sm: 1 },
        my: 0.875,
        px: 1,
        py: 1,
        borderRadius: 1.5,
        border: "1px solid",
        borderColor: unread ? alpha(unreadTheme.accent, 0.2) : alpha(readTheme.accent, 0.15),
        borderLeftWidth: 2,
        borderLeftColor: unread ? unreadTheme.accent : readTheme.accent,
        bgcolor: unread ? alpha(unreadTheme.bg, 0.9) : alpha(readTheme.bg, 0.7),
        transition: "border-color 0.15s ease, background-color 0.15s ease",
        "&:hover": { bgcolor: unread ? unreadTheme.hoverBg : readTheme.hoverBg },
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 28,
          height: 28,
          borderRadius: 1,
          bgcolor: typeTheme.iconBg,
          color: typeTheme.accent,
          flexShrink: 0,
        }}
      >
        <TypeIcon sx={{ fontSize: 15 }} />
      </Box>

      <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <Stack
          direction="row"
          spacing={0.5}
          sx={{ alignItems: "center", mb: 0.35, flexWrap: "wrap", gap: 0.5 }}
        >
          <Typography
            variant="body2"
            sx={{
              fontWeight: unread ? 700 : 600,
              color: "text.primary",
              lineHeight: 1.25,
              fontSize: "0.8125rem",
            }}
          >
            {display.headline}
          </Typography>
          <Chip
            label={NOTIFICATION_TYPE_LABELS[notification.type]}
            size="small"
            sx={{
              height: 18,
              fontSize: "0.6rem",
              fontWeight: 600,
              bgcolor: typeTheme.chipBg,
              color: typeTheme.chipColor,
              border: `1px solid ${alpha(typeTheme.accent, 0.15)}`,
              "& .MuiChip-label": { px: 0.75 },
            }}
          />
        </Stack>

        <Stack spacing={0.2} sx={{ mb: 0.35 }}>
          {display.lines.map((line) => (
            <Typography
              key={line}
              variant="caption"
              color="text.secondary"
              sx={{
                lineHeight: 1.35,
                fontSize: "0.75rem",
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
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
            onOpen(notification);
          }}
          sx={{
            display: "inline-flex",
            alignItems: "center",
            gap: 0.35,
            mt: "auto",
            p: 0,
            border: 0,
            bgcolor: "transparent",
            cursor: "pointer",
            color: "primary.main",
            font: "inherit",
            fontSize: "0.75rem",
            fontWeight: 500,
            alignSelf: "flex-start",
            "&:hover": { textDecoration: "underline" },
          }}
        >
          View case
          <OpenInNewOutlinedIcon sx={{ fontSize: 12 }} />
        </Box>
      </Box>

      <Stack
        spacing={0.25}
        sx={{
          alignItems: "flex-end",
          justifyContent: "space-between",
          alignSelf: "stretch",
          flexShrink: 0,
          minWidth: 72,
        }}
      >
        <Stack spacing={0.25} sx={{ alignItems: "flex-end" }}>
          {display.caseRef && (
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ whiteSpace: "nowrap", fontSize: "0.65rem", fontWeight: 600, lineHeight: 1.2 }}
            >
              {display.caseRef}
            </Typography>
          )}
          <Typography
            variant="caption"
            color="text.disabled"
            sx={{ whiteSpace: "nowrap", fontSize: "0.625rem", lineHeight: 1.2 }}
          >
            {timeAgo}
          </Typography>
        </Stack>
        {unread ? (
          <Button
            size="small"
            variant="outlined"
            startIcon={<DoneAllOutlinedIcon sx={{ fontSize: 12 }} />}
            onClick={() => onMarkRead(notification)}
            sx={{
              minWidth: 0,
              px: 0.75,
              py: 0.125,
              fontSize: "0.65rem",
              lineHeight: 1.3,
              whiteSpace: "nowrap",
              borderColor: readTheme.accent,
              color: readTheme.chipColor,
              bgcolor: readTheme.chipBg,
              "& .MuiButton-startIcon": { mr: 0.35 },
              "&:hover": {
                borderColor: readTheme.accent,
                bgcolor: readTheme.hoverBg,
              },
            }}
          >
            Mark read
          </Button>
        ) : (
          <Button
            size="small"
            variant="outlined"
            onClick={() => onMarkUnread(notification)}
            sx={{
              minWidth: 0,
              px: 0.75,
              py: 0.125,
              fontSize: "0.65rem",
              lineHeight: 1.3,
              whiteSpace: "nowrap",
              borderColor: unreadTheme.accent,
              color: unreadTheme.chipColor,
              bgcolor: unreadTheme.chipBg,
              "&:hover": {
                borderColor: unreadTheme.accent,
                bgcolor: unreadTheme.hoverBg,
              },
            }}
          >
            Mark unread
          </Button>
        )}
      </Stack>
    </Box>
  );
}

export function NotificationsPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [filter, setFilter] = useState<FilterMode>("all");

  const { data: countData } = useGetUnreadNotificationCountQuery(undefined, { skip: !isAuthenticated });
  const unreadCount = countData?.count ?? 0;

  const { data, isLoading, isFetching, isError, error } = useListNotificationsQuery(
    {
      limit: 100,
      unreadOnly: filter === "unread",
      readOnly: filter === "read",
    },
    { skip: !isAuthenticated },
  );

  const [markRead] = useMarkNotificationReadMutation();
  const [markUnread] = useMarkNotificationUnreadMutation();
  const [markAllRead, { isLoading: markingAll }] = useMarkAllNotificationsReadMutation();

  const notifications = data?.notifications ?? [];
  const { paginatedItems, page, rowsPerPage, total, setPage, setRowsPerPage, rowsPerPageOptions } =
    usePagination(notifications, 10);

  const openCase = (notification: AppNotification) => {
    router.push(`/cases/${notification.caseId}`);
  };

  const markAsRead = async (notification: AppNotification) => {
    try {
      await markRead(notification.id).unwrap();
    } catch {
      /* ignore */
    }
  };

  const markAsUnread = async (notification: AppNotification) => {
    try {
      await markUnread(notification.id).unwrap();
    } catch {
      /* ignore */
    }
  };

  const emptyMessage =
    filter === "unread"
      ? "No unread notifications."
      : filter === "read"
        ? "No read notifications."
        : "No notifications yet.";

  return (
    <>
      <PageHeader
        title="Notifications"
        loading={isFetching && !isLoading}
        action={
          unreadCount > 0 ? (
            <Button
              variant="contained"
              size="small"
              onClick={() => void markAllRead()}
              disabled={markingAll}
              sx={{
                bgcolor: NOTIFICATION_READ_STATUS.read.accent,
                "&:hover": { bgcolor: "#15803d" },
              }}
            >
              {markingAll ? "Updating…" : `Mark all read (${unreadCount})`}
            </Button>
          ) : undefined
        }
      />

      {isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error && "message" in error ? String(error.message) : "Failed to load notifications"}
        </Alert>
      )}

      <PageFilterBar compact onClear={() => setFilter("all")} canClear={filter !== "all"}>
        <PageFilterSelect
          label="Show"
          labelId="notifications-filter"
          value={filter}
          onChange={(value) => setFilter(value as FilterMode)}
          sx={pageFilterCompactFieldSx}
        >
          <MenuItem value="all">All</MenuItem>
          <MenuItem value="unread">Unread{unreadCount > 0 ? ` (${unreadCount})` : ""}</MenuItem>
          <MenuItem value="read">Read</MenuItem>
        </PageFilterSelect>
      </PageFilterBar>

      <Card>
        {notifications.length > 0 && (
          <CardHeader sx={{ py: 1, px: 1.5 }}>
            <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
              <CardTitle sx={{ fontSize: "0.875rem", mb: 0 }}>Inbox</CardTitle>
              {unreadCount > 0 && (
                <Chip
                  label={`${unreadCount} unread`}
                  size="small"
                  color="primary"
                  sx={{ height: 18, fontSize: "0.65rem", fontWeight: 600, "& .MuiChip-label": { px: 0.75 } }}
                />
              )}
            </Stack>
          </CardHeader>
        )}
        {notifications.length > 0 && <Divider />}
        <CardContent sx={{ p: 0, pt: notifications.length > 0 ? 0.125 : 0, "&:last-child": { pb: notifications.length > 0 ? 0.25 : 0 } }}>
          {isLoading ? (
            <DataLoader centered size="md" />
          ) : paginatedItems.length === 0 ? (
            <Stack sx={{ py: 4, alignItems: "center", gap: 1, px: 1.5 }}>
              <Box
                sx={{
                  width: 56,
                  height: 56,
                  borderRadius: "50%",
                  bgcolor: "grey.100",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <NotificationsNoneOutlinedIcon sx={{ color: "text.disabled", fontSize: 28 }} />
              </Box>
              <Typography variant="body2" color="text.secondary">
                {emptyMessage}
              </Typography>
            </Stack>
          ) : (
            <Stack sx={{ py: 0.75 }}>
              {paginatedItems.map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                  onOpen={openCase}
                  onMarkRead={(n) => void markAsRead(n)}
                  onMarkUnread={(n) => void markAsUnread(n)}
                />
              ))}
            </Stack>
          )}

          {notifications.length > 0 && (
            <Box sx={{ px: 1.25, py: 0.25, borderTop: 1, borderColor: "divider" }}>
              <TablePaginationBar
                count={total}
                page={page}
                rowsPerPage={rowsPerPage}
                rowsPerPageOptions={rowsPerPageOptions}
                onPageChange={setPage}
                onRowsPerPageChange={setRowsPerPage}
              />
            </Box>
          )}
        </CardContent>
      </Card>
    </>
  );
}
