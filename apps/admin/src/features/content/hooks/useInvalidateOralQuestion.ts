import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { knowledgeCheckContentKeys } from '@inzpro/queries/modules/knowledge-check-content/keys'
import { oralContentKeys } from '@inzpro/queries/modules/oral-content/keys'
import { useQueryClient } from '@tanstack/react-query'
import { staffRouteApi } from '~admin/features/staff/utils'

export const useInvalidateOralQuestion = () => {
  const { session } = staffRouteApi.useRouteContext()
  const client = useQueryClient()

  return (questionId: OralQuestionId) =>
    Promise.all([
      client.invalidateQueries({
        queryKey: oralContentKeys.question(session.user.id, questionId),
      }),
      client.invalidateQueries({ queryKey: oralContentKeys.lists(session.user.id) }),
      client.invalidateQueries({
        queryKey: knowledgeCheckContentKeys.question(session.user.id, questionId),
      }),
      client.invalidateQueries({ queryKey: knowledgeCheckContentKeys.lists(session.user.id) }),
    ])
}
