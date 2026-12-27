import { Schema } from 'effect'

import { isAdmin, staffRole, userRole, type UserRole } from './role.js'

export const sourcesManagePermission = 'sources:manage'
export const teamManagePermission = 'team:manage'
export const chambersManagePermission = 'chambers:manage'

export const workItemsHandlePermission = 'work_items:handle'
export const contentEditPermission = 'content:edit'
export const contentVerifyPermission = 'content:verify'
export const contentPublishPermission = 'content:publish'

export const contentPermissions = [
  contentEditPermission,
  contentVerifyPermission,
  contentPublishPermission,
] as const

export const allPermissions = [
  sourcesManagePermission,
  teamManagePermission,
  chambersManagePermission,
  workItemsHandlePermission,
  ...contentPermissions,
] as const

export const Permission = Schema.Literals(allPermissions)

export type Permission = typeof Permission.Type

export type UserAccess = {
  readonly role: UserRole
  readonly permissions: ReadonlyArray<Permission>
}

export const noTeamAccess: UserAccess = { role: userRole, permissions: [] }

export const hasPermission = (access: UserAccess, permission: Permission) =>
  isAdmin(access) || (access.role === staffRole && access.permissions.includes(permission))

export const hasContentAccess = (access: UserAccess) =>
  contentPermissions.some(permission => hasPermission(access, permission))
