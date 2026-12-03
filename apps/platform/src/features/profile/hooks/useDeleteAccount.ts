import { identityKeys } from '@inzpro/queries/modules/identity/keys'
import { useMutation } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'

import { deleteUserAccount } from '../actions'

export const useDeleteAccount = () => {
  const router = useRouter()

  return useMutation({
    mutationFn: deleteUserAccount,
    onSuccess: async (_, __, ___, context) => {
      context.client.clear()
      context.client.setQueryData(identityKeys.getCurrentSession({}), null)
      await router.navigate({ to: '/', replace: true })
      await router.invalidate()
    },
  })
}
