"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import MenuIcon from "@mui/icons-material/Menu";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { NotificationBell } from "@/features/notifications/NotificationBell";
import { getUserInitials } from "@/components/ui/UserAvatar";
import { ROLE_LABELS } from "@/config/constants";
import { useAuth } from "@/providers/auth-provider";
import { useUserAccount } from "@/providers/user-account-provider";

export function AppHeader({
  onMenuClick,
}: {
  onMenuClick?: () => void;
}) {
  const router = useRouter();
  const { account } = useUserAccount();
  const { logout } = useAuth();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  const handleSignOut = () => {
    setAnchorEl(null);
    logout();
    router.replace("/login");
  };

  const avatar = account.avatar ? (
    <Avatar src={account.avatar} alt={account.name} sx={{ width: 36, height: 36 }} />
  ) : (
    <Avatar sx={{ width: 36, height: 36, bgcolor: "primary.main", fontSize: 14, fontWeight: 700 }}>
      {getUserInitials(account.name)}
    </Avatar>
  );

  return (
    <Box
      component="header"
      sx={{
        position: "sticky",
        top: 0,
        zIndex: 50,
        flexShrink: 0,
        bgcolor: "background.paper",
        borderBottom: 1,
        borderColor: "divider",
        px: { xs: 2, sm: 3 },
        py: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 2,
        minHeight: 56,
      }}
    >
      <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", minWidth: 0 }}>
        {onMenuClick && (
          <IconButton
            onClick={onMenuClick}
            aria-label="Open menu"
            sx={{ display: { xs: "inline-flex", lg: "none" }, color: "text.primary", ml: -0.5 }}
          >
            <MenuIcon />
          </IconButton>
        )}
      </Stack>

      <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", flexShrink: 0 }}>
        <NotificationBell />
      <IconButton
        onClick={(e) => setAnchorEl(e.currentTarget)}
        sx={{ p: 0.5, flexShrink: 0 }}
        aria-label="Account menu"
        aria-controls={open ? "account-menu" : undefined}
        aria-haspopup="true"
        aria-expanded={open ? "true" : undefined}
      >
        {avatar}
      </IconButton>
      </Stack>

      <Menu
        id="account-menu"
        anchorEl={anchorEl}
        open={open}
        onClose={() => setAnchorEl(null)}
        transformOrigin={{ horizontal: "right", vertical: "top" }}
        anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
        slotProps={{
          paper: {
            elevation: 2,
            sx: { minWidth: 220, mt: 0.75, py: 1.5, px: 1.5 },
          },
        }}
      >
        <Link
          href="/profile"
          onClick={() => setAnchorEl(null)}
          style={{ textDecoration: "none", color: "inherit" }}
        >
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", px: 0.5, py: 0.5 }}>
            {account.avatar ? (
              <Avatar src={account.avatar} alt={account.name} sx={{ width: 40, height: 40 }} />
            ) : (
              <Avatar sx={{ width: 40, height: 40, bgcolor: "primary.main", fontSize: 15, fontWeight: 700 }}>
                {getUserInitials(account.name)}
              </Avatar>
            )}
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 500, lineHeight: 1.3 }}>
                {account.name}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.2 }}>
                {ROLE_LABELS[account.role]}
              </Typography>
            </Box>
          </Stack>
        </Link>
        <Divider sx={{ my: 1.5 }} />
        <Button
          fullWidth
          size="small"
          variant="outlined"
          onClick={handleSignOut}
          sx={{ color: "text.secondary", borderColor: "divider" }}
        >
          Sign out
        </Button>
      </Menu>
    </Box>
  );
}
