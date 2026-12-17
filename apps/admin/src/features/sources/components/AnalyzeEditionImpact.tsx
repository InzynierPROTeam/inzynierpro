import type { SourceEdition } from '@inzpro/api-contracts/modules/learning-content/responses'
import { ActionDialog } from '~admin/components/ActionDialog'
import { m } from '~admin/paraglide/messages.js'

import { EditionImpactChoices } from './EditionImpactChoices'

type AnalyzeEditionImpactProps = { edition: typeof SourceEdition.Type }

export const AnalyzeEditionImpact = ({ edition }: AnalyzeEditionImpactProps) => (
  <ActionDialog
    title={m['sources.analyzeImpact']()}
    description={edition.label}
  >
    {close => (
      <EditionImpactChoices
        edition={edition}
        close={close}
      />
    )}
  </ActionDialog>
)
