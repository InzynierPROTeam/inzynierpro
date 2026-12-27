import type { UserId } from '@inzpro/domain/modules/identity/user'
import { oralStudyKeys } from '@inzpro/queries/modules/oral-study/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Predicate } from 'effect'
import { startStudyOralFavoritesSession } from '~platform/features/oralFavorites/actions'
import { useEnterStartedOralSession } from '~platform/features/oralSession/hooks/useEnterStartedOralSession'

export const useStartOralFavoritesSessionMutation = (userId: UserId) => {
  const client = useQueryClient()
  const enterSession = useEnterStartedOralSession(userId)

  return useMutation({
    mutationFn: startStudyOralFavoritesSession,
    onSuccess: (session, req) => enterSession(session, req.params.qualificationPathId),
    onError: async (error, req) => {
      if (
        Predicate.isTagged(error, 'StaleSessionPreview') ||
        Predicate.isTagged(error, 'OralSessionAlreadyStarted')
      ) {
        await Promise.all([
          client.invalidateQueries({
            queryKey: oralStudyKeys.path(userId, req.params.qualificationPathId),
          }),
          client.invalidateQueries({
            queryKey: oralStudyKeys.getOralFavoritesPreview(userId, {
              params: req.params,
              query: { categoryId: req.payload.categoryId },
            }),
          }),
        ])
      }
    },
  })
}
