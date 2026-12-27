import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenStudyKeys } from '@inzpro/queries/modules/written-study/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Predicate } from 'effect'
import { useEnterStartedSession } from '~platform/features/learningSession/hooks/useEnterStartedSession'

import { startStudyReviewSession } from '../actions'

export const useStartReviewSessionMutation = (userId: UserId) => {
  const client = useQueryClient()
  const enterSession = useEnterStartedSession(userId)

  return useMutation({
    mutationFn: startStudyReviewSession,
    onSuccess: (session, req) => enterSession(session, req.params.qualificationPathId),
    onError: async (error, req) => {
      if (
        Predicate.isTagged(error, 'StaleSessionPreview') ||
        Predicate.isTagged(error, 'StudySessionAlreadyStarted')
      ) {
        await client.invalidateQueries({
          queryKey: writtenStudyKeys.path(userId, req.params.qualificationPathId),
        })
      }
    },
  })
}
