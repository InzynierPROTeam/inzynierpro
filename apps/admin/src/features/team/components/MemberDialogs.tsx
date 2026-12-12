import type { TeamMember } from '@inzpro/api-contracts/modules/staff/responses'

import { EditAccessDialog } from './EditAccessDialog'
import { RemoveMemberDialog } from './RemoveMemberDialog'

export type MemberDialog = 'editAccess' | 'remove'

type MemberDialogsProps = {
  member: TeamMember
  dialog: MemberDialog | undefined
  onClose: VoidFunction
}

export const MemberDialogs: React.FC<MemberDialogsProps> = ({ member, dialog, onClose }) => (
  <>
    <EditAccessDialog
      member={member}
      open={dialog === 'editAccess'}
      onClose={onClose}
    />
    <RemoveMemberDialog
      member={member}
      open={dialog === 'remove'}
      onClose={onClose}
    />
  </>
)
