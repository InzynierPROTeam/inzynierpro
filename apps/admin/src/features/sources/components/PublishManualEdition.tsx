import type { SourceEdition } from '@inzpro/api-contracts/modules/learning-content/responses'
import {
  editorialConsolidationText,
  type DocumentEditionId,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation } from '@tanstack/react-query'
import { m } from '~admin/paraglide/messages.js'

import { publishEdition } from '../actions'
import { useInvalidateSources } from '../hooks/useInvalidateSources'
import { sharingToast } from '../utils'

export const publishManualEditionKey = (id: DocumentEditionId) => ['publishEdition', id] as const

type PublishManualEditionProps = { edition: typeof SourceEdition.Type; disabled: boolean }

export const PublishManualEdition = ({ edition, disabled }: PublishManualEditionProps) => {
  const params = { editionId: edition.id }

  const publish = useMutation({
    mutationFn: publishEdition,
    mutationKey: publishManualEditionKey(edition.id),
    onSuccess: useInvalidateSources(),
  })

  const publishSavedEdition = () => {
    if (
      edition.amendingProvisions.length > 0 !==
      (edition.textKind === editorialConsolidationText)
    ) {
      toast.error({ title: m['sources.amendmentError']() })

      return
    }

    void toast.promise(publish.mutateAsync({ params }), sharingToast())
  }

  return (
    <Button
      type="button"
      disabled={disabled || publish.isPending}
      onClick={publishSavedEdition}
    >
      {m['sources.publish']()}
    </Button>
  )
}
