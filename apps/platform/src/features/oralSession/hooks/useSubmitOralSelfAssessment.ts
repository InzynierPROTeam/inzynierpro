import type { SubmitOralSelfAssessmentRequest } from '@inzpro/api-client/modules/oral-study'
import type { SubmitOralSelfAssessmentError } from '@inzpro/api-client/modules/oral-study'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { oralStudyKeys } from '@inzpro/queries/modules/oral-study/keys'
import {
  oralSessionQueryOptions,
  oralSessionQuestionQueryOptions,
} from '@inzpro/queries/modules/oral-study/queries'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Predicate } from 'effect'
import { useCollectLearningRewards } from '~platform/features/learningXp/hooks/useCollectLearningRewards'
import { useRefreshStreak } from '~platform/features/streak/hooks/useRefreshStreak'
import { apiHttpClient } from '~platform/lib/api-client'

import { submitOralStudySelfAssessment } from '../actions'

const sessionQueries = (userId: UserId, { params }: SubmitOralSelfAssessmentRequest) => ({
  question: oralSessionQuestionQueryOptions(apiHttpClient, userId, { params }),
  session: oralSessionQueryOptions(apiHttpClient, userId, {
    params: { qualificationPathId: params.qualificationPathId, sessionId: params.sessionId },
  }),
})

const submitErrorMessage = (error: SubmitOralSelfAssessmentError | Error) => {
  if (Predicate.isTagged(error, 'StudySessionEnded')) {
    return 'Ta sesja już się zakończyła.'
  }

  return Predicate.isTagged(error, 'OralSelfAssessmentAlreadySubmitted')
    ? 'Samoocena tego pytania została już zapisana.'
    : 'Nie udało się zapisać samooceny. Spróbuj ponownie.'
}

export const useSubmitOralSelfAssessment = (userId: UserId) => {
  const client = useQueryClient()
  const collectRewards = useCollectLearningRewards(userId)
  const refreshStreak = useRefreshStreak(userId)

  return useMutation({
    mutationFn: submitOralStudySelfAssessment,
    onSuccess: (result, req) => {
      const { question, session } = sessionQueries(userId, req)

      client.setQueryData(question.queryKey, result.question)
      client.setQueryData(session.queryKey, result.session)
      collectRewards(result, true)
    },
    onError: async (error, req) => {
      const { question, session } = sessionQueries(userId, req)

      if (Predicate.isTagged(error, 'SessionQuestionWithdrawn')) {
        client.setQueryData(question.queryKey, current =>
          current === undefined || current === null
            ? current
            : { ...current, isWithdrawn: true, selfAssessment: null },
        )
      } else {
        toast.error(submitErrorMessage(error))
      }

      await Promise.all([client.invalidateQueries(question), client.invalidateQueries(session)])
    },
    onSettled: (_result, _error, { params }) =>
      Promise.all([
        client.invalidateQueries({
          queryKey: oralStudyKeys.oralQuestionDetails(userId, params.qualificationPathId),
          refetchType: 'none',
        }),
        client.invalidateQueries({
          queryKey: oralStudyKeys.oralProgress(userId, params.qualificationPathId),
        }),
        refreshStreak(),
      ]),
  })
}
