import { getAuthErrorMessage } from '@inzpro/auth-client/error'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'

import { useConsentMutation } from '../hooks/useConsentMutation'

export const ConsentAnswer = () => {
  const mutation = useConsentMutation()
  const isAnswered = mutation.isPending || mutation.isSuccess

  const answer = (accept: boolean) =>
    mutation.mutate(accept, {
      onError: error => toast.error(getAuthErrorMessage(error, getLocale())),
    })

  return (
    <div className="flex flex-col gap-2">
      <Button
        disabled={isAnswered}
        onClick={() => answer(true)}
      >
        {m['oauthConsent.allow']()}
      </Button>
      <Button
        variant="outline"
        disabled={isAnswered}
        onClick={() => answer(false)}
      >
        {m['oauthConsent.deny']()}
      </Button>
    </div>
  )
}
