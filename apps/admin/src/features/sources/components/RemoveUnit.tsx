import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { m } from '~admin/paraglide/messages.js'

import { removeUnit } from '../actions'
import { useInvalidateSources, useInvalidateSourceReviews } from '../hooks/useInvalidateSources'
import { editionRouteApi, removalKey, sourceToast } from '../utils'

type RemoveUnitProps = { address: DocumentSectionAddress; close: () => void; disabled: boolean }

export const RemoveUnit = ({ address, close, disabled }: RemoveUnitProps) => {
  const params = editionRouteApi.useParams()
  const [confirm, setConfirm] = useState(false)
  const invalidate = useInvalidateSources()
  const invalidateWork = useInvalidateSourceReviews()

  const remove = useMutation({
    mutationKey: removalKey(params.editionId),
    mutationFn: removeUnit,
    onSuccess: async () => {
      await Promise.all([invalidate(), invalidateWork()])
      close()
    },
  })

  const requestRemoval = () => {
    if (!confirm) {
      setConfirm(true)

      return
    }

    void toast.promise(remove.mutateAsync({ params, payload: { address } }), {
      ...sourceToast(),
      error: { title: m['sources.cannotRemoveUnit']() },
    })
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
