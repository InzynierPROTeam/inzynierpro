import type { UserId } from '@inzpro/domain/modules/identity/user'
import { oralStudyKeys } from '@inzpro/queries/modules/oral-study/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Predicate } from 'effect'
import { useEnterStartedOralSession } from '~platform/features/oralSession/hooks/useEnterStartedOralSession'

import { startStudyOralReviewSession } from '../actions'

export const useStartOralReviewSessionMutation = (userId: UserId) => {
  const client = useQueryClient()
  const enterSession = useEnterStartedOralSession(userId)

  return useMutation({
    mutationFn: startStudyOralReviewSession,
    onSuccess: (session, req) => enterSession(session, req.params.qualificationPathId),
    onError: async (error, req) => {
      if (
        Predicate.isTagged(error, 'StaleSessionPreview') ||
        Predicate.isTagged(error, 'OralSessionAlreadyStarted')
      ) {
        await client.invalidateQueries({
          queryKey: oralStudyKeys.oralProgress(userId, req.params.qualificationPathId),
        })
      }
    },
  })
}
