import type { UserId } from '@inzpro/domain/modules/identity/user'
import { submissionKeys } from '@inzpro/queries/modules/submissions/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { sendQuestionReport } from '../actions'

export const useReportQuestionMutation = (userId: UserId) => {
  const client = useQueryClient()

  return useMutation({
    mutationFn: sendQuestionReport,
    onSuccess: () => client.invalidateQueries({ queryKey: submissionKeys.account(userId) }),
  })
}
