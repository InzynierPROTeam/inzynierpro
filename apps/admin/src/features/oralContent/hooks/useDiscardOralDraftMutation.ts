import { oralContentKeys } from '@inzpro/queries/modules/oral-content/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useInvalidateOralQuestion } from '~admin/features/content/hooks/useInvalidateOralQuestion'
import { discardOralDraft } from '~admin/features/oralContent/actions'
import { staffRouteApi } from '~admin/features/staff/utils'

export const useDiscardOralDraftMutation = (onDiscarded: VoidFunction) => {
  const { session } = staffRouteApi.useRouteContext()
  const client = useQueryClient()
  const navigate = useNavigate()
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['discardOralDraft'],
    mutationFn: discardOralDraft,
    onSuccess: async ({ questionRemoved }, { params: { questionId } }) => {
      onDiscarded()

      if (!questionRemoved) {
        await invalidateQuestion(questionId)

        return
      }

      await navigate({ to: '/content/oral-questions', replace: true })
      client.removeQueries({ queryKey: oralContentKeys.question(session.user.id, questionId) })
      await client.invalidateQueries({ queryKey: oralContentKeys.lists(session.user.id) })
    },
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
