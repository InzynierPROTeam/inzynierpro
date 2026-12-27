import { identityKeys } from '@inzpro/queries/modules/identity/keys'
import { useMutation } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { safeRedirectPath } from '~platform/utils/redirect'

import { signInEmailOtp } from '../actions'
import type { SignInEmailOtpReq } from '../types/request'

export const useSignInEmailOtpMutation = (redirect: string | undefined) => {
  const router = useRouter()

  return useMutation({
    mutationFn: async (data: SignInEmailOtpReq, context) => {
      await signInEmailOtp(data)

      context.client.removeQueries({ queryKey: identityKeys.all })
    },
    mutationKey: ['signInEmailOtp'],
    onSuccess: () =>
      router.navigate({
        href: safeRedirectPath(redirect),
        replace: true,
      }),
  })
}
