import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { writtenContentKeys } from '@inzpro/queries/modules/written-content/keys'
import { useQueryClient } from '@tanstack/react-query'
import { staffRouteApi } from '~admin/features/staff/utils'

export const useInvalidateWrittenQuestion = () => {
  const { session } = staffRouteApi.useRouteContext()
  const client = useQueryClient()

  return (questionId: WrittenQuestionId) =>
    Promise.all([
      client.invalidateQueries({
        queryKey: writtenContentKeys.question(session.user.id, questionId),
      }),
      client.invalidateQueries({ queryKey: writtenContentKeys.lists(session.user.id) }),
    ])
}
