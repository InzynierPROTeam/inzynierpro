import {
  sourcesManagePermission,
  chambersManagePermission,
  contentEditPermission,
  contentPublishPermission,
  contentVerifyPermission,
  workItemsHandlePermission,
  teamManagePermission,
  type Permission,
} from '@inzpro/domain/common/permission'
import { adminRole, staffRole, userRole, type UserRole } from '@inzpro/domain/common/role'
import { getRouteApi } from '@tanstack/react-router'
import { m } from '~admin/paraglide/messages.js'

export const staffRouteApi = getRouteApi('/_authenticated/_staff')

export const noAccessRouteApi = getRouteApi('/_authenticated/no-access')

export const roleNames = {
  [userRole]: m['roles.user'],
  [staffRole]: m['roles.staff'],
  [adminRole]: m['roles.admin'],
} satisfies Record<UserRole, () => string>

export const permissionNames = {
  [sourcesManagePermission]: m['sources.manage'],
  [workItemsHandlePermission]: m['permissions.workItems'],
  [teamManagePermission]: m['permissions.teamManage'],
  [chambersManagePermission]: m['permissions.chambersManage'],
  [contentEditPermission]: m['permissions.contentEdit'],
  [contentVerifyPermission]: m['permissions.contentVerify'],
  [contentPublishPermission]: m['permissions.contentPublish'],
} satisfies Record<Permission, () => string>
