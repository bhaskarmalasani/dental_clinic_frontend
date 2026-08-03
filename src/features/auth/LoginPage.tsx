"use client";

import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import {
  getLabLoginBlurb,
  getLabLoginHighlights,
  getLabLoginHighlightsLabel,
  getLabName,
  getLabTagline,
  splitLabBrandName,
} from "@/config/lab";
import { LabLogo } from "@/components/ui/LabLogo";
import { PasswordField } from "@/components/ui/PasswordField";
import { ForgotPasswordForm } from "@/features/auth/ForgotPasswordForm";
import { useAuth } from "@/providers/auth-provider";
import { useLabBranding } from "@/providers/lab-branding-provider";
import { ApiError } from "@/store/types";

const ACCENT = "#b8956c";
const fieldSx = {
  "& .MuiOutlinedInput-root": {
    bgcolor: "#fff",
    borderRadius: 1.5,
    "& fieldset": { borderColor: "#e8e4de" },
    "&:hover fieldset": { borderColor: "#d4cfc6" },
    "&.Mui-focused fieldset": { borderColor: "#111", borderWidth: 1 },
  },
};

function BrandLockup({
  labName,
  logo,
  size = 64,
  light = true,
  showWelcome = true,
}: {
  labName: string;
  logo?: string;
  size?: number;
  light?: boolean;
  showWelcome?: boolean;
}) {
  const { primary, secondary } = splitLabBrandName(labName);

  return (
    <Stack direction="row" spacing={2.25} sx={{ alignItems: "center" }}>
      <LabLogo labName={labName} logo={logo} size={size} variant="mark" />
      {labName ? (
        <Box sx={{ minWidth: 0 }}>
          {showWelcome ? (
            <Typography
              sx={{
                fontWeight: 400,
                fontSize: "0.65rem",
                letterSpacing: "0.28em",
                textTransform: "uppercase",
                color: light ? "rgba(255,255,255,0.55)" : "#78716c",
                mb: 0.6,
              }}
            >
              Welcome to
            </Typography>
          ) : null}
          <Typography
            sx={{
              fontWeight: 700,
              fontSize: size >= 56 ? { xs: "1.55rem", md: "1.85rem" } : "1.25rem",
              lineHeight: 0.95,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: light ? "#fff" : "#161616",
              textShadow: light ? "0 0 18px rgba(180, 210, 255, 0.22)" : "none",
            }}
          >
            {primary}
          </Typography>
          {secondary ? (
            <Typography
              sx={{
                mt: 0.65,
                fontWeight: 400,
                fontSize: size >= 56 ? "1.05rem" : "0.9rem",
                lineHeight: 1.2,
                letterSpacing: "0.04em",
                color: light ? ACCENT : "#8a6a4a",
              }}
            >
              {secondary}
            </Typography>
          ) : null}
        </Box>
      ) : null}
    </Stack>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const { labName: brandingName, logo } = useLabBranding();
  const labName = brandingName || getLabName();
  const tagline = getLabTagline();
  const blurb = getLabLoginBlurb(labName);
  const highlightsLabel = getLabLoginHighlightsLabel();
  const highlights = getLabLoginHighlights().slice(0, 4);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [view, setView] = useState<"signin" | "forgot">("signin");

  const canSubmit = Boolean(email.trim() && password) && !submitting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;

    setSubmitting(true);
    setError(null);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Invalid email or password");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", bgcolor: "#f6f3ef" }}>
      {/* Brand panel */}
      <Box
        sx={{
          display: { xs: "none", md: "flex" },
          width: { md: "40%", lg: "42%" },
          flexShrink: 0,
          bgcolor: "#161616",
          color: "#fff",
          borderRight: `3px solid ${ACCENT}`,
        }}
      >
        <Stack
          sx={{
            height: "100%",
            width: "100%",
            px: { md: 5, lg: 6.5 },
            py: { md: 5, lg: 6 },
          }}
        >
          <Box
            sx={{
              pb: 3,
              mb: "auto",
              borderBottom: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            <BrandLockup labName={labName} logo={logo} size={64} />
          </Box>

          <Box sx={{ maxWidth: 360, my: "auto", py: 4 }}>
            {(tagline.primary || tagline.accent) && (
              <Typography
                sx={{
                  fontWeight: 600,
                  fontSize: { md: "1.45rem", lg: "1.6rem" },
                  lineHeight: 1.35,
                  letterSpacing: -0.3,
                  mb: blurb || highlights.length ? 2 : 0,
                }}
              >
                {tagline.primary}
                {tagline.accent ? (
                  <>
                    {" "}
                    <Box component="span" sx={{ color: ACCENT, fontWeight: 500 }}>
                      {tagline.accent}
                    </Box>
                  </>
                ) : null}
              </Typography>
            )}

            {blurb ? (
              <Typography
                sx={{
                  color: "rgba(255,255,255,0.62)",
                  fontSize: "0.9rem",
                  lineHeight: 1.65,
                  mb: highlights.length ? 3 : 0,
                }}
              >
                {blurb}
              </Typography>
            ) : null}

            {highlights.length > 0 ? (
              <Box
                sx={{
                  borderTop: "1px solid rgba(255,255,255,0.1)",
                  pt: 2.75,
                }}
              >
                {highlightsLabel ? (
                  <Typography
                    sx={{
                      fontSize: "0.68rem",
                      letterSpacing: "0.22em",
                      textTransform: "uppercase",
                      color: ACCENT,
                      mb: 2,
                    }}
                  >
                    {highlightsLabel}
                  </Typography>
                ) : null}
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 1.25,
                  }}
                >
                  {highlights.map((item) => (
                    <Box
                      key={item}
                      sx={{
                        px: 1.5,
                        py: 1.35,
                        borderRadius: 1.5,
                        bgcolor: "rgba(255,255,255,0.04)",
                        border: "1px solid rgba(255,255,255,0.08)",
                        borderLeft: `2px solid ${ACCENT}`,
                      }}
                    >
                      <Typography
                        sx={{
                          fontSize: "0.82rem",
                          fontWeight: 500,
                          lineHeight: 1.35,
                          letterSpacing: "0.01em",
                          color: "rgba(255,255,255,0.9)",
                        }}
                      >
                        {item}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </Box>
            ) : null}
          </Box>

          {labName ? (
            <Typography sx={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.28)", mt: "auto" }}>
              © {new Date().getFullYear()} {labName}
            </Typography>
          ) : (
            <Box sx={{ mt: "auto" }} />
          )}
        </Stack>
      </Box>

      {/* Sign-in panel */}
      <Box
        sx={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          px: { xs: 2.5, sm: 4 },
          py: { xs: 5, sm: 6 },
        }}
      >
        <Box sx={{ width: "100%", maxWidth: 360 }}>
          <Box sx={{ display: { xs: "block", md: "none" }, mb: 4 }}>
            <BrandLockup labName={labName} logo={logo} size={48} light={false} showWelcome />
          </Box>

          {view === "signin" ? (
            <Box
              sx={{
                bgcolor: "#fff",
                borderRadius: 2,
                border: "1px solid #ebe6df",
                px: { xs: 2.75, sm: 3.5 },
                py: { xs: 3, sm: 3.5 },
                boxShadow: "none",
              }}
            >
              <Typography sx={{ fontWeight: 700, fontSize: "1.35rem", letterSpacing: -0.35, mb: 0.5 }}>
                Sign in
              </Typography>
              <Typography sx={{ color: "#737373", fontSize: "0.875rem", mb: 3 }}>
                Enter your lab account details
              </Typography>

              <Box component="form" onSubmit={(e) => void handleSubmit(e)}>
                <Stack spacing={2}>
                  {error && <Alert severity="error">{error}</Alert>}
                  <TextField
                    fullWidth
                    label="Email"
                    type="email"
                    autoComplete="email"
                    autoFocus
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    sx={fieldSx}
                  />
                  <PasswordField
                    fullWidth
                    label="Password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    sx={fieldSx}
                  />
                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    fullWidth
                    disabled={!canSubmit}
                    sx={{
                      mt: 0.5,
                      py: 1.4,
                      fontWeight: 600,
                      fontSize: "0.95rem",
                      textTransform: "none",
                      borderRadius: 1.5,
                      bgcolor: "#161616",
                      boxShadow: "none",
                      "&:hover": { bgcolor: "#000", boxShadow: "none" },
                      "&.Mui-disabled": { bgcolor: "#ece8e2", color: "#a8a29e" },
                    }}
                  >
                    {submitting ? "Signing in…" : "Sign in"}
                  </Button>
                  <Box sx={{ textAlign: "center", pt: 0.25 }}>
                    <Link
                      component="button"
                      type="button"
                      variant="body2"
                      onClick={() => {
                        setError(null);
                        setView("forgot");
                      }}
                      sx={{
                        color: "#78716c",
                        textDecoration: "none",
                        fontSize: "0.85rem",
                        "&:hover": { color: ACCENT },
                      }}
                    >
                      Forgot password?
                    </Link>
                  </Box>
                </Stack>
              </Box>
            </Box>
          ) : (
            <Box
              sx={{
                bgcolor: "#fff",
                borderRadius: 2,
                border: "1px solid #ebe6df",
                px: { xs: 2.75, sm: 3.5 },
                py: { xs: 3, sm: 3.5 },
                boxShadow: "none",
              }}
            >
              <ForgotPasswordForm initialEmail={email} onBack={() => setView("signin")} />
            </Box>
          )}

          {labName ? (
            <Typography
              sx={{
                display: { xs: "block", md: "none" },
                textAlign: "center",
                mt: 3.5,
                fontSize: "0.75rem",
                color: "#a8a29e",
              }}
            >
              © {new Date().getFullYear()} {labName}
            </Typography>
          ) : null}
        </Box>
      </Box>
    </Box>
  );
}
