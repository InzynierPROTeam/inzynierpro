import { writtenContentKeys } from '@inzpro/queries/modules/written-content/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useInvalidateWrittenQuestion } from '~admin/features/content/hooks/useInvalidateWrittenQuestion'
import { staffRouteApi } from '~admin/features/staff/utils'
import { discardWrittenDraft } from '~admin/features/writtenContent/actions'

export const useDiscardDraftMutation = (onDiscarded: VoidFunction) => {
  const { session } = staffRouteApi.useRouteContext()
  const client = useQueryClient()
  const navigate = useNavigate()
  const invalidateQuestion = useInvalidateWrittenQuestion()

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
        queryKey: writtenContentKeys.question(session.user.id, questionId),
      })
      await client.invalidateQueries({
        queryKey: writtenContentKeys.lists(session.user.id),
      })
    },
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
