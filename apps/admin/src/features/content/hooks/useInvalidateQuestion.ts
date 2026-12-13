import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { contentCatalogueKeys } from '@inzpro/queries/modules/content-catalogue/keys'
import { useQueryClient } from '@tanstack/react-query'
import { staffRouteApi } from '~admin/features/staff/utils'

export const useInvalidateQuestion = () => {
  const { session } = staffRouteApi.useRouteContext()
  const client = useQueryClient()

  return (questionId: WrittenQuestionId) =>
    Promise.all([
      client.invalidateQueries({
        queryKey: contentCatalogueKeys.question(session.user.id, questionId),
      }),
      client.invalidateQueries({ queryKey: contentCatalogueKeys.lists(session.user.id) }),
    ])
}
