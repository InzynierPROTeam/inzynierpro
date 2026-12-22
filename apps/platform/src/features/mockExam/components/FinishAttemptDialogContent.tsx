import { mockExamAttemptQueryOptions } from '@inzpro/queries/modules/mock-exams/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@inzpro/ui/components/dialog'
import { CircleDashed, Clock } from 'lucide-react'
import type React from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { useHydratedQueryData } from '~platform/hooks/useHydratedQueryData'
import { apiHttpClient } from '~platform/lib/api-client'

import { attemptQuestionRouteApi, openQuestionsOf } from '../utils'

type FinishAttemptDialogContentProps = Pick<
  React.ComponentProps<typeof DialogContent>,
  'finalFocus'
> & {
  isPending: boolean
  onFinish: () => void
}

export const FinishAttemptDialogContent: React.FC<FinishAttemptDialogContentProps> = ({
  isPending,
  onFinish,
  finalFocus,
}) => {
  const {
    selectedPath,
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const { attemptId } = attemptQuestionRouteApi.useParams()

  const { unanswered, flagged } =
    useHydratedQueryData({
      ...mockExamAttemptQueryOptions(apiHttpClient, user.id, {
        params: { qualificationPathId: selectedPath.id, attemptId },
      }),
      select: openQuestionsOf,
    }) ?? openQuestionsOf(null)

  return (
    <DialogContent finalFocus={finalFocus}>
      <DialogHeader>
        <DialogTitle>Zakończyć egzamin?</DialogTitle>
        <DialogDescription>
          Masz jeszcze pytania bez odpowiedzi albo odłożone na później. Po zakończeniu nie zmienisz
          już odpowiedzi, a pytania bez odpowiedzi liczą się jako błędne.
        </DialogDescription>
      </DialogHeader>
      <ul className="flex flex-col gap-2">
        {unanswered > 0 && (
          <li className="flex items-center gap-2">
            <CircleDashed
              aria-hidden
              className="text-muted-foreground size-4"
            />
            Bez odpowiedzi: <span className="font-medium tabular-nums">{unanswered}</span>
          </li>
        )}
        {flagged > 0 && (
          <li className="flex items-center gap-2">
            <Clock
              aria-hidden
              className="text-primary size-4"
            />
            Do powrotu: <span className="font-medium tabular-nums">{flagged}</span>
          </li>
        )}
      </ul>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>Wróć do egzaminu</DialogClose>
        <Button
          disabled={isPending}
          onClick={onFinish}
        >
          Zakończ i zobacz wynik
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
