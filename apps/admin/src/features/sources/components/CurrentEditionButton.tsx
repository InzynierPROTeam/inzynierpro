import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation } from '@tanstack/react-query'
import { m } from '~admin/paraglide/messages.js'

import { setCurrentEdition } from '../actions'
import { useInvalidateSources } from '../hooks/useInvalidateSources'
import { editionRouteApi, sourceToast } from '../utils'

export const CurrentEditionButton = () => {
  const params = editionRouteApi.useParams()
  const current = useMutation({ mutationFn: setCurrentEdition, onSuccess: useInvalidateSources() })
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
