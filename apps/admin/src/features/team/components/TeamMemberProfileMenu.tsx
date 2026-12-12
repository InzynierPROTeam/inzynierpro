import type { TeamMember } from '@inzpro/api-contracts/modules/staff/responses'
import { SectionHeaderActions } from '@inzpro/ui/components/section-header'
import { ActionMenu } from '~admin/components/ActionMenu'

import { memberActionsLabel } from '../utils'
import { MemberActionItems, MemberActions } from './MemberActions'

type TeamMemberProfileMenuProps = {
  member: TeamMember
}

export const TeamMemberProfileMenu: React.FC<TeamMemberProfileMenuProps> = ({ member }) => (
  <MemberActions member={member}>
    <SectionHeaderActions>
      <ActionMenu label={memberActionsLabel(member)}>
        <MemberActionItems />
      </ActionMenu>
    </SectionHeaderActions>
  </MemberActions>
)
