import { editorialGuidelinesKeys } from '@inzpro/queries/modules/editorial-guidelines/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { staffRouteApi } from '~admin/features/staff/utils'

import { saveGuidelines } from '../actions'

export const useSaveGuidelinesMutation = () => {
  const { session } = staffRouteApi.useRouteContext()
  const client = useQueryClient()

  return useMutation({
    mutationFn: saveGuidelines,
    mutationKey: ['saveEditorialGuidelines'],
    onSettled: () =>
      client.invalidateQueries({ queryKey: editorialGuidelinesKeys.account(session.user.id) }),
  })
}
