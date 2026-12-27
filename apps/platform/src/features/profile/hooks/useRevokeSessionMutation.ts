import type { LoginSession } from '@inzpro/api-contracts/modules/identity/responses'
import { identityKeys } from '@inzpro/queries/modules/identity/keys'
import { useMutation } from '@tanstack/react-query'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { authClient } from '~platform/lib/auth-client'

export const useRevokeSessionMutation = (token: LoginSession['token']) => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  return useMutation({
    mutationFn: async () => {
      const { status } = await authClient.revokeSession({ token, fetchOptions: { throw: true } })

      if (!status) {
        throw new Error('Better Auth could not revoke the login session')
      }
    },
    onSuccess: (_, __, ___, context) =>
      context.client.invalidateQueries({ queryKey: identityKeys.loginSessions(user.id) }),
  })
}
