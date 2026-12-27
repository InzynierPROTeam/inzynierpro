import {
  sourcesManagePermission,
  hasPermission,
  workItemsHandlePermission,
  teamManagePermission,
  contentPermissions,
  type UserAccess,
  type Permission,
} from '@inzpro/domain/common/permission'
import type { LinkProps } from '@tanstack/react-router'
import {
  Library,
  ClipboardList,
  FileClock,
  House,
  Inbox,
  ListChecks,
  type LucideIcon,
  MessageSquareText,
  Route,
  ScrollText,
  Tags,
  Users,
} from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'

export type NavigationSection = {
  to: NonNullable<LinkProps['to']>
  label: () => string
  icon: LucideIcon
  permissions?: ReadonlyArray<Permission>
}

export const navigationSections: ReadonlyArray<NavigationSection> = [
  { to: '/', label: m['nav.start'], icon: House },
  {
    to: '/content/written-questions',
    label: m['writtenContent.questions'],
    icon: ClipboardList,
    permissions: contentPermissions,
  },
  {
    to: '/content/oral-questions',
    label: m['oralContent.questions'],
    icon: MessageSquareText,
    permissions: contentPermissions,
  },
  {
    to: '/content/knowledge-checks',
    label: m['knowledgeCheckContent.title'],
    icon: ListChecks,
    permissions: contentPermissions,
  },
  {
    to: '/sources',
    label: m['sources.title'],
    icon: Library,
    permissions: [sourcesManagePermission],
  },
  {
    to: '/syllabi',
    label: m['syllabi.title'],
    icon: ScrollText,
    permissions: [sourcesManagePermission],
  },
  {
    to: '/oral-categories',
    label: m['oralCategories.title'],
    icon: Tags,
    permissions: [sourcesManagePermission],
  },
  {
    to: '/path-catalogue',
    label: m['pathCatalogue.title'],
    icon: Route,
    permissions: [sourcesManagePermission],
  },
  {
    to: '/mock-exam-blueprints',
    label: m['mockExamBlueprints.title'],
    icon: FileClock,
    permissions: [sourcesManagePermission],
  },
  { to: '/work', label: m['work.title'], icon: Inbox, permissions: [workItemsHandlePermission] },
  { to: '/team', label: m['nav.team'], icon: Users, permissions: [teamManagePermission] },
]

export const visibleSections = (
  access: UserAccess,
  sections: ReadonlyArray<NavigationSection> = navigationSections,
) =>
  sections.filter(
    ({ permissions }) =>
      permissions === undefined ||
      permissions.some(permission => hasPermission(access, permission)),
  )
