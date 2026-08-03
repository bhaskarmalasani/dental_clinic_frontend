"use client";

import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
  palette: {
    primary: {
      main: "#0d9488",
      light: "#14b8a6",
      dark: "#0f766e",
      contrastText: "#fff",
    },
    background: {
      default: "#f8fafc",
      paper: "#ffffff",
    },
  },
  typography: {
    fontFamily: "var(--font-geist-sans), system-ui, sans-serif",
    button: { textTransform: "none" },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiButtonBase: {
      styleOverrides: {
        root: {
          cursor: "pointer",
          "&.Mui-disabled": {
            cursor: "default",
          },
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          cursor: "pointer",
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          cursor: "pointer",
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          cursor: "pointer",
        },
      },
    },
    MuiLink: {
      styleOverrides: {
        root: {
          cursor: "pointer",
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          cursor: "pointer",
        },
      },
    },
    MuiCard: {
      defaultProps: { variant: "outlined" },
    },
  },
});
