import type { UserId } from '@inzpro/domain/modules/identity/user'
import { learningXpKeys } from '@inzpro/queries/modules/learning-xp/keys'
import { writtenStudyKeys } from '@inzpro/queries/modules/written-study/keys'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useShowLearningRewards } from '~platform/features/learningXp/hooks/useShowLearningRewards'

import { endStudySession } from '../actions'

export const useEndSession = (userId: UserId) => {
  const client = useQueryClient()
  const showRewards = useShowLearningRewards(userId)
  const navigate = useNavigate()

  return useMutation({
    mutationFn: endStudySession,
    onSuccess: async ({ session, rewards }, req) => {
      showRewards(rewards)
      await Promise.all([
        client.invalidateQueries({
          queryKey: writtenStudyKeys.path(userId, req.params.qualificationPathId),
        }),
        client.invalidateQueries({ queryKey: learningXpKeys.account(userId) }),
      ])
      await navigate({
        to: '/nauka/sesja/$sessionId/podsumowanie',
        params: { sessionId: session.id },
        replace: true,
      })
    },
    onError: () =>
      toast.add({ type: 'error', title: 'Nie udało się zakończyć sesji. Spróbuj ponownie.' }),
  })
}
