export const ROLES = ["tech", "senior", "admin"] as const;
export type Role = (typeof ROLES)[number];

export function roleLabel(role: Role): string {
  switch (role) {
    case "tech":
      return "Technician";
    case "senior":
      return "Senior engineer";
    case "admin":
      return "Admin";
  }
}

/** Close / finalize PM inspection. */
export function canClosePm(role: Role): boolean {
  return role === "senior" || role === "admin";
}

/** Approve return-to-service (status → in-service). */
export function canApproveReturnToService(role: Role): boolean {
  return role === "senior" || role === "admin";
}

export function canManagePasses(role: Role): boolean {
  return role === "senior" || role === "admin";
}

export function canCloseWorkOrder(role: Role): boolean {
  return role === "senior" || role === "admin";
}

export function canEditParts(role: Role): boolean {
  return role === "admin";
}
