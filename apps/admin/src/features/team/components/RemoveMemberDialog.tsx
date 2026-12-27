import type { RemoveTeamMemberError } from '@inzpro/api-client/modules/staff'
import type { TeamMember } from '@inzpro/api-contracts/modules/staff/responses'
import { Button } from '@inzpro/ui/components/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@inzpro/ui/components/dialog'
import { toast } from '@inzpro/ui/components/toast'
import { Match } from 'effect'
import { LoaderCircle } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'

import { useRemoveMemberMutation } from '../hooks/useRemoveMemberMutation'
import { memberName } from '../utils'

type RemoveMemberDialogProps = {
  member: TeamMember
  open: boolean
  onClose: VoidFunction
}

export const RemoveMemberDialog: React.FC<RemoveMemberDialogProps> = ({
  member,
  open,
  onClose,
}) => {
  const mutation = useRemoveMemberMutation(onClose)

  const remove = () =>
    void toast.promise(mutation.mutateAsync({ params: { userId: member.userId } }), {
      loading: { title: m['team.removing']() },
      success: { title: m['team.removed']() },
      error: (error: RemoveTeamMemberError) => ({
        title: Match.value(error).pipe(
          Match.tag('LastAdminRequired', () => m['team.lastAdmin']()),
          Match.tag('AdminRoleRequired', () => m['team.adminRoleRequired']()),
          Match.tag('TeamMemberNotFound', () => m['team.memberNotFound']()),
          Match.orElse(() => m['team.removeFailed']()),
        ),
      }),
    })

  return (
    <Dialog
      open={open}
      onOpenChange={onClose}
    >
      <DialogContent closeLabel={m['common.close']()}>
        <DialogHeader>
          <DialogTitle>{m['team.removeTitle']()}</DialogTitle>
          <DialogDescription className="break-words">
            {m['team.removeDescription']({ name: memberName(member) })}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{m['common.cancel']()}</DialogClose>
          <Button
            variant="destructive"
            onClick={remove}
            disabled={mutation.isPending}
          >
            {mutation.isPending && <LoaderCircle className="animate-spin" />}
            {m['team.removeConfirm']()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
