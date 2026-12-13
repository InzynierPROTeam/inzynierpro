import type { OralRevisionSummary } from '@inzpro/api-contracts/modules/oral-content/responses'
import { revisionLabel } from '~admin/features/content/utils/labels'
import { m } from '~admin/paraglide/messages.js'

import { CompareOralRevisionButton } from './CompareOralRevisionButton'

type OralRevisionRowProps = { revision: OralRevisionSummary }

export const OralRevisionRow: React.FC<OralRevisionRowProps> = ({ revision }) => (
  <li className="flex flex-wrap items-center justify-between gap-2 py-3">
    <span className="text-sm">{revisionLabel(revision)}</span>
    <div className="flex flex-wrap gap-2">
      <CompareOralRevisionButton
        side="left"
        revisionId={revision.revisionId}
      >
        {m['oralContent.compareFirst']()}
      </CompareOralRevisionButton>
      <CompareOralRevisionButton
        side="right"
        revisionId={revision.revisionId}
      >
        {m['oralContent.compareSecond']()}
      </CompareOralRevisionButton>
    </div>
  </li>
)
