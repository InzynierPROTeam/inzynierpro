import type { UserId } from '@inzpro/domain/modules/identity/user'
import { mockExamKeys } from '@inzpro/queries/modules/mock-exams/keys'
import { writtenStudyKeys } from '@inzpro/queries/modules/written-study/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { unmarkFavorite } from '../actions'

export const useRemoveFavorite = (userId: UserId) => {
  const client = useQueryClient()

  return useMutation({
    mutationFn: unmarkFavorite,
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: writtenStudyKeys.favorites(userId) }),
        client.invalidateQueries({
          queryKey: writtenStudyKeys.questions(userId),
          refetchType: 'none',
        }),
        client.invalidateQueries({
          queryKey: mockExamKeys.reviewQuestions(userId),
          refetchType: 'none',
        }),
      ]),
  })
}
