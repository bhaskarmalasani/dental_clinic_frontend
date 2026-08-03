import type { LabLocation } from "@/types";

/** Next.js only inlines NEXT_PUBLIC_* when accessed as static property paths. */
function trimEnv(value: string | undefined): string {
  return value?.trim() ?? "";
}

function parseLabLocation(raw: string): LabLocation | null {
  if (raw === "1") return 1;
  if (raw === "2") return 2;
  return null;
}

/**
 * Lab identity from env only — set values in `.env.local` (see `.env.local.example`).
 * Source has no brand/display copy fallbacks.
 */

/** Default brand assets (paths only). Override with NEXT_PUBLIC_LAB_LOGO(_MARK). */
export const DEFAULT_LAB_LOGO = trimEnv(process.env.NEXT_PUBLIC_LAB_LOGO) || "/images/logo.png";
export const DEFAULT_LAB_LOGO_MARK =
  trimEnv(process.env.NEXT_PUBLIC_LAB_LOGO_MARK) || "/images/logo-mark.png";

/** Resolve lab location from `NEXT_PUBLIC_LAB_ID` (`1` or `2`). */
export function getConfiguredLabLocation(): LabLocation {
  return parseLabLocation(trimEnv(process.env.NEXT_PUBLIC_LAB_ID)) ?? 1;
}

function labNameFromEnv(lab: LabLocation): string {
  return lab === 1
    ? trimEnv(process.env.NEXT_PUBLIC_LAB_1_NAME)
    : trimEnv(process.env.NEXT_PUBLIC_LAB_2_NAME);
}

function casePrefixFromEnv(lab: LabLocation): string {
  const configured =
    lab === 1
      ? trimEnv(process.env.NEXT_PUBLIC_LAB_1_CASE_PREFIX)
      : trimEnv(process.env.NEXT_PUBLIC_LAB_2_CASE_PREFIX);
  return configured.toUpperCase();
}

/** Display names for both locations (from env). */
export const LAB_NAMES: Record<LabLocation, string> = {
  1: labNameFromEnv(1),
  2: labNameFromEnv(2),
};

/** Case number prefixes for both locations (from env). */
export const LAB_CASE_PREFIXES: Record<LabLocation, string> = {
  1: casePrefixFromEnv(1),
  2: casePrefixFromEnv(2),
};

/** Brand name for the current deployment. */
export const DEFAULT_LAB_NAME = LAB_NAMES[getConfiguredLabLocation()];

/** Lab display name for the current deployment or a specific location. */
export function getLabName(lab?: LabLocation | number | null): string {
  if (lab === 1 || lab === 2) return LAB_NAMES[lab];
  return LAB_NAMES[getConfiguredLabLocation()];
}

export function getLabCasePrefix(lab: LabLocation): string {
  return LAB_CASE_PREFIXES[lab];
}

export function getCaseNumberPlaceholder(lab?: LabLocation | number | null): string {
  const location = lab === 1 || lab === 2 ? lab : getConfiguredLabLocation();
  const prefix = getLabCasePrefix(location);
  if (!prefix) return "";
  return `${prefix}-${new Date().getFullYear()}-0001`;
}

/**
 * Display name for a lab profile.
 * Prefers the saved Settings value. Env is fallback when the API name is
 * empty or a legacy location label (e.g. "Nelson lab").
 */
export function resolveLabProfileName(labName: string | undefined, labId: number): string {
  const fromApi = labName?.trim() ?? "";
  const fromEnv = getLabName(labId === 1 || labId === 2 ? labId : null);
  if (fromApi && !isLegacyLocationLabName(fromApi)) return fromApi;
  if (fromEnv) return fromEnv;
  return fromApi;
}

/** Old DB labels that are location IDs, not the brand name shown in Settings. */
function isLegacyLocationLabName(name: string): boolean {
  const n = name.trim().toLowerCase().replace(/\s+/g, " ");
  return (
    n === "nelson" ||
    n === "nelson lab" ||
    n === "chch" ||
    n === "christchurch" ||
    n === "christchurch lab"
  );
}

/** Split a lab name for two-line brand lockups (first word / remainder). */
export function splitLabBrandName(labName: string): { primary: string; secondary: string } {
  const parts = labName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { primary: "", secondary: "" };
  if (parts.length === 1) return { primary: parts[0], secondary: "" };
  return { primary: parts[0], secondary: parts.slice(1).join(" ") };
}

/** Login brand panel tagline — primary line + optional accent line (env only). */
export function getLabTagline(): { primary: string; accent: string } {
  return {
    primary: trimEnv(process.env.NEXT_PUBLIC_LAB_TAGLINE_PRIMARY),
    accent: trimEnv(process.env.NEXT_PUBLIC_LAB_TAGLINE_ACCENT),
  };
}

/** Short login blurb; use `{lab}` as a placeholder for the lab name (env only). */
export function getLabLoginBlurb(labName = getLabName()): string {
  const template = trimEnv(process.env.NEXT_PUBLIC_LAB_LOGIN_BLURB);
  if (!template) return "";
  return template.replaceAll("{lab}", labName);
}

/** Optional second paragraph under the blurb (env only). */
export function getLabLoginBlurbSecondary(labName = getLabName()): string {
  const template = trimEnv(process.env.NEXT_PUBLIC_LAB_LOGIN_BLURB_SECONDARY);
  if (!template) return "";
  return template.replaceAll("{lab}", labName);
}

/** Label above login highlight bullets (env only). */
export function getLabLoginHighlightsLabel(): string {
  return trimEnv(process.env.NEXT_PUBLIC_LAB_LOGIN_HIGHLIGHTS_LABEL);
}

/** Login highlight bullets (pipe-separated in env). */
export function getLabLoginHighlights(): string[] {
  const raw = trimEnv(process.env.NEXT_PUBLIC_LAB_LOGIN_HIGHLIGHTS);
  if (!raw) return [];
  return raw
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Single lab per website — working hours affect scheduling & workload everywhere. */
export interface LabConfig {
  hoursPerDay: number;
  workingDaysPerWeek: number;
  digitalTechs: number;
  ceramicTechs: number;
}

export interface LabProfile {
  labName: string;
  logo: string;
  contactNumber: string;
  email: string;
  address: string;
}

export type SmtpEncryption = "tls" | "ssl" | "none";

export interface SmtpConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  fromEmail: string;
  fromName: string;
  encryption: SmtpEncryption;
}

export const DEFAULT_LAB_CONFIG: LabConfig = {
  hoursPerDay: 8,
  workingDaysPerWeek: 5,
  digitalTechs: 2,
  ceramicTechs: 3,
};

export const DEFAULT_LAB_PROFILE: LabProfile = {
  labName: DEFAULT_LAB_NAME,
  logo: "",
  contactNumber: "",
  email: "",
  address: "",
};

export const DEFAULT_SMTP_CONFIG: SmtpConfig = {
  host: "",
  port: 587,
  username: "",
  password: "",
  fromEmail: "",
  fromName: "",
  encryption: "tls",
};

export function getDigitalCapacity(config: LabConfig = DEFAULT_LAB_CONFIG) {
  return config.digitalTechs * config.hoursPerDay;
}

export function getCeramicCapacity(config: LabConfig = DEFAULT_LAB_CONFIG) {
  return config.ceramicTechs * config.hoursPerDay;
}

/** Format a local calendar date as YYYY-MM-DD (avoids UTC shifts from toISOString). */
export function formatLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** All calendar days are valid — per-technician working days control availability. */
export function isProductionScheduleDay(_date: Date): boolean {
  return true;
}

export function isProductionScheduleDateString(date: string): boolean {
  return Boolean(date);
}

/** @deprecated Weekends are not lab-wide holidays; use per-technician week off instead. */
export function isWeekendDateString(_date: string): boolean {
  return false;
}

/** Inclusive date range — all calendar days. */
export function listProductionScheduleDates(start: string, end: string): string[] {
  return listCalendarDates(start, end);
}

/** Inclusive date range — all calendar days (includes weekends). */
export function listCalendarDates(start: string, end: string): string[] {
  if (!start || !end || end < start) return [];
  const dates: string[] = [];
  const cursor = new Date(start + "T12:00:00");
  const endDate = new Date(end + "T12:00:00");
  while (cursor <= endDate) {
    dates.push(formatLocalDateString(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

/** Lab-wide: every calendar day counts; technician profiles define who works when. */
export function isWorkingDay(_date: Date, _config: LabConfig = DEFAULT_LAB_CONFIG): boolean {
  return true;
}

export function nextProductionScheduleDay(from: string): string {
  const d = new Date(from + "T12:00:00");
  d.setDate(d.getDate() + 1);
  return formatLocalDateString(d);
}

export function previousProductionScheduleDay(from: string): string {
  if (!from) return from;
  const d = new Date(from + "T12:00:00");
  d.setDate(d.getDate() - 1);
  return formatLocalDateString(d);
}

export function snapToProductionScheduleDayOnOrAfter(date: string): string {
  return date;
}

export function snapToProductionScheduleDayOnOrBefore(date: string): string {
  return date;
}
