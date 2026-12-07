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
import { useState } from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import { useDismissExamFeedback } from '~platform/features/submissions/hooks/useDismissExamFeedback'
import {
  examFeedbackTitles,
  firstPromptedExamFeedback,
  hasExamFeedbackAnswers,
} from '~platform/features/submissions/utils'
import { apiHttpClient } from '~platform/lib/api-client'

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
          select: firstPromptedExamFeedback,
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
    selectedPath,
  } = onboardedRouteApi.useRouteContext()

  const [isOpen, setIsOpen] = useState(true)
  const mutation = useDismissExamFeedback(user.id)

  const dismiss = () => {
    setIsOpen(false)
    mutation.mutate({
      params: { qualificationPathId: selectedPath.id, examPart: feedback.examPart },
      payload: { examSessionId: feedback.examSession.id },
    })
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={open => !open && dismiss()}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{examFeedbackTitles[feedback.examPart]}</DialogTitle>
          <DialogDescription>
            {feedback.examSession.name}. Krótka ankieta o egzaminie i o tym, jak pomogła Ci
            platforma.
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
