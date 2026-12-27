import type { WorkRedaction } from '@inzpro/api-contracts/modules/work-items/responses'
import type { Uuid } from '@inzpro/domain/common/id'
import { Button } from '@inzpro/ui/components/button'
import { useState, useTransition } from 'react'
import { ActionDialog } from '~admin/components/ActionDialog'
import { m } from '~admin/paraglide/messages.js'
import { formatTime } from '~admin/utils/format-time'

import { getOriginal } from '../actions'
import { useRestoreFieldMutation } from '../hooks/useRestoreFieldMutation'
import { showWorkProgress, detailRoute } from '../utils'

type RestoreProps = { redaction: WorkRedaction }

export const Restore = ({ redaction }: RestoreProps) => (
  <ActionDialog
    title={m['work.view']()}
    description={m['work.expires']() + ' ' + formatTime(redaction.expiresAt)}
  >
    {close => (
      <Original
        redactionId={redaction.id}
        close={close}
      />
    )}
  </ActionDialog>
)

type OriginalProps = { redactionId: Uuid; close: () => void }

const Original = ({ redactionId, close }: OriginalProps) => {
  const params = detailRoute.useParams()
  const mutation = useRestoreFieldMutation()
  const [revealed, setRevealed] = useState('')
  const [failed, setFailed] = useState(false)
  const [loading, startTransition] = useTransition()

  const reveal = () =>
    startTransition(async () => {
      setFailed(false)

      await getOriginal({ params: { ...params, redactionId } }).then(
        result => setRevealed(result.original),
        () => setFailed(true),
      )
    })

  const restore = () =>
    showWorkProgress(
      mutation.mutateAsync({ params, payload: { redactionId } }, { onSuccess: close }),
    )

  return (
    <div className="flex flex-col gap-3">
      {failed && (
        <p
          role="alert"
          className="text-destructive"
        >
          {m['work.error']()}
        </p>
      )}
      {revealed ? (
        <p className="break-words whitespace-pre-wrap">{revealed}</p>
      ) : (
        <Button
          variant="outline"
          disabled={loading || mutation.isPending}
          onClick={reveal}
        >
          {m['work.view']()}
        </Button>
      )}
      <Button
        disabled={loading || mutation.isPending}
        onClick={restore}
      >
        {m['work.restore']()}
      </Button>
    </div>
  )
}
