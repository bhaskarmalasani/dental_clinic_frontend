export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PHONE_DIGITS = 10;

export function sanitizePhoneInput(value: string): string {
  return value.replace(/\D/g, "");
}

export function countPhoneDigits(value: string): number {
  return sanitizePhoneInput(value).length;
}

export function isValidEmail(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > 0 && EMAIL_PATTERN.test(trimmed);
}

export function getEmailValidationError(value: string, required = false): string | null {
  const trimmed = value.trim();
  if (!trimmed) return required ? "Email is required" : null;
  if (!EMAIL_PATTERN.test(trimmed)) return "Enter a valid email address";
  return null;
}

export function getPhoneValidationError(
  value: string,
  required = false,
  minDigits = MIN_PHONE_DIGITS,
): string | null {
  const trimmed = value.trim();
  if (!trimmed) return required ? "Phone number is required" : null;
  if (countPhoneDigits(trimmed) < minDigits) {
    return `Phone number must be at least ${minDigits} digits`;
  }
  return null;
}
