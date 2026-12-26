import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect } from 'effect'
import { SyllabusReviewItems } from '~backend/modules/editorial-work/public.js'
import { SyllabusReviews } from '~backend/modules/sources/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'

import * as SyllabusAdvisoryPolicy from '../domain/SyllabusAdvisoryPolicy.js'
import { SyllabusImpactReader } from './ports/SyllabusImpactReader.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
}

export const execute = Effect.fn('SourceEditorial.GetSyllabusReviewQuery.execute')(function* ({
  actorId,
  itemId,
}: Input) {
  const staffAccess = yield* StaffAccess
  const syllabusReviewItems = yield* SyllabusReviewItems
  const syllabusReviews = yield* SyllabusReviews
  const syllabusImpactReader = yield* SyllabusImpactReader

  yield* staffAccess.require(actorId, workItemsHandlePermission)

  const review = yield* syllabusReviews.review(yield* syllabusReviewItems.editionOf(itemId))

  const advisories = yield* Effect.forEach(review.paths, path =>
    Effect.gen(function* () {
      const questions = yield* syllabusImpactReader.questions(
        path.pathId,
        path.documents.map(document => document.documentId),
      )

      return SyllabusAdvisoryPolicy.advisories(
        path,
        questions,
        yield* syllabusImpactReader.blueprintSections(path.pathId),
      )
    }),
  )

  return { review, advisories: advisories.flat() }
})
