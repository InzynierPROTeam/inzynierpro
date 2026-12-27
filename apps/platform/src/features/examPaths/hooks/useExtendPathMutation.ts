import type { UserId } from '@inzpro/domain/modules/identity/user'
import { learningContentKeys } from '@inzpro/queries/modules/learning-content/keys'
import { oralStudyKeys } from '@inzpro/queries/modules/oral-study/keys'
import { preparationKeys } from '@inzpro/queries/modules/preparation/keys'
import { qualificationProcessKeys } from '@inzpro/queries/modules/qualification-process/keys'
import { submissionKeys } from '@inzpro/queries/modules/submissions/keys'
import { writtenStudyKeys } from '@inzpro/queries/modules/written-study/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'

import { extendQualificationPath } from '../actions'

export const useExtendPathMutation = (userId: UserId) => {
  const client = useQueryClient()
  const router = useRouter()

  return useMutation({
    mutationFn: extendQualificationPath,
    onSuccess: async receipt => {
      await Promise.all([
        client.invalidateQueries({ queryKey: preparationKeys.paths(userId) }),
        client.invalidateQueries({
          queryKey: preparationKeys.path(userId, receipt.qualificationPathId),
        }),
        client.invalidateQueries({
          queryKey: writtenStudyKeys.path(userId, receipt.qualificationPathId),
        }),
        client.invalidateQueries({
          queryKey: oralStudyKeys.path(userId, receipt.qualificationPathId),
        }),
        client.invalidateQueries({
          queryKey: learningContentKeys.path(userId, receipt.qualificationPathId),
        }),
        client.invalidateQueries({
          queryKey: qualificationProcessKeys.path(userId, receipt.qualificationPathId),
        }),
        client.invalidateQueries({
          queryKey: submissionKeys.examFeedback(userId, receipt.qualificationPathId),
        }),
      ])

      await router.invalidate()
    },
  })
}
