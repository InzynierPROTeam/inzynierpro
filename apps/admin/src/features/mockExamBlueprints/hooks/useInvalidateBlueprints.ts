import { adminExamBlueprintsKeys } from '@inzpro/queries/modules/admin-exam-blueprints/keys'
import { useQueryClient } from '@tanstack/react-query'
import { staffRouteApi } from '~admin/features/staff/utils'

export const useInvalidateBlueprints = () => {
  const client = useQueryClient()
  const { session } = staffRouteApi.useRouteContext()

  return () =>
    client.invalidateQueries({ queryKey: adminExamBlueprintsKeys.account(session.user.id) })
}
