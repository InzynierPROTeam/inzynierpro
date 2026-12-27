import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenStudyKeys } from '@inzpro/queries/modules/written-study/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Predicate } from 'effect'
import { useEnterStartedSession } from '~platform/features/learningSession/hooks/useEnterStartedSession'

import { startStudyFavoritesSession } from '../actions'

export const useStartFavoritesSessionMutation = (userId: UserId) => {
  const client = useQueryClient()
  const enterSession = useEnterStartedSession(userId)

  return useMutation({
    mutationFn: startStudyFavoritesSession,
    onSuccess: (session, req) => enterSession(session, req.params.qualificationPathId),
    onError: async (error, req) => {
      if (
        Predicate.isTagged(error, 'StaleSessionPreview') ||
        Predicate.isTagged(error, 'StudySessionAlreadyStarted')
      ) {
        await Promise.all([
          client.invalidateQueries({
            queryKey: writtenStudyKeys.path(userId, req.params.qualificationPathId),
          }),
          client.invalidateQueries({
            queryKey: writtenStudyKeys.getFavoritesPreview(userId, {
              params: req.params,
              query: { documentId: req.payload.documentId },
            }),
          }),
        ])
      }
    },
  })
}
