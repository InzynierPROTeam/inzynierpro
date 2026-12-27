import type { SourceEdition } from '@inzpro/api-contracts/modules/learning-content/responses'
import { editorialConsolidationText } from '@inzpro/domain/modules/learning-content/document-edition'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { m } from '~admin/paraglide/messages.js'

import { usePublishEditionMutation } from '../hooks/usePublishEditionMutation'
import { sharingToast } from '../utils'

type PublishManualEditionProps = { edition: typeof SourceEdition.Type; disabled: boolean }

export const PublishManualEdition = ({ edition, disabled }: PublishManualEditionProps) => {
  const params = { editionId: edition.id }

  const publish = usePublishEditionMutation(edition.id)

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
