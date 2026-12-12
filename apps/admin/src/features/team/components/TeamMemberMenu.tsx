import type { TeamMember } from '@inzpro/api-contracts/modules/staff/responses'
import { DataTableActions } from '@inzpro/ui/components/data-table/cells'
import { DropdownMenuItem } from '@inzpro/ui/components/dropdown-menu'
import { Pencil, UserMinus } from 'lucide-react'
import { useState } from 'react'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'

import { canChangeMember, memberName } from '../utils'
import { MemberDialogs, type MemberDialog } from './MemberDialogs'

type TeamMemberMenuProps = {
  member: TeamMember
}

export const TeamMemberMenu: React.FC<TeamMemberMenuProps> = ({ member }) => {
  const { session } = staffRouteApi.useRouteContext()
  const [dialog, setDialog] = useState<MemberDialog>()

  if (!canChangeMember(session, member)) {
    return null
  }

  return (
    <>
      <DataTableActions label={m['team.actionsOf']({ name: memberName(member) })}>
        <DropdownMenuItem onClick={() => setDialog('editAccess')}>
          <Pencil />
          {m['team.editAccess']()}
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          onClick={() => setDialog('remove')}
        >
          <UserMinus />
          {m['team.remove']()}
        </DropdownMenuItem>
      </DataTableActions>
      <MemberDialogs
        member={member}
        dialog={dialog}
        onClose={() => setDialog(undefined)}
      />
    </>
  )
}
