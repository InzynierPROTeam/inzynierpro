import type { SyllabusReview } from '@inzpro/api-contracts/modules/work-items/responses'
import { joinWithDivider } from '@inzpro/utils/string'
import { m } from '~admin/paraglide/messages.js'

import { syllabusBlockerNames } from '../utils'

type SyllabusReviewBlockersProps = { blockers: SyllabusReview['blockers'] }

export const SyllabusReviewBlockers = ({ blockers }: SyllabusReviewBlockersProps) => (
  <div className="bg-muted/40 flex flex-col gap-2 rounded-xl border p-4 text-sm wrap-anywhere">
    <h3 className="font-medium">{m['work.syllabusBlockers']()}</h3>
    <ul className="flex list-disc flex-col gap-1 pl-5">
      {blockers.map(({ blocker, title }) => (
        <li key={joinWithDivider([blocker, title], ':')}>
          {joinWithDivider([title, syllabusBlockerNames[blocker]()], ' · ')}
        </li>
      ))}
    </ul>
  </div>
)
