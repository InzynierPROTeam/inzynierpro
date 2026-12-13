import type { WrittenRevisionReference } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { Badge } from '@inzpro/ui/components/badge'
import { m } from '~admin/paraglide/messages.js'

import { referenceKindNames, referenceTitle } from '../utils/labels'
import { ReferencePreview } from './ReferencePreview'

type ReferenceListProps = { references: ReadonlyArray<WrittenRevisionReference> }

export const ReferenceList: React.FC<ReferenceListProps> = ({ references }) => (
  <ol className="flex min-w-0 flex-col gap-2">
    {references.map(reference => (
      <li
        key={reference.position}
        className="flex min-w-0 flex-col gap-1 rounded-xl border px-3 py-2"
      >
        <span className="font-medium">{referenceTitle(reference)}</span>
        <span className="flex flex-wrap gap-1">
          <Badge variant="outline">{referenceKindNames[reference.kind]()}</Badge>
          {reference.isCritical && <Badge variant="secondary">{m['content.essential']()}</Badge>}
        </span>
        {reference.verification && (
          <span className="text-muted-foreground text-sm">
            {m['content.referenceVerification']({
              edition: reference.verification.editionLabel,
              reasoning: reference.verification.reasoning,
            })}
          </span>
        )}
        <ReferencePreview
          documentId={reference.document.id}
          address={reference.address}
          page={reference.page}
        />
      </li>
    ))}
  </ol>
)
