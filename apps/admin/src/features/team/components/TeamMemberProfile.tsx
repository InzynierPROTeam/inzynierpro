import type { TeamMember } from '@inzpro/api-contracts/modules/staff/responses'
import { isTeamRole } from '@inzpro/domain/common/role'
import { Empty, EmptyHeader, EmptyTitle } from '@inzpro/ui/components/empty'
import {
  SectionHeader,
  SectionHeaderActions,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { PermissionBadges, RoleBadge } from '~admin/features/staff/components/AccessBadges'
import { m } from '~admin/paraglide/messages.js'

import { memberName } from '../utils'
import { TeamMemberProfileMenu } from './TeamMemberProfileMenu'

type TeamMemberProfileProps = {
  member: TeamMember
}

const MemberAccess: React.FC<TeamMemberProfileProps> = ({ member }) => (
  <div className="flex flex-wrap items-center gap-2 pt-1">
    <RoleBadge role={member.role} />
    {isTeamRole(member.role) ? (
      <PermissionBadges
        role={member.role}
        permissions={member.permissions}
      />
    ) : (
      <p className="text-muted-foreground text-sm">{m['team.noAccess']()}</p>
    )}
  </div>
)

export const TeamMemberProfile: React.FC<TeamMemberProfileProps> = ({ member }) => (
  <SectionHeader>
    <SectionHeaderContent>
      <SectionHeaderTitle
        className="break-words"
        render={<h1 />}
      >
        {memberName(member)}
      </SectionHeaderTitle>
      <SectionHeaderDescription className="break-all">{member.email}</SectionHeaderDescription>
      <MemberAccess member={member} />
    </SectionHeaderContent>
    <TeamMemberProfileMenu member={member} />
  </SectionHeader>
)

export const TeamMemberProfileSkeleton = () => (
  <SectionHeader>
    <SectionHeaderContent>
      <Skeleton className="h-7 w-56 max-w-full" />
      <Skeleton className="h-6 w-64 max-w-full" />
      <Skeleton className="h-5 w-40 max-w-full" />
    </SectionHeaderContent>
    <SectionHeaderActions>
      <Skeleton className="size-8 rounded-4xl" />
    </SectionHeaderActions>
  </SectionHeader>
)

export const TeamMemberMissing = () => (
  <Empty role="alert">
    <EmptyHeader>
      <EmptyTitle>{m['team.memberNotFound']()}</EmptyTitle>
    </EmptyHeader>
  </Empty>
)
