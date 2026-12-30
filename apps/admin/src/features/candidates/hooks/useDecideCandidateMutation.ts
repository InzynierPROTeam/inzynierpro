import { runApi } from '@inzpro/api-client/lib/run-api'
import { decideCandidate, type DecideCandidateRequest } from '@inzpro/api-client/modules/candidates'
import { candidateKeys } from '@inzpro/queries/modules/candidates/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'

export const useDecideCandidateMutation = () => {
  const { session } = staffRouteApi.useRouteContext()
  const client = useQueryClient()

  return useMutation({
    mutationKey: ['decideCandidate'],
    mutationFn: (req: DecideCandidateRequest) => runApi(decideCandidate(req), apiHttpClient),
    onSettled: () => client.invalidateQueries({ queryKey: candidateKeys.account(session.user.id) }),
  })
}
