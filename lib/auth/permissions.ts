import type { UserRole } from "./types";

export const ALL_ROLES: UserRole[] = [
  "agent",
 
  "it",
  "admin",
];

export const ROLE_LABEL: Record<UserRole, string> = {
  admin: "Admin",
  it: "IT",
 
  agent: "Agent",
};

// Unknown roles from the backend get the lowest access.
export function normalizeRole(value: unknown): UserRole {
  return ALL_ROLES.includes(value as UserRole) ? (value as UserRole) : "agent";
}

// Update data: quality, it (admin = full access).
export function canUpdateData(role: UserRole): boolean {
  return role === "admin" || role === "it" ;
}

// Reports: supervisor, quality, it (admin = full access).
export function canViewReports(role: UserRole): boolean {
  return (
    role === "admin" ||
    role === "it" 
  );
}

// Users page: it and admin (the backend allows only these two to list users).
export function canManageUsers(role: UserRole): boolean {
  return role === "admin" || role === "it";
}

// Roles the caller may create. Only admin creates admins.
export function creatableRoles(role: UserRole): UserRole[] {
  if (role === "admin") return ["agent", "it", "admin"];
  if (role === "it") return ["agent", "it"];
  return [];
}

export function canDeleteRole(caller: UserRole, target: UserRole): boolean {
  if (caller === "admin") return true;
  if (caller === "it") return target !== "admin";
  return false;
}