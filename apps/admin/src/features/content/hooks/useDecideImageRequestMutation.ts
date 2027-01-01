import { contentProposalsKeys } from '@inzpro/queries/modules/content-proposals/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { staffRouteApi } from '~admin/features/staff/utils'

import { decideImageRequest } from '../actions'

export const useDecideImageRequestMutation = () => {
  const { session } = staffRouteApi.useRouteContext()
  const client = useQueryClient()

  return useMutation({
    mutationKey: ['decideImageRequest'],
    mutationFn: decideImageRequest,
    onSettled: () =>
      client.invalidateQueries({ queryKey: contentProposalsKeys.account(session.user.id) }),
  })
}
