import type { UserId } from '@inzpro/domain/modules/identity/user'
import { oralStudyKeys } from '@inzpro/queries/modules/oral-study/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { unmarkOralFavorite } from '../actions'

export const useRemoveOralFavorite = (userId: UserId) => {
  const client = useQueryClient()

  return useMutation({
    mutationFn: unmarkOralFavorite,
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: oralStudyKeys.oralFavorites(userId) }),
        client.invalidateQueries({
          queryKey: oralStudyKeys.oralQuestions(userId),
          refetchType: 'none',
        }),
      ]),
  })
}
