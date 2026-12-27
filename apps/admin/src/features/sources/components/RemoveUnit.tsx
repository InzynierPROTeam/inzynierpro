import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { useState } from 'react'
import { m } from '~admin/paraglide/messages.js'

import { useRemoveUnitMutation } from '../hooks/useRemoveUnitMutation'
import { editionRouteApi, removalToast } from '../utils'

type RemoveUnitProps = { address: DocumentSectionAddress; close: () => void; disabled: boolean }

export const RemoveUnit = ({ address, close, disabled }: RemoveUnitProps) => {
  const params = editionRouteApi.useParams()
  const [confirm, setConfirm] = useState(false)

  const remove = useRemoveUnitMutation({ editionId: params.editionId, close })

  const requestRemoval = () => {
    if (!confirm) {
      setConfirm(true)

      return
    }

    void toast.promise(remove.mutateAsync({ params, payload: { address } }), removalToast())
  }

  return (
    <Button
      type="button"
      variant="destructive"
      className="h-auto whitespace-normal"
      disabled={disabled || remove.isPending}
      onClick={requestRemoval}
    >
      {confirm ? m['sources.confirmUnit']() : m['sources.removeUnit']()}
    </Button>
  )
}
