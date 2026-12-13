import { contentCatalogueKeys } from '@inzpro/queries/modules/content-catalogue/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { staffRouteApi } from '~admin/features/staff/utils'

import { discardWrittenDraft } from '../actions'
import { useInvalidateQuestion } from './useInvalidateQuestion'

export const useDiscardDraft = (onDiscarded: VoidFunction) => {
  const { session } = staffRouteApi.useRouteContext()
  const client = useQueryClient()
  const navigate = useNavigate()
  const invalidateQuestion = useInvalidateQuestion()

  return useMutation({
    mutationKey: ['discardWrittenDraft'],
    mutationFn: discardWrittenDraft,
    onSuccess: async ({ questionRemoved }, { params: { questionId } }) => {
      onDiscarded()

      if (!questionRemoved) {
        await invalidateQuestion(questionId)

        return
      }

      await navigate({ to: '/content/written-questions', replace: true })
      client.removeQueries({
        queryKey: contentCatalogueKeys.question(session.user.id, questionId),
      })
      await client.invalidateQueries({
        queryKey: contentCatalogueKeys.lists(session.user.id),
      })
    },
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
