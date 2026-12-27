import type { AbandonMockExamAttemptError } from '@inzpro/api-client/modules/mock-exams'
import { Button } from '@inzpro/ui/components/button'
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@inzpro/ui/components/dialog'
import { toast } from '@inzpro/ui/components/toast'
import { constVoid } from 'effect/Function'
import type React from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { useAbandonExamMutation } from '../hooks/useAbandonExamMutation'
import { attemptQuestionRouteApi, endAttemptErrorMessage } from '../utils'

type AbandonAttemptDialogContentProps = Pick<
  React.ComponentProps<typeof DialogContent>,
  'finalFocus'
>

export const AbandonAttemptDialogContent: React.FC<AbandonAttemptDialogContentProps> = ({
  finalFocus,
}) => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()

  const { attemptId } = attemptQuestionRouteApi.useParams()
  const params = { qualificationPathId: selectedPath.id, attemptId }

  const mutation = useAbandonExamMutation(attemptId)

  const abandon = () =>
    toast
      .promise(mutation.mutateAsync({ params }), {
        loading: { title: 'Porzucanie egzaminu…' },
        success: { title: 'Egzamin został porzucony.' },
        error: (error: AbandonMockExamAttemptError | Error) => ({
          title: endAttemptErrorMessage(
            error,
            'Nie udało się porzucić egzaminu. Spróbuj ponownie.',
          ),
        }),
      })
      .catch(constVoid)

  return (
    <DialogContent finalFocus={finalFocus}>
      <DialogHeader>
        <DialogTitle>Porzucić egzamin?</DialogTitle>
        <DialogDescription>
          Egzamin nie zostanie oceniony ani zapisany w historii, a Twoje odpowiedzi nie trafią do
          powtórek. Tego nie da się cofnąć.
        </DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Wróć do egzaminu</DialogClose>
        <Button
          variant="destructive"
          disabled={mutation.isPending}
          onClick={abandon}
        >
          Porzuć bez wyniku
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
