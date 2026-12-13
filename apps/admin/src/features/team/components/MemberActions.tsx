import type { TeamMember } from '@inzpro/api-contracts/modules/staff/responses'
import { DropdownMenuItem } from '@inzpro/ui/components/dropdown-menu'
import { Pencil, UserMinus } from 'lucide-react'
import { createContext, use, useState } from 'react'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'

import { canChangeMember } from '../utils'
import { MemberDialogs, type MemberDialog } from './MemberDialogs'

type MemberActionsContextValue = {
  openDialog: (dialog: MemberDialog) => void
}

const MemberActionsContext = createContext<MemberActionsContextValue | null>(null)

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

const useMemberActions = () => {
  const context = use(MemberActionsContext)

  if (!context) {
    throw new Error('MemberActionItems must be rendered inside MemberActions')
  }

  return context
}

export const MemberActionItems = () => {
  const { openDialog } = useMemberActions()

  return (
    <>
      <DropdownMenuItem onClick={() => openDialog('editAccess')}>
        <Pencil />
        {m['team.editAccess']()}
      </DropdownMenuItem>
      <DropdownMenuItem
        variant="destructive"
        onClick={() => openDialog('remove')}
      >
        <UserMinus />
        {m['team.remove']()}
      </DropdownMenuItem>
    </>
  )
}
