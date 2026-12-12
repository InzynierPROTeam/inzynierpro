import { getAuthErrorMessage } from '@inzpro/auth-client/error'
import { identityKeys } from '@inzpro/queries/modules/identity/keys'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { getLocale } from '~admin/paraglide/runtime.js'

import { signOut } from '../actions'

export const useSignOutMutation = () => {
  const router = useRouter()

  return useMutation({
    mutationFn: signOut,
    mutationKey: ['signOut'],
    onSuccess: async (_, __, ___, context) => {
      context.client.clear()
      context.client.setQueryData(identityKeys.getCurrentSession({}), null)
      await router.navigate({ to: '/sign-in', replace: true })
    },
    onError: error => toast.error(getAuthErrorMessage(error, getLocale())),
  })
}
