"use client";

import { useMemo, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import { PasswordField } from "@/components/ui/PasswordField";
import {
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useVerifyOtpMutation,
} from "@/store";
import { rtkQueryErrorMessage } from "@/store/types";
import {
  PASSWORD_REQUIREMENTS_HINT,
  getPasswordValidationError,
} from "@/lib/validation/password";

type Step = "email" | "otp" | "reset" | "done";

const OTP_LENGTH = 6;

const fieldSlotProps = {
  input: { sx: { bgcolor: "#f8fafc" } },
};

interface ForgotPasswordFormProps {
  initialEmail?: string;
  onBack: () => void;
}

export function ForgotPasswordForm({ initialEmail = "", onBack }: ForgotPasswordFormProps) {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const [forgotPassword, { isLoading: sending }] = useForgotPasswordMutation();
  const [verifyOtp, { isLoading: verifying }] = useVerifyOtpMutation();
  const [resetPassword, { isLoading: resetting }] = useResetPasswordMutation();

  const { title, subtitle } = useMemo(() => {
    switch (step) {
      case "email":
        return {
          title: "Forgot password",
          subtitle: "Enter your account email and we'll send you a verification code.",
        };
      case "otp":
        return {
          title: "Enter verification code",
          subtitle: `We sent a ${OTP_LENGTH}-digit code to ${email.trim()}. It expires in 10 minutes.`,
        };
      case "reset":
        return {
          title: "Set a new password",
          subtitle: "Choose a strong password for your account.",
        };
      case "done":
        return {
          title: "Password updated",
          subtitle: "You can now sign in with your new password.",
        };
    }
  }, [step, email]);

  const handleBack = () => {
    setError(null);
    setInfo(null);
    if (step === "email" || step === "done") {
      onBack();
      return;
    }
    if (step === "otp") setStep("email");
    if (step === "reset") setStep("otp");
  };

  const sendOtp = async () => {
    setError(null);
    setInfo(null);
    try {
      await forgotPassword({ email }).unwrap();
      setStep("otp");
    } catch (err) {
      setError(rtkQueryErrorMessage(err, "Unable to send the code. Please try again."));
    }
  };

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    void sendOtp();
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.trim().length !== OTP_LENGTH) return;
    setError(null);
    try {
      await verifyOtp({ email, otp }).unwrap();
      setStep("reset");
    } catch (err) {
      setError(rtkQueryErrorMessage(err, "Invalid or expired code."));
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = getPasswordValidationError(password, confirmPassword);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    try {
      await resetPassword({ email, otp, password, confirmPassword }).unwrap();
      setStep("done");
    } catch (err) {
      setError(rtkQueryErrorMessage(err, "Unable to reset password. Please try again."));
    }
  };

  const handleResend = () => {
    setOtp("");
    void sendOtp();
  };

  const backLabel =
    step === "email" || step === "done" ? "Back to sign in" : "Back";

  return (
    <>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700, letterSpacing: -0.3 }}>
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {subtitle}
        </Typography>
      </Box>

      <Stack spacing={2.25}>
        {error && <Alert severity="error">{error}</Alert>}
        {info && step !== "done" && <Alert severity="info">{info}</Alert>}

        {step === "email" && (
          <Box component="form" onSubmit={handleEmailSubmit}>
            <Stack spacing={2.25}>
              <TextField
                fullWidth
                label="Email Address"
                type="email"
                autoComplete="email"
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                slotProps={fieldSlotProps}
              />
              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                disabled={sending || !email.trim()}
                sx={{ py: 1.35, fontWeight: 600, fontSize: "0.95rem" }}
              >
                {sending ? "Sending code…" : "Send code"}
              </Button>
              <Button
                type="button"
                variant="text"
                size="large"
                fullWidth
                onClick={handleBack}
                sx={{ fontWeight: 500 }}
              >
                {backLabel}
              </Button>
            </Stack>
          </Box>
        )}

        {step === "otp" && (
          <Box component="form" onSubmit={handleOtpSubmit}>
            <Stack spacing={2.25}>
              <TextField
                fullWidth
                label="Verification code"
                autoFocus
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, OTP_LENGTH))}
                required
                slotProps={{
                  ...fieldSlotProps,
                  htmlInput: {
                    inputMode: "numeric",
                    maxLength: OTP_LENGTH,
                    style: { letterSpacing: "0.5em", textAlign: "center", fontSize: "1.25rem" },
                  },
                }}
              />
              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                disabled={verifying || otp.trim().length !== OTP_LENGTH}
                sx={{ py: 1.35, fontWeight: 600, fontSize: "0.95rem" }}
              >
                {verifying ? "Verifying…" : "Verify code"}
              </Button>
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center" }}>
                Didn&apos;t get the code?{" "}
                <Link component="button" type="button" onClick={handleResend} disabled={sending}>
                  Resend
                </Link>
              </Typography>
              <Button
                type="button"
                variant="text"
                size="large"
                fullWidth
                onClick={handleBack}
                sx={{ fontWeight: 500 }}
              >
                {backLabel}
              </Button>
            </Stack>
          </Box>
        )}

        {step === "reset" && (
          <Box component="form" onSubmit={handleResetSubmit}>
            <Stack spacing={2.25}>
              <PasswordField
                fullWidth
                label="New password"
                autoComplete="new-password"
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                helperText={PASSWORD_REQUIREMENTS_HINT}
                slotProps={fieldSlotProps}
              />
              <PasswordField
                fullWidth
                label="Confirm new password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                slotProps={fieldSlotProps}
              />
              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                disabled={resetting || !password || !confirmPassword}
                sx={{ py: 1.35, fontWeight: 600, fontSize: "0.95rem" }}
              >
                {resetting ? "Updating…" : "Update password"}
              </Button>
              <Button
                type="button"
                variant="text"
                size="large"
                fullWidth
                onClick={handleBack}
                sx={{ fontWeight: 500 }}
              >
                {backLabel}
              </Button>
            </Stack>
          </Box>
        )}

        {step === "done" && (
          <Stack spacing={2.5} sx={{ alignItems: "center", textAlign: "center" }}>
            <CheckCircleOutlinedIcon sx={{ fontSize: 56, color: "success.main" }} />
            <Button
              variant="text"
              size="large"
              fullWidth
              onClick={handleBack}
              sx={{ fontWeight: 500 }}
            >
              {backLabel}
            </Button>
          </Stack>
        )}
      </Stack>
    </>
  );
}
