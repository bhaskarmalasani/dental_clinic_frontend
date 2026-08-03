import type { UserRole } from "@/types";

/** Routes a role may open (prefix match). */
export const ROUTE_ACCESS: { prefix: string; roles: UserRole[] }[] = [
  { prefix: "/dashboard", roles: ["admin"] },
  { prefix: "/cases/new", roles: ["admin", "manager", "technician"] },
  { prefix: "/cases", roles: ["admin", "manager", "technician"] },
  { prefix: "/workload", roles: ["admin", "manager", "technician"] },
  { prefix: "/dentists", roles: ["admin", "manager"] },
  { prefix: "/products", roles: ["admin", "manager"] },
  { prefix: "/users", roles: ["admin", "manager"] },
  { prefix: "/schedule", roles: ["admin", "manager", "technician"] },
  { prefix: "/schedule/availability", roles: ["admin", "manager", "technician"] },
  { prefix: "/revenue", roles: ["admin"] },
  { prefix: "/settings", roles: ["admin", "manager"] },
  { prefix: "/profile", roles: ["admin", "manager", "technician"] },
  { prefix: "/notifications", roles: ["admin", "manager", "technician"] },
];

const PUBLIC_ROUTES = ["/login"];

export function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

export function canAccessRoute(pathname: string, role: UserRole): boolean {
  if (isPublicRoute(pathname)) return true;

  const sorted = [...ROUTE_ACCESS].sort((a, b) => b.prefix.length - a.prefix.length);
  const match = sorted.find((entry) => pathname === entry.prefix || pathname.startsWith(`${entry.prefix}/`));

  if (!match) return role === "admin";
  return match.roles.includes(role);
}

export function getDefaultRoute(role: UserRole): string {
  return role === "admin" ? "/dashboard" : "/cases";
}
