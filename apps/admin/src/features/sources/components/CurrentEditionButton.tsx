import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { m } from '~admin/paraglide/messages.js'

import { useSetCurrentEditionMutation } from '../hooks/useSetCurrentEditionMutation'
import { editionRouteApi, sourceToast } from '../utils'

export const CurrentEditionButton = () => {
  const params = editionRouteApi.useParams()

  const current = useSetCurrentEditionMutation()

  const makeCurrent = () => void toast.promise(current.mutateAsync({ params }), sourceToast())

  return (
    <Button
      variant="outline"
      type="button"
      disabled={current.isPending}
      onClick={makeCurrent}
    >
      {m['sources.makeCurrent']()}
    </Button>
  )
}
