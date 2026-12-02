import type { ExamFeedback } from '@inzpro/api-contracts/modules/submissions/responses'
import { Button } from '@inzpro/ui/components/button'
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@inzpro/ui/components/card'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { toast } from '@inzpro/ui/components/toast'
import { Link } from '@tanstack/react-router'
import { ClipboardCheck } from 'lucide-react'
import type React from 'react'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { useDismissExamFeedback } from '~platform/features/submissions/hooks/useDismissExamFeedback'
import {
  examFeedbackErrorMessage,
  examFeedbackTitles,
  hasExamFeedbackAnswers,
} from '~platform/features/submissions/utils'

type ExamFeedbackTileProps = {
  feedback: ExamFeedback
}

export const ExamFeedbackTile: React.FC<ExamFeedbackTileProps> = ({ feedback }) => {
  const { session, selectedPath } = onboardedRouteApi.useRouteContext()
  const dismissal = useDismissExamFeedback(session.user.id)
  const title = examFeedbackTitles[feedback.examPart]

  const dismiss = () =>
    dismissal.mutate(
      {
        params: { qualificationPathId: selectedPath.id, examPart: feedback.examPart },
        payload: { examSessionId: feedback.examSession.id },
      },
      {
        onError: error =>
          toast.add({
            type: 'error',
            title: examFeedbackErrorMessage(
              error,
              'Nie udało się ukryć ankiety. Spróbuj ponownie.',
            ),
          }),
      },
    )

  return (
    <Card
      role="region"
      aria-label={title}
      className="col-span-full"
    >
      <CardHeader>
        <IconWrapper size="sm">
          <ClipboardCheck />
        </IconWrapper>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        <CardDescription>
          {feedback.examSession.name}. Krótka ankieta o egzaminie i o tym, jak pomogła Ci platforma.
          Każde pytanie możesz pominąć.
        </CardDescription>
      </CardHeader>
      <CardFooter className="flex-wrap gap-2">
        <Button
          nativeButton={false}
          render={
            <Link
              to="/ankieta-po-egzaminie"
              search={{ egzamin: feedback.examPart }}
            />
          }
        >
          {hasExamFeedbackAnswers(feedback) ? 'Wróć do ankiety' : 'Wypełnij ankietę'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={dismiss}
          disabled={dismissal.isPending}
        >
          Ukryj ankietę
        </Button>
      </CardFooter>
    </Card>
  )
}
