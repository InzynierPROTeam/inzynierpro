import type { UserId } from '@inzpro/domain/modules/identity/user'
import { submissionKeys } from '@inzpro/queries/modules/submissions/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { sendAppReport } from '../actions'

export const useSubmitAppReportMutation = (userId: UserId) => {
  const client = useQueryClient()

  return useMutation({
    mutationFn: sendAppReport,
    onSuccess: () => client.invalidateQueries({ queryKey: submissionKeys.account(userId) }),
  })
}
