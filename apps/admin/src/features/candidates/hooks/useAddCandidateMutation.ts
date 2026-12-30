import { runApi } from '@inzpro/api-client/lib/run-api'
import { addCandidate, type AddCandidateRequest } from '@inzpro/api-client/modules/candidates'
import { candidateKeys } from '@inzpro/queries/modules/candidates/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

export const useAddCandidateMutation = () => {
  const { session } = staffRouteApi.useRouteContext()
  const client = useQueryClient()

  return useMutation({
    mutationKey: ['addCandidate'],
    mutationFn: (req: AddCandidateRequest) => runApi(addCandidate(req), apiHttpClient),
    onSettled: () => client.invalidateQueries({ queryKey: candidateKeys.account(session.user.id) }),
  })
}
