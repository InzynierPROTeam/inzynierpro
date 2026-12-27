import { useMutation } from '@tanstack/react-query'

import { answerConsent } from '../actions'

export const useConsentMutation = () =>
  useMutation({ mutationFn: answerConsent, mutationKey: ['oauthConsent'] })
