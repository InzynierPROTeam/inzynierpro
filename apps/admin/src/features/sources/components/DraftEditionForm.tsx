import { type SourceEdition } from '@inzpro/api-contracts/modules/learning-content/responses'
import {
  contentAvailabilityValues,
  editorialConsolidationText,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation } from '@tanstack/react-query'
import { m } from '~admin/paraglide/messages.js'

import { editEdition, publishEdition } from '../actions'
import { useInvalidateSources } from '../hooks/useInvalidateSources'
import { sharingToast } from '../utils'
import { EditionForm } from './EditionForm'

type DraftEditionFormProps = { edition: typeof SourceEdition.Type }

export const DraftEditionForm = ({ edition }: DraftEditionFormProps) => {
  const params = { editionId: edition.id }
  const publish = useMutation({ mutationFn: publishEdition, onSuccess: useInvalidateSources() })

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
    <EditionForm
      edition={edition}
      availableModes={contentAvailabilityValues}
      save={async payload => {
        await editEdition({ params, payload })
      }}
      publishing={publish.isPending}
    >
      {({ dirty, busy }) => (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="submit"
            disabled={busy || !dirty}
            variant="outline"
          >
            {m['sources.saveEdition']()}
          </Button>
          <Button
            type="button"
            disabled={dirty || busy}
            onClick={publishSavedEdition}
          >
            {m['sources.publish']()}
          </Button>
          {dirty && <span className="text-muted-foreground text-sm">{m['sources.dirty']()}</span>}
        </div>
      )}
    </EditionForm>
  )
}
