import type { RetryMockExamAttemptError } from '@inzpro/api-client/modules/mock-exams'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  anotherAttemptInProgress,
  noRetryQuestions,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Button } from '@inzpro/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@inzpro/ui/components/card'
import { toast } from '@inzpro/ui/components/toast'
import { Match } from 'effect'
import { constVoid } from 'effect/Function'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { retryAttempt } from '../actions'
import { useStartMockExamMutation } from '../hooks/useStartMockExamMutation'
import { attemptSummaryRouteApi } from '../utils'

const retryUnavailableMessages = {
  [noRetryQuestions]: 'W tym podejściu nie ma już pytań do powtórki.',
  [anotherAttemptInProgress]: 'Zakończ trwające podejście, aby rozpocząć powtórkę.',
}

type RetryIncorrectAnswersCardProps = { questionCount: QuestionCount }

export const RetryIncorrectAnswersCard = ({ questionCount }: RetryIncorrectAnswersCardProps) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { attemptId } = attemptSummaryRouteApi.useParams()
  const mutation = useStartMockExamMutation(user.id, retryAttempt)

  const startRetry = () =>
    toast
      .promise(
        mutation.mutateAsync({ params: { qualificationPathId: selectedPath.id, attemptId } }),
        {
          loading: { title: 'Przygotowywanie powtórki…' },
          error: (error: RetryMockExamAttemptError) => ({
            title: Match.value(error).pipe(
              Match.tag(
                'MockExamRetryUnavailable',
                ({ reason }) => retryUnavailableMessages[reason],
              ),
              Match.orElse(() => 'Nie udało się rozpocząć powtórki. Spróbuj ponownie.'),
            ),
          }),
        },
      )
      .catch(constVoid)

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Egzamin aż do skutku</h2>
        </CardTitle>
        <CardDescription>
          Pytania do powtórki: {questionCount}. Wróć do błędnych i pominiętych odpowiedzi.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button
          variant="outline"
          onClick={startRetry}
          disabled={mutation.isPending}
        >
          Powtórz pytania
        </Button>
      </CardContent>
    </Card>
  )
}
