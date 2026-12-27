import type { UserId } from '@inzpro/domain/modules/identity/user'
import { submissionKeys } from '@inzpro/queries/modules/submissions/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { sendExamFeedbackDismissal } from '../actions'
import { replaceExamFeedbackPart } from '../utils'

export const useDismissExamFeedbackMutation = (userId: UserId) => {
  const client = useQueryClient()

  return useMutation({
    mutationFn: sendExamFeedbackDismissal,
    onSuccess: (dismissed, { params }) =>
      client.setQueriesData(
        { queryKey: submissionKeys.examFeedback(userId, params.qualificationPathId) },
        replaceExamFeedbackPart(dismissed),
      ),
  })
}
