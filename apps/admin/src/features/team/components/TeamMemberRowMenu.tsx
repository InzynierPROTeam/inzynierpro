import type { TeamMember } from '@inzpro/api-contracts/modules/staff/responses'
import { DataTableActions } from '@inzpro/ui/components/data-table/cells'
import { DropdownMenuItem } from '@inzpro/ui/components/dropdown-menu'
import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { TableDetailsLink } from '~admin/components/DefaultDataTable'
import { m } from '~admin/paraglide/messages.js'

import { memberActionsLabel } from '../utils'
import { MemberActionItems, MemberActions } from './MemberActions'

type TeamMemberRowMenuProps = {
  member: TeamMember
}

export const TeamMemberRowMenu: React.FC<TeamMemberRowMenuProps> = ({ member }) => {
  const link = (
    <Link
      to="/team/$userId"
      params={{ userId: member.userId }}
    />
  )

  return (
    <MemberActions
      member={member}
      fallback={<TableDetailsLink link={link} />}
    >
      <DataTableActions label={memberActionsLabel(member)}>
        <DropdownMenuItem render={link}>
          <ChevronRight />
          {m['table.viewDetails']()}
        </DropdownMenuItem>
        <MemberActionItems />
      </DataTableActions>
    </MemberActions>
  )
}
