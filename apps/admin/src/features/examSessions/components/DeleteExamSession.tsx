import { ChamberRecordUsed } from '@inzpro/api-contracts/modules/admin-chambers/errors'
import type { ManagedExamSession } from '@inzpro/api-contracts/modules/admin-chambers/responses'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { Schema } from 'effect'
import { ActionDialog } from '~admin/components/ActionDialog'
import { m } from '~admin/paraglide/messages.js'

import { useDeleteExamSessionMutation } from '../hooks/useDeleteExamSessionMutation'

type DeleteExamSessionProps = { session: ManagedExamSession }

export const DeleteExamSession = ({ session }: DeleteExamSessionProps) => {
  const mutation = useDeleteExamSessionMutation()

  const remove = () =>
    void toast.promise(mutation.mutateAsync({ params: { sessionId: session.id } }), {
      loading: { title: m['chambers.saving']() },
      success: { title: m['chambers.deleted']() },
      error: error => ({
        title: Schema.is(ChamberRecordUsed)(error) ? m['chambers.used']() : m['chambers.error'](),
      }),
    })

  return (
    <ActionDialog
      title={m['examSessions.delete']()}
      description={m['examSessions.deleteHint']({ name: session.name })}
    >
      {() => (
        <Button
          variant="destructive"
          disabled={mutation.isPending}
          onClick={remove}
        >
          {m['examSessions.delete']()}
        </Button>
      )}
    </ActionDialog>
  )
}
