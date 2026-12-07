import type { ExamFeedback } from '@inzpro/api-contracts/modules/submissions/responses'
import { examFeedbackQueryOptions } from '@inzpro/queries/modules/submissions/queries'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { Link } from '@tanstack/react-router'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'
import {
  examPartLabels,
  hasExamFeedbackAnswers,
  examFeedbacksAfterExam,
} from '~platform/features/submissions/utils'
import { apiHttpClient } from '~platform/lib/api-client'

export const ExamFeedbackHint = () => {
  const { session, selectedPath } = onboardedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper
      fallback={<ExamFeedbackHintSkeleton />}
      errorFallback={() => <ExamFeedbackHintError />}
    >
      <SuspenseQuery
        options={{
          ...examFeedbackQueryOptions(apiHttpClient, session.user.id, {
            params: { qualificationPathId: selectedPath.id },
          }),
          select: examFeedbacksAfterExam,
        }}
        isDataEmpty={offered => offered.length === 0}
        noDataFallback={null}
      >
        {offered =>
          offered.map(feedback => (
            <ExamFeedbackHintLink
              key={feedback.examPart}
              feedback={feedback}
            />
          ))
        }
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

type ExamFeedbackHintLinkProps = { feedback: ExamFeedback }

const ExamFeedbackHintLink: React.FC<ExamFeedbackHintLinkProps> = ({ feedback }) => (
  <Link
    to="/ankieta-po-egzaminie"
    search={{ egzamin: feedback.examPart }}
    className="relative z-10 w-fit text-xs font-medium underline underline-offset-2"
  >
    {examPartLabels[feedback.examPart]} za Tobą -{' '}
    {hasExamFeedbackAnswers(feedback) ? 'wróć do ankiety' : 'wypełnij ankietę'}
  </Link>
)

const ExamFeedbackHintSkeleton = () => (
  <TextSkeleton
    size="xs"
    className="w-40"
    variant="primary-foreground"
  />
)

const ExamFeedbackHintError = () => (
  <p className="text-xs text-current/70">Błąd wczytywania ankiety</p>
)
