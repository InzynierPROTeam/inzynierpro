import type { ExamFeedback } from '@inzpro/api-contracts/modules/submissions/responses'
import { examFeedbackQueryOptions } from '@inzpro/queries/modules/submissions/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@inzpro/ui/components/dialog'
import { Link } from '@tanstack/react-router'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import {
  examFeedbackTitles,
  hasExamFeedbackAnswers,
  firstOfferedExamFeedback,
} from '~platform/features/submissions/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { useExamFeedbackPromptDismissed } from '../hooks/useExamFeedbackPromptDismissed'
import { examFeedbackPromptStore } from '../stores'

export const ExamFeedbackPrompt = () => {
  const { session, selectedPath } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper
      fallback={null}
      errorFallback={() => null}
    >
      <SuspenseQuery
        options={{
          ...examFeedbackQueryOptions(apiHttpClient, session.user.id, {
            params: { qualificationPathId: selectedPath.id },
          }),
          select: firstOfferedExamFeedback,
        }}
        isDataEmpty={(feedback): feedback is undefined => feedback === undefined}
        noDataFallback={null}
      >
        {feedback => <ExamFeedbackPromptDialog feedback={feedback} />}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

type ExamFeedbackPromptDialogProps = { feedback: ExamFeedback }

const ExamFeedbackPromptDialog: React.FC<ExamFeedbackPromptDialogProps> = ({ feedback }) => {
  const {
    session: { user },
  } = onboardedRouteApi.useRouteContext()

  const dismissed = useExamFeedbackPromptDismissed(
    user.id,
    feedback.examSession.id,
    feedback.examPart,
  )

  const dismiss = () =>
    examFeedbackPromptStore.dismiss(user.id, feedback.examSession.id, feedback.examPart)

  return (
    <Dialog
      open={!dismissed}
      onOpenChange={open => !open && dismiss()}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{examFeedbackTitles[feedback.examPart]}</DialogTitle>
          <DialogDescription>
            {feedback.examSession.name}. Krótka ankieta o egzaminie i o tym, jak pomogła Ci
            platforma. Każde pytanie możesz pominąć.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="ghost"
            onClick={dismiss}
          >
            Nie teraz
          </Button>
          <Button
            nativeButton={false}
            render={
              <Link
                to="/ankieta-po-egzaminie"
                search={{ egzamin: feedback.examPart }}
                onClick={dismiss}
              />
            }
          >
            {hasExamFeedbackAnswers(feedback) ? 'Wróć do ankiety' : 'Wypełnij ankietę'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
