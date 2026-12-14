import { getAuthErrorMessage } from '@inzpro/auth-client/error'
import { identityKeys } from '@inzpro/queries/modules/identity/keys'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'

import { revokeAllSessions, signOut } from '../actions'

const allSessions = 'all'

export const useSignOutMutation = (scope: 'current' | 'all' = 'current') => {
  const router = useRouter()

  return useMutation<Awaited<ReturnType<typeof signOut | typeof revokeAllSessions>>>({
    mutationFn: scope === allSessions ? revokeAllSessions : signOut,
    mutationKey: ['signOut', scope],
    onSuccess: async (_, __, ___, context) => {
      context.client.clear()
      context.client.setQueryData(identityKeys.getCurrentSession({}), null)
      await router.navigate({ to: '/', replace: true })
      await router.invalidate()
    },
    onError: error => toast.error(getAuthErrorMessage(error)),
  })
}
