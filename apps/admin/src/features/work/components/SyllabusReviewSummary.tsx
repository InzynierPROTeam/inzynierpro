import type { SyllabusReview } from '@inzpro/api-contracts/modules/work-items/responses'
import { hasPermission, sourcesManagePermission } from '@inzpro/domain/common/permission'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { joinWithDivider } from '@inzpro/utils/string'
import { Link } from '@tanstack/react-router'
import { sourceCount } from '~admin/features/sources/utils'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'
import { formatTime } from '~admin/utils/format-time'

import { ConfirmSyllabusReview } from './ConfirmSyllabusReview'
import { SyllabusReviewBlockers } from './SyllabusReviewBlockers'
import { SyllabusReviewDifferences } from './SyllabusReviewDifferences'
import { SyllabusReviewPaths } from './SyllabusReviewPaths'

type SyllabusReviewSummaryProps = { review: SyllabusReview }

export const SyllabusReviewSummary = ({ review }: SyllabusReviewSummaryProps) => {
  const { session } = staffRouteApi.useRouteContext()
  const canManageSources = hasPermission(session, sourcesManagePermission)
  const isConfirmed = review.confirmedAt !== null

  return (
    <>
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle className="wrap-anywhere">
            {joinWithDivider([review.seriesName, review.number], ' · ')}
          </SectionHeaderTitle>
          <SectionHeaderDescription>
            {joinWithDivider(
              [
                review.interpretationVersion === null
                  ? m['work.syllabusNoInterpretation']()
                  : m['work.syllabusVersion']({ version: review.interpretationVersion }),
                m['work.syllabusItems']({ count: sourceCount(review.itemCount) }),
                review.confirmedAt === null
                  ? undefined
                  : m['work.syllabusConfirmed']({ date: formatTime(review.confirmedAt) }),
              ],
              ' · ',
            )}
          </SectionHeaderDescription>
        </SectionHeaderContent>
      </SectionHeader>
      {canManageSources && (
        <Link
          className="w-fit text-sm underline underline-offset-4"
          to="/syllabi/$editionId"
          params={{ editionId: review.editionId }}
        >
          {m['work.syllabusOpenList']()}
        </Link>
      )}
      {!isConfirmed && review.blockers.length > 0 && (
        <SyllabusReviewBlockers blockers={review.blockers} />
      )}
      <SyllabusReviewDifferences differences={review.differences} />
      <SyllabusReviewPaths
        paths={review.paths}
        advisories={review.advisories}
      />
      {canManageSources && !isConfirmed && (
        <ConfirmSyllabusReview isBlocked={review.blockers.length > 0} />
      )}
    </>
  )
}
