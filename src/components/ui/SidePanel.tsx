"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import CloseIcon from "@mui/icons-material/Close";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import type { ButtonProps } from "@mui/material/Button";
import type { SxProps, Theme } from "@mui/material/styles";
import {
  SIDEBAR_WIDTH,
  SIDE_PANEL_THEME,
  SIDE_PANEL_WIDTHS,
  type SidePanelWidth,
} from "@/config/layout";

const SidePanelContext = createContext<{ onClose: () => void } | null>(null);

function BodyPortal({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(children, document.body);
}

function panelPaperWidth(width: SidePanelWidth) {
  if (width === "full") {
    return {
      xs: "100vw",
      lg: `calc(100vw - ${SIDEBAR_WIDTH}px)`,
    };
  }
  const px = SIDE_PANEL_WIDTHS[width];
  return {
    xs: "100%",
    sm: `min(${px}px, calc(100vw - 16px))`,
  };
}

export function SidePanel({
  open,
  onClose,
  width = "sm",
  children,
}: {
  open: boolean;
  onClose: () => void;
  width?: SidePanelWidth;
  children: ReactNode;
}) {
  return (
    <SidePanelContext.Provider value={{ onClose }}>
      <BodyPortal>
        <Drawer
          anchor="right"
          open={open}
          onClose={onClose}
          sx={{
            zIndex: (theme) => theme.zIndex.drawer + 2,
            "& .MuiBackdrop-root": {
              bgcolor: SIDE_PANEL_THEME.backdrop,
            },
            "& .MuiDrawer-paper": {
              width: panelPaperWidth(width),
              maxWidth: "100vw",
              top: 0,
              right: 0,
              left: "auto",
              height: "100%",
              boxSizing: "border-box",
              display: "flex",
              flexDirection: "column",
              bgcolor: SIDE_PANEL_THEME.shell,
              border: "none",
              borderTopLeftRadius: 16,
              borderBottomLeftRadius: 16,
              boxShadow: "-8px 0 40px rgba(15, 23, 42, 0.28)",
              overflow: "hidden",
            },
          }}
        >
          {children}
        </Drawer>
      </BodyPortal>
    </SidePanelContext.Provider>
  );
}

function SidePanelChrome({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: 1.5,
        px: 2.5,
        py: 2,
        flexShrink: 0,
        bgcolor: SIDE_PANEL_THEME.shell,
        borderBottom: 1,
        borderColor: SIDE_PANEL_THEME.shellBorder,
        color: SIDE_PANEL_THEME.title,
        "& .MuiTypography-colorTextSecondary": {
          color: SIDE_PANEL_THEME.shellMuted,
        },
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}

function SidePanelCloseButton({ onClose }: { onClose?: () => void }) {
  const ctx = useContext(SidePanelContext);
  const handleClose = onClose ?? ctx?.onClose;
  if (!handleClose) return null;

  return (
    <IconButton
      size="small"
      onClick={handleClose}
      aria-label="Close panel"
      sx={{
        color: "#ef4444",
        flexShrink: 0,
        bgcolor: "rgba(239, 68, 68, 0.12)",
        "&:hover": { bgcolor: "rgba(239, 68, 68, 0.2)" },
      }}
    >
      <CloseIcon fontSize="small" />
    </IconButton>
  );
}

export function SidePanelTitle({
  children,
  onClose,
  sx,
}: {
  children: ReactNode;
  onClose?: () => void;
  sx?: SxProps<Theme>;
}) {
  return (
    <SidePanelChrome sx={sx}>
      <Typography
        component="div"
        variant="h6"
        sx={{ fontWeight: 700, fontSize: "1.125rem", lineHeight: 1.35, color: SIDE_PANEL_THEME.title }}
      >
        {children}
      </Typography>
      <SidePanelCloseButton onClose={onClose} />
    </SidePanelChrome>
  );
}

export function SidePanelHeader({
  title,
  subtitle,
  onClose,
}: {
  title: string;
  subtitle?: string;
  onClose?: () => void;
}) {
  return (
    <SidePanelChrome>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, fontSize: "1.125rem", lineHeight: 1.35, color: SIDE_PANEL_THEME.title }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="body2" sx={{ mt: 0.5, color: SIDE_PANEL_THEME.shellMuted }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      <SidePanelCloseButton onClose={onClose} />
    </SidePanelChrome>
  );
}

export function SidePanelContent({
  children,
  dividers = false,
  sx,
}: {
  children: ReactNode;
  dividers?: boolean;
  sx?: SxProps<Theme>;
}) {
  return (
    <Box
      sx={{
        flex: 1,
        overflow: "auto",
        minWidth: 0,
        width: "100%",
        bgcolor: SIDE_PANEL_THEME.body,
        px: 2.5,
        py: 2,
        ...(dividers ? { borderTop: 1, borderColor: "divider" } : {}),
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}

const footerButtonBase = {
  minWidth: 104,
  px: 2.5,
  py: 1,
  fontWeight: 600,
  fontSize: "0.875rem",
  borderRadius: 1.5,
  boxShadow: "none",
  textTransform: "none" as const,
};

export type SidePanelFooterVariant = "cancel" | "close" | "primary" | "danger";

export function SidePanelFooterButton({
  variant,
  children,
  sx,
  ...props
}: Omit<ButtonProps, "color" | "variant"> & { variant: SidePanelFooterVariant }) {
  if (variant === "cancel") {
    return (
      <Button
        variant="outlined"
        sx={{
          ...footerButtonBase,
          color: SIDE_PANEL_THEME.title,
          borderColor: "rgba(255, 255, 255, 0.22)",
          "&:hover": {
            borderColor: "rgba(255, 255, 255, 0.35)",
            bgcolor: "rgba(255, 255, 255, 0.06)",
            boxShadow: "none",
          },
          ...sx,
        }}
        {...props}
      >
        {children}
      </Button>
    );
  }

  if (variant === "close" || variant === "danger") {
    return (
      <Button
        variant="contained"
        sx={{
          ...footerButtonBase,
          bgcolor: "#ef4444",
          color: "#fff",
          "&:hover": { bgcolor: "#dc2626", boxShadow: "none" },
          "&.Mui-disabled": {
            bgcolor: "rgba(239, 68, 68, 0.45)",
            color: "rgba(255, 255, 255, 0.7)",
          },
          ...sx,
        }}
        {...props}
      >
        {children}
      </Button>
    );
  }

  return (
    <Button
      variant="contained"
      color="primary"
      sx={{
        ...footerButtonBase,
        "&:hover": { boxShadow: "none" },
        "&.Mui-disabled": {
          bgcolor: "rgba(13, 148, 136, 0.35)",
          color: "rgba(255, 255, 255, 0.75)",
        },
        ...sx,
      }}
      {...props}
    >
      {children}
    </Button>
  );
}

export function SidePanelActions({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "flex-end",
        flexWrap: "wrap",
        gap: 1.25,
        px: 2.5,
        py: 2,
        minHeight: 72,
        flexShrink: 0,
        bgcolor: SIDE_PANEL_THEME.shell,
        borderTop: 1,
        borderColor: SIDE_PANEL_THEME.shellBorder,
      }}
    >
      {children}
    </Box>
  );
}
