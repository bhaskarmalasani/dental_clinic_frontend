import type { LabLocation, TechDepartment, UserRole } from "@/types";
import { LAB_NAMES } from "@/config/lab";
import {
  PASSWORD_MIN_LENGTH,
  PASSWORD_REQUIREMENTS_HINT,
  getPasswordStrengthError,
  getPasswordValidationError,
  passwordsMatch,
} from "@/lib/validation/password";

export { PASSWORD_MIN_LENGTH, PASSWORD_REQUIREMENTS_HINT, getPasswordStrengthError, getPasswordValidationError, passwordsMatch };

export const USER_ROLE_COLORS: Record<UserRole, { bgcolor: string; color: string }> = {
  admin: { bgcolor: "#f3e8ff", color: "#6b21a8" },
  manager: { bgcolor: "#dbeafe", color: "#1e40af" },
  technician: { bgcolor: "#ccfbf1", color: "#115e59" },
};

export const TECH_TYPE_LABELS: Record<TechDepartment, string> = {
  digital: "Digital",
  ceramic: "Ceramic",
};

export const TECH_TYPE_COLORS: Record<TechDepartment, { bgcolor: string; color: string }> = {
  digital: { bgcolor: "#ede9fe", color: "#5b21b6" },
  ceramic: { bgcolor: "#ffedd5", color: "#c2410c" },
};

/** Lab labels — sourced from `LAB_NAMES` in `@/config/lab` (single place to rename). */
export const LAB_LABELS: Record<LabLocation, string> = { ...LAB_NAMES };

/** @deprecated Use PASSWORD_MIN_LENGTH from @/lib/validation/password */
export const DEFAULT_USER_PASSWORD_MIN = PASSWORD_MIN_LENGTH;
