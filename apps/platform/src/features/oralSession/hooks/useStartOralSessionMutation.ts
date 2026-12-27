import type { UserId } from '@inzpro/domain/modules/identity/user'
import { oralStudyKeys } from '@inzpro/queries/modules/oral-study/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Predicate } from 'effect'

import { startOralStudySession } from '../actions'
import { useEnterStartedOralSession } from './useEnterStartedOralSession'

export const useStartOralSessionMutation = (userId: UserId) => {
  const client = useQueryClient()
  const enterSession = useEnterStartedOralSession(userId)

  return useMutation({
    mutationFn: startOralStudySession,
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
