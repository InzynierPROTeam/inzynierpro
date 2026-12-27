import { Button } from '@inzpro/ui/components/button'
import { Dialog } from '@inzpro/ui/components/dialog'
import { useState } from 'react'

import { useFinishAttemptMutation } from '../hooks/useFinishAttemptMutation'
import { attemptQuestionRouteApi } from '../utils'
import { FinishAttemptDialogContent } from './FinishAttemptDialogContent'

export const FinishAttemptButton = () => {
  const { attemptId } = attemptQuestionRouteApi.useParams()
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const finishAttempt = useFinishAttemptMutation(attemptId)

  const requestFinish = () =>
    finishAttempt.needsConfirmation ? setIsConfirmOpen(true) : void finishAttempt.finish()

  return (
    <>
      <Button
        disabled={finishAttempt.isPending}
        onClick={requestFinish}
      >
        Zakończ egzamin
      </Button>
      <Dialog
        open={isConfirmOpen}
        onOpenChange={setIsConfirmOpen}
      >
        <FinishAttemptDialogContent
          isPending={finishAttempt.isPending}
          onFinish={finishAttempt.finish}
        />
      </Dialog>
    </>
  )
}
