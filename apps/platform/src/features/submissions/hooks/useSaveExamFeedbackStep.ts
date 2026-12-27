import type { ExamFeedbackAnswers } from '@inzpro/api-contracts/modules/submissions/requests'
import type { ExamFeedback } from '@inzpro/api-contracts/modules/submissions/responses'
import type { ExamFeedbackStep } from '@inzpro/domain/modules/submissions/exam-feedback'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { useSaveExamFeedbackMutation } from './useSaveExamFeedbackMutation'

export const useSaveExamFeedbackStep = (feedback: ExamFeedback) => {
  const { session, selectedPath } = onboardedRouteApi.useRouteContext()
  const mutation = useSaveExamFeedbackMutation(session.user.id, feedback)

  return (step: ExamFeedbackStep, answers: Partial<ExamFeedbackAnswers>) =>
    mutation.mutateAsync({
      params: { qualificationPathId: selectedPath.id, examPart: feedback.examPart },
      payload: {
        examSessionId: feedback.examSession.id,
        step,
        answers: { ...feedback.answers, ...answers },
      },
    })
}
