import type { ExamFeedback } from '@inzpro/api-contracts/modules/submissions/responses'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { submissionKeys } from '@inzpro/queries/modules/submissions/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCollectLearningRewards } from '~platform/features/learningXp/hooks/useCollectLearningRewards'

import { sendExamFeedback } from '../actions'
import { replaceExamFeedbackPart } from '../utils'

export const useSaveExamFeedbackMutation = (userId: UserId, feedback: ExamFeedback) => {
  const client = useQueryClient()
  const collectRewards = useCollectLearningRewards(userId)

  return useMutation({
    mutationFn: sendExamFeedback,
    scope: { id: `exam-feedback-${feedback.examSession.id}-${feedback.examPart}` },
    onSuccess: ({ rewards, ...saved }, { params }) => {
      client.setQueriesData(
        { queryKey: submissionKeys.examFeedback(userId, params.qualificationPathId) },
        replaceExamFeedbackPart(saved),
      )

      if (rewards.badges.length > 0) {
        collectRewards({ rewards })
      }
    },
  })
}
