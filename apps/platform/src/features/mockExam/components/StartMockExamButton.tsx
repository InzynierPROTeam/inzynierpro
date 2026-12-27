import type { StartMockExamAttemptError } from '@inzpro/api-client/modules/mock-exams'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { Match } from 'effect'
import { constVoid } from 'effect/Function'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { startAttempt } from '../actions'
import { useStartMockExamMutation } from '../hooks/useStartMockExamMutation'
import { unavailableMessages } from '../utils'

export const StartMockExamButton = () => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const mutation = useStartMockExamMutation(user.id, startAttempt)

  const startExam = () =>
    toast
      .promise(mutation.mutateAsync({ params: { qualificationPathId: selectedPath.id } }), {
        loading: { title: 'Losowanie pytań egzaminu…' },
        success: { title: 'Egzamin został rozpoczęty.' },
        error: (error: StartMockExamAttemptError) => ({
          title: Match.value(error).pipe(
            Match.tag('MockExamUnavailable', ({ reason }) => unavailableMessages[reason]),
            Match.orElse(() => 'Nie udało się rozpocząć egzaminu. Spróbuj ponownie.'),
          ),
        }),
      })
      .catch(constVoid)

  return (
    <Button
      disabled={mutation.isPending}
      onClick={startExam}
    >
      Rozpocznij egzamin
    </Button>
  )
}
