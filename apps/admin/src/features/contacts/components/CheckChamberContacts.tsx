import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { m } from '~admin/paraglide/messages.js'

import { useCheckChamberContactsMutation } from '../hooks/useCheckChamberContactsMutation'
import { contactsRouteApi } from '../utils'

export const CheckChamberContacts = () => {
  const params = contactsRouteApi.useParams()
  const mutation = useCheckChamberContactsMutation()

  const check = () =>
    void toast.promise(mutation.mutateAsync({ params }), {
      loading: { title: m['contacts.saving']() },
      success: { title: m['contacts.checked']() },
      error: { title: m['contacts.error']() },
    })

  return (
    <Button
      variant="outline"
      className="self-start"
      disabled={mutation.isPending}
      onClick={check}
    >
      {m['contacts.checkAll']()}
    </Button>
  )
}
