import { getAuthErrorMessage } from '@inzpro/auth-client/error'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation } from '@tanstack/react-query'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'

import { signInWithGoogle } from '../actions'

export const useSignInWithGoogleMutation = () =>
  useMutation({
    mutationFn: signInWithGoogle,
    mutationKey: ['signInWithGoogle'],
    onError: error =>
      toast({
        type: 'error',
        title: m['signIn.googleFailed'](),
        description: getAuthErrorMessage(error, getLocale()),
      }),
  })
