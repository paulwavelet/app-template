/**
 * Roles and permissions: the single place that answers "who is allowed to do what".
 * Pure TypeScript (no framework, no database), so it is unit-tested and reused everywhere.
 *
 * Template roles are generic on purpose. To add a business role
 * (e.g. 'direction', 'conducteur_travaux', 'charge_appels_offres'):
 *   1. add it to ROLES below,
 *   2. add it to the `public.app_role` enum in a NEW migration
 *      (`alter type public.app_role add value 'conducteur_travaux';`),
 *   3. grant it permissions in PERMISSIONS,
 *   4. describe it in docs/business-rules.md.
 */
export const ROLES = ['admin', 'member'] as const

export type Role = (typeof ROLES)[number]

/**
 * Permission -> roles allowed. Name permissions after business actions (`<area>:<action>`),
 * never after screens. Anything not listed here is denied (default deny).
 */
export const PERMISSIONS = {
  // EXAMPLE permissions for the `notes` module: replace them with your app's own.
  'notes:read-own': ['admin', 'member'],
  'notes:write-own': ['admin', 'member'],
  'notes:read-all': ['admin'],
  // Managing accounts and who has which role is always admin-only.
  'users:manage': ['admin'],
  'access:manage-roles': ['admin'],
} as const satisfies Record<string, readonly Role[]>

export type Permission = keyof typeof PERMISSIONS

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value)
}

/** Keeps only known roles, without duplicates. Unknown values (old or mistyped roles) grant nothing. */
export function toRoles(values: readonly unknown[]): Role[] {
  return [...new Set(values.filter(isRole))]
}

export function can(roles: readonly Role[], permission: Permission): boolean {
  const allowed: readonly Role[] = PERMISSIONS[permission] ?? []
  return roles.some(role => allowed.includes(role))
}

/** Every permission granted by a set of roles (sent to the UI to adapt what it shows). */
export function permissionsOf(roles: readonly Role[]): Permission[] {
  return (Object.keys(PERMISSIONS) as Permission[]).filter(permission => can(roles, permission))
}
