import type { SyllabusReview } from '@inzpro/api-contracts/modules/work-items/responses'
import { joinWithDivider } from '@inzpro/utils/string'
import { sourceCount } from '~admin/features/sources/utils'
import { m } from '~admin/paraglide/messages.js'

import { documentNames, syllabusAdvisoryText } from '../utils'

type SyllabusReviewPathProps = {
  path: SyllabusReview['paths'][number]
  advisories: SyllabusReview['advisories']
}

export const SyllabusReviewPath = ({ path, advisories }: SyllabusReviewPathProps) => (
  <li className="flex flex-col gap-1 rounded-xl border p-4">
    <h4 className="font-medium">{joinWithDivider([path.chamberName, path.name], ' · ')}</h4>
    <p className="text-muted-foreground">
      {m['work.syllabusDocuments']({ count: sourceCount(path.documentCount) })}
    </p>
    {path.addedDocuments.length > 0 && (
      <p>{m['work.syllabusGained']({ titles: documentNames(path.addedDocuments) })}</p>
    )}
    {path.droppedDocuments.length > 0 && (
      <p>{m['work.syllabusLost']({ titles: documentNames(path.droppedDocuments) })}</p>
    )}
    {advisories.length > 0 && (
      <ul className="text-muted-foreground flex list-disc flex-col gap-1 pl-5">
        {advisories.map(advisory => (
          <li
            key={joinWithDivider([advisory.advisory, advisory.document?.id, advisory.section], ':')}
          >
            {syllabusAdvisoryText(advisory)}
          </li>
        ))}
      </ul>
    )}
  </li>
)
