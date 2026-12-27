import { currentSessionQueryOptions } from '@inzpro/queries/modules/identity/queries'
import { type QueryClient, useMutation } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { constUndefined } from 'effect/Function'
import { apiHttpClient } from '~platform/lib/api-client'

import { deleteUserAccount } from '../actions'

export const useDeleteAccountMutation = () => {
  const router = useRouter()
  const sessionOptions = currentSessionQueryOptions(apiHttpClient)

  const forgetSignedOutUser = (client: QueryClient) => {
    client.clear()
    client.setQueryData(sessionOptions.queryKey, null)
  }

  return useMutation({
    mutationFn: deleteUserAccount,
    onSuccess: async (_, __, ___, context) => {
      forgetSignedOutUser(context.client)
      await router.navigate({ to: '/', replace: true })
      await router.invalidate()
    },
    onError: async (_, __, ___, context) => {
      await context.client.invalidateQueries({
        queryKey: sessionOptions.queryKey,
        refetchType: 'none',
      })
      const session = await context.client.query(sessionOptions).catch(constUndefined)

      if (session !== null) {
        return
      }

      const redirect = router.state.location.href

      forgetSignedOutUser(context.client)
      await router.navigate({ to: '/logowanie', search: { redirect }, replace: true })
      await router.invalidate()
    },
  })
}
