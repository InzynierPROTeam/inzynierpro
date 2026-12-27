import { type SourceEdition } from '@inzpro/api-contracts/modules/learning-content/responses'
import { contentAvailabilityValues } from '@inzpro/domain/modules/learning-content/document-edition'
import { Button } from '@inzpro/ui/components/button'
import { useIsMutating } from '@tanstack/react-query'
import { m } from '~admin/paraglide/messages.js'

import { editEdition } from '../actions'
import { useInvalidateSourceReviews } from '../hooks/useInvalidateSources'
import { publishManualEditionKey } from '../utils'
import { AnalyzeEditionImpact } from './AnalyzeEditionImpact'
import { DiscardEdition } from './DiscardEdition'
import { EditionForm } from './EditionForm'
import { EditionReviewLink } from './EditionReviewLink'
import { PublishManualEdition } from './PublishManualEdition'

type DraftEditionFormProps = { edition: typeof SourceEdition.Type }

export const DraftEditionForm = ({ edition }: DraftEditionFormProps) => {
  const invalidateWork = useInvalidateSourceReviews()
  const params = { editionId: edition.id }
  const publishing = useIsMutating({ mutationKey: publishManualEditionKey(edition.id) }) > 0

  return (
    <EditionForm
      edition={edition}
      availableModes={contentAvailabilityValues}
      save={async payload => {
        await editEdition({ params, payload })

        await invalidateWork()
      }}
      publishing={publishing}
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
          {edition.reviewBuildId === null ? (
            <PublishManualEdition
              edition={edition}
              disabled={dirty || busy}
            />
          ) : (
            <EditionReviewLink buildId={edition.reviewBuildId} />
          )}
          <AnalyzeEditionImpact edition={edition} />
          <DiscardEdition
            edition={edition}
            disabled={busy || publishing}
          />
          {dirty && <span className="text-muted-foreground text-sm">{m['sources.dirty']()}</span>}
        </div>
      )}
    </EditionForm>
  )
}
