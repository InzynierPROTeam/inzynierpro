import type { TeamMember } from '@inzpro/api-contracts/modules/staff/responses'
import { DataTableActions } from '@inzpro/ui/components/data-table/cells'

import { memberActionsLabel } from '../utils'
import { MemberActionItems, MemberActions } from './MemberActions'

type TeamMemberRowMenuProps = {
  member: TeamMember
}

export const TeamMemberRowMenu: React.FC<TeamMemberRowMenuProps> = ({ member }) => (
  <MemberActions member={member}>
    <DataTableActions label={memberActionsLabel(member)}>
      <MemberActionItems />
    </DataTableActions>
  </MemberActions>
)
