import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenStudyKeys } from '@inzpro/queries/modules/written-study/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Predicate } from 'effect'

import { startStudySession } from '../actions'
import { useEnterStartedSession } from './useEnterStartedSession'

export const useStartSessionMutation = (userId: UserId) => {
  const client = useQueryClient()
  const enterSession = useEnterStartedSession(userId)

  return useMutation({
    mutationFn: startStudySession,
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
