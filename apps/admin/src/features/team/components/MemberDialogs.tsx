import type { TeamMember } from '@inzpro/api-contracts/modules/staff/responses'

import { EditAccessDialog } from './EditAccessDialog'
import { RemoveMemberDialog } from './RemoveMemberDialog'

export const editAccessDialog = 'editAccess'
export const removeDialog = 'remove'

export type MemberDialog = typeof editAccessDialog | typeof removeDialog

type MemberDialogsProps = {
  member: TeamMember
  dialog: MemberDialog | undefined
  onClose: VoidFunction
}

export const MemberDialogs: React.FC<MemberDialogsProps> = ({ member, dialog, onClose }) => (
  <>
    <EditAccessDialog
      member={member}
      open={dialog === editAccessDialog}
      onClose={onClose}
    />
    <RemoveMemberDialog
      member={member}
      open={dialog === removeDialog}
      onClose={onClose}
    />
  </>
)
