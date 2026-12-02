import type { ExamFeedback } from '@inzpro/api-contracts/modules/submissions/responses'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { submissionKeys } from '@inzpro/queries/modules/submissions/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { sendExamFeedback } from '../actions'
import { replaceExamFeedbackPart } from '../utils'

export const useSaveExamFeedback = (userId: UserId, feedback: ExamFeedback) => {
  const client = useQueryClient()

  return useMutation({
    mutationFn: sendExamFeedback,
    scope: { id: `exam-feedback-${feedback.examSession.id}-${feedback.examPart}` },
    onSuccess: (saved, { params }) =>
      client.setQueriesData(
        { queryKey: submissionKeys.examFeedback(userId, params.qualificationPathId) },
        replaceExamFeedbackPart(saved),
      ),
  })
}
