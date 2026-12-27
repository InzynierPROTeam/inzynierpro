import { identityKeys } from '@inzpro/queries/modules/identity/keys'
import { useMutation } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { safeRedirectPath } from '~admin/utils/url'

import { signInWithCode } from '../actions'

type SignInWithCode = { email: string; redirect: string | undefined }

export const useSignInWithCodeMutation = ({ email, redirect }: SignInWithCode) => {
  const router = useRouter()

  return useMutation({
    mutationFn: async (otp: string, context) => {
      await signInWithCode({ email, otp })

      context.client.removeQueries({ queryKey: identityKeys.all })
    },
    mutationKey: ['signInWithCode'],
    onSuccess: () => router.navigate({ href: safeRedirectPath(redirect), replace: true }),
  })
}
