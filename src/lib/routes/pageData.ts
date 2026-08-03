/** Routes that need the global CasesProvider case list (dashboard, workload, case form). */
export function needsGlobalCasesList(pathname: string): boolean {
  if (pathname === "/dashboard") return true;
  if (pathname.startsWith("/workload")) return true;
  if (pathname === "/cases/new") return true;
  if (pathname.startsWith("/cases/") && pathname.endsWith("/edit")) return true;
  // Schedule views that open CaseForm via ScheduleCaseEditPanel
  if (pathname === "/schedule/day") return true;
  if (pathname === "/schedule/technician") return true;
  if (pathname === "/schedule/capacity") return true;
  return false;
}

/** Routes that need the global CasesProvider product catalog (shared with case list above). */
export function needsGlobalProductsList(pathname: string): boolean {
  if (pathname === "/dashboard") return true;
  if (pathname === "/cases/new") return true;
  if (pathname.startsWith("/cases/") && pathname.endsWith("/edit")) return true;
  return false;
}

/** Profile page is the only route that re-fetches /api/auth/profile from UserAccountProvider. */
export function needsProfileQuery(pathname: string): boolean {
  return pathname === "/profile";
}

export function needsCasesProvider(pathname: string): boolean {
  return needsGlobalCasesList(pathname) || needsGlobalProductsList(pathname);
}

export function isScheduleAvailabilityRoute(pathname: string): boolean {
  return pathname === "/schedule/availability";
}

export function isScheduleDayRoute(pathname: string): boolean {
  return pathname === "/schedule/day";
}
