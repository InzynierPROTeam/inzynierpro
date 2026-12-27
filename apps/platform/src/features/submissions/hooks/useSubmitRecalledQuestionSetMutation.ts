import type { UserId } from '@inzpro/domain/modules/identity/user'
import { submissionKeys } from '@inzpro/queries/modules/submissions/keys'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { sendRecalledQuestionSet } from '../actions'

export const useSubmitRecalledQuestionSetMutation = (userId: UserId) => {
  const client = useQueryClient()

  return useMutation({
    mutationFn: sendRecalledQuestionSet,
    onSuccess: () => client.invalidateQueries({ queryKey: submissionKeys.account(userId) }),
  })
}
