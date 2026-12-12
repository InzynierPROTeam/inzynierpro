import { useMutation } from '@tanstack/react-query'

import { sendSignInCode } from '../actions'

export const useSendCodeMutation = () =>
  useMutation({
    mutationFn: sendSignInCode,
    mutationKey: ['sendSignInCode'],
  })
