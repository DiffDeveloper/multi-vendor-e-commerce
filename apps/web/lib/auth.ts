export const AUTH_ROLES = ["ADMIN", "VENDOR", "CUSTOMER"] as const;

export type AuthRole = (typeof AUTH_ROLES)[number];
