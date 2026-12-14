import type { TeamMember } from '@inzpro/api-contracts/modules/staff/responses'
import { DropdownMenuItem } from '@inzpro/ui/components/dropdown-menu'
import { Pencil, UserMinus } from 'lucide-react'
import { useState } from 'react'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'

import { MemberActionsContext, useMemberActions } from '../hooks/useMemberActions'
import { canChangeMember } from '../utils'
import { editAccessDialog, MemberDialogs, removeDialog, type MemberDialog } from './MemberDialogs'

type MemberActionsProps = {
  member: TeamMember
  children: React.ReactNode
  fallback?: React.ReactNode
}

export const MemberActions: React.FC<MemberActionsProps> = ({
  member,
  children,
  fallback = null,
}) => {
  const { session } = staffRouteApi.useRouteContext()
  const [dialog, setDialog] = useState<MemberDialog>()

  if (!canChangeMember(session, member)) {
    return fallback
  }

  return (
    <MemberActionsContext value={{ openDialog: setDialog }}>
      {children}
      <MemberDialogs
        member={member}
        dialog={dialog}
        onClose={() => setDialog(undefined)}
      />
    </MemberActionsContext>
  )
}

export const MemberActionItems = () => {
  const { openDialog } = useMemberActions()

  return (
    <>
      <DropdownMenuItem onClick={() => openDialog(editAccessDialog)}>
        <Pencil />
        {m['team.editAccess']()}
      </DropdownMenuItem>
      <DropdownMenuItem
        variant="destructive"
        onClick={() => openDialog(removeDialog)}
      >
        <UserMinus />
        {m['team.remove']()}
      </DropdownMenuItem>
    </>
  )
}
