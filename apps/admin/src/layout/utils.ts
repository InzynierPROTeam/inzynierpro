import {
  hasPermission,
  workItemsHandlePermission,
  teamManagePermission,
  type UserAccess,
  type Permission,
} from '@inzpro/domain/common/permission'
import type { LinkProps } from '@tanstack/react-router'
import { House, Inbox, type LucideIcon, Users } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'

export type NavigationSection = {
  to: NonNullable<LinkProps['to']>
  label: () => string
  icon: LucideIcon
  permission?: Permission
}

export const navigationSections: ReadonlyArray<NavigationSection> = [
  { to: '/', label: m['nav.start'], icon: House },
  { to: '/work', label: m['work.title'], icon: Inbox, permission: workItemsHandlePermission },
  { to: '/team', label: m['nav.team'], icon: Users, permission: teamManagePermission },
]

export const visibleSections = (
  access: UserAccess,
  sections: ReadonlyArray<NavigationSection> = navigationSections,
) =>
  sections.filter(({ permission }) => permission === undefined || hasPermission(access, permission))
