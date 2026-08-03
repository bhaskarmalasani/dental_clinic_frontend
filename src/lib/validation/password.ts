export const PASSWORD_MIN_LENGTH = 8;

export const PASSWORD_REQUIREMENTS_HINT =
  "At least 8 characters, one capital letter, and one special character.";

const HAS_CAPITAL = /[A-Z]/;
const HAS_SPECIAL = /[^A-Za-z0-9]/;

export function getPasswordStrengthError(password: string): string | null {
  if (!password) return "Password is required";
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters`;
  }
  if (!HAS_CAPITAL.test(password)) {
    return "Password must include at least one capital letter";
  }
  if (!HAS_SPECIAL.test(password)) {
    return "Password must include at least one special character";
  }
  return null;
}

export function getPasswordValidationError(password: string, confirmPassword: string): string | null {
  const strengthError = getPasswordStrengthError(password);
  if (strengthError) return strengthError;
  if (password !== confirmPassword) return "Passwords do not match";
  return null;
}

export function passwordsMatch(password: string, confirmPassword: string): boolean {
  return password === confirmPassword;
}
