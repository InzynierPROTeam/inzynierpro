import {
  sourcesManagePermission,
  chambersManagePermission,
  hasPermission,
  workItemsHandlePermission,
  teamManagePermission,
  contentPermissions,
  contentPublishPermission,
  contentEditPermission,
  contentVerifyPermission,
  type UserAccess,
  type Permission,
} from '@inzpro/domain/common/permission'
import type { LinkProps } from '@tanstack/react-router'
import {
  BadgeCheck,
  Building2,
  CalendarDays,
  Contact,
  Milestone,
  NotebookPen,
  Send,
  GraduationCap,
  Ruler,
  Library,
  ClipboardList,
  FileClock,
  House,
  Inbox,
  ListChecks,
  type LucideIcon,
  MessageSquareText,
  Plug,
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

export type NavigationGroup = {
  label?: () => string
  sections: ReadonlyArray<NavigationSection>
}

export const navigationGroups: ReadonlyArray<NavigationGroup> = [
  {
    sections: [
      {
        to: '/',
        label: m['nav.start'],
        icon: House,
      },
    ],
  },
  {
    label: m['nav.written'],
    sections: [
      {
        to: '/content/written-questions',
        label: m['writtenContent.questions'],
        icon: ClipboardList,
        permissions: contentPermissions,
      },
    ],
  },
  {
    label: m['nav.oral'],
    sections: [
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
        to: '/oral-categories',
        label: m['oralCategories.title'],
        icon: Tags,
        permissions: [sourcesManagePermission],
      },
    ],
  },
  {
    label: m['nav.sources'],
    sections: [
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
        to: '/candidates',
        label: m['candidates.title'],
        icon: NotebookPen,
        permissions: [contentEditPermission],
      },
      {
        to: '/ai-work',
        label: m['aiWork.title'],
        icon: ListChecks,
        permissions: contentPermissions,
      },
      {
        to: '/image-requests',
        label: m['images.title'],
        icon: Ruler,
        permissions: [contentVerifyPermission],
      },
      {
        to: '/publication-batches',
        label: m['publicationBatches.title'],
        icon: Send,
        permissions: [contentPublishPermission],
      },
      {
        to: '/editorial-guidelines',
        label: m['guidelines.title'],
        icon: NotebookPen,
        permissions: contentPermissions,
      },
    ],
  },
  {
    label: m['nav.exams'],
    sections: [
      {
        to: '/path-catalogue',
        label: m['pathCatalogue.title'],
        icon: Route,
        permissions: [sourcesManagePermission],
      },
      {
        to: '/specializations',
        label: m['pathCatalogue.specializations'],
        icon: GraduationCap,
        permissions: [sourcesManagePermission],
      },
      {
        to: '/qualification-kinds',
        label: m['pathCatalogue.kinds'],
        icon: BadgeCheck,
        permissions: [sourcesManagePermission],
      },
      {
        to: '/qualification-scopes',
        label: m['pathCatalogue.scopes'],
        icon: Ruler,
        permissions: [sourcesManagePermission],
      },
      {
        to: '/mock-exam-blueprints',
        label: m['mockExamBlueprints.title'],
        icon: FileClock,
        permissions: [sourcesManagePermission],
      },
    ],
  },
  {
    label: m['nav.chambers'],
    sections: [
      {
        to: '/exam-sessions',
        label: m['examSessions.title'],
        icon: CalendarDays,
        permissions: [chambersManagePermission],
      },
      {
        to: '/chambers',
        label: m['chambers.title'],
        icon: Building2,
        permissions: [chambersManagePermission],
      },
      {
        to: '/chamber-contacts',
        label: m['contacts.title'],
        icon: Contact,
        permissions: [chambersManagePermission],
      },
      {
        to: '/chamber-process',
        label: m['process.title'],
        icon: Milestone,
        permissions: [chambersManagePermission],
      },
    ],
  },
  {
    label: m['nav.support'],
    sections: [
      {
        to: '/work',
        label: m['work.title'],
        icon: Inbox,
        permissions: [workItemsHandlePermission],
      },
      {
        to: '/team',
        label: m['nav.team'],
        icon: Users,
        permissions: [teamManagePermission],
      },
      {
        to: '/connected-apps',
        label: m['connectedApps.title'],
        icon: Plug,
      },
    ],
  },
]

export const navigationSections = navigationGroups.flatMap(({ sections }) => sections)

export const visibleSections = (
  access: UserAccess,
  sections: ReadonlyArray<NavigationSection> = navigationSections,
) =>
  sections.filter(
    ({ permissions }) =>
      permissions === undefined ||
      permissions.some(permission => hasPermission(access, permission)),
  )

export const visibleGroups = (access: UserAccess) =>
  navigationGroups.flatMap(group => {
    const sections = visibleSections(access, group.sections)

    return sections.length > 0 ? [{ ...group, sections }] : []
  })
