import type { SyllabusReview } from '@inzpro/api-contracts/modules/work-items/responses'
import { joinWithDivider } from '@inzpro/utils/string'
import { EmptyMessage } from '~admin/components/EmptyMessage'
import { m } from '~admin/paraglide/messages.js'

import { syllabusDifferenceText } from '../utils'

type SyllabusReviewDifferencesProps = { differences: SyllabusReview['differences'] }

export const SyllabusReviewDifferences = ({ differences }: SyllabusReviewDifferencesProps) => (
  <div className="flex flex-col gap-2 text-sm wrap-anywhere">
    <h3 className="font-medium">{m['work.syllabusDifferences']()}</h3>
    {differences.length === 0 ? (
      <EmptyMessage title={m['work.syllabusNoDifferences']()} />
    ) : (
      <ul className="flex list-disc flex-col gap-1 pl-5">
        {differences.map(difference => (
          <li key={joinWithDivider([difference.change, difference.title], ':')}>
            {syllabusDifferenceText(difference)}
          </li>
        ))}
      </ul>
    )}
  </div>
)
