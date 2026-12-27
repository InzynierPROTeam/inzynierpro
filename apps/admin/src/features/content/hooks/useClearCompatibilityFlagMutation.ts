import { contentProposalsKeys } from '@inzpro/queries/modules/content-proposals/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { clearCompatibilityFlag } from '~admin/features/content/actions'
import { staffRouteApi } from '~admin/features/staff/utils'

export const useClearCompatibilityFlagMutation = () => {
  const { session } = staffRouteApi.useRouteContext()
  const client = useQueryClient()

  return useMutation({
    mutationKey: ['clearCompatibilityFlag'],
    mutationFn: clearCompatibilityFlag,
    onSettled: () =>
      client.invalidateQueries({ queryKey: contentProposalsKeys.account(session.user.id) }),
  })
}
