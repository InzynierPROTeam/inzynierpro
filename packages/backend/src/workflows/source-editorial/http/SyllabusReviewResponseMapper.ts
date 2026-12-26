import { SyllabusReview } from '@inzpro/api-contracts/modules/work-items/responses'
import { DateTime, Option, Schema } from 'effect'
import type { SyllabusReview as PlannedReview } from '~backend/modules/sources/public.js'

import type { SyllabusAdvice } from '../domain/SyllabusAdvisoryPolicy.js'

export const toSyllabusReviewResponse = ({
  review,
  advisories,
}: {
  readonly review: PlannedReview
  readonly advisories: ReadonlyArray<SyllabusAdvice>
}) =>
  Schema.decodeSync(SyllabusReview)({
    editionId: review.edition.id,
    seriesName: review.series.name,
    number: review.edition.number,
    interpretationVersion: Option.getOrNull(
      Option.map(review.interpretation, interpretation => interpretation.version),
    ),
    confirmedAt: Option.getOrNull(Option.map(review.confirmedAt, DateTime.formatIso)),
    itemCount: Option.match(review.interpretation, {
      onNone: () => 0,
      onSome: interpretation => interpretation.items.length,
    }),
    differences: review.differences,
    blockers: review.blockers.map(({ blocker, title }) => ({
      blocker,
      title: Option.getOrNull(title),
    })),
    advisories: advisories.map(({ documentId, section, ...advice }) => ({
      ...advice,
      documentId: Option.getOrNull(documentId),
      section: Option.getOrNull(section),
    })),
    paths: review.paths.map(path => ({
      pathId: path.pathId,
      documentCount: path.documents.length,
      addedDocumentIds: path.addedDocumentIds,
      droppedDocumentIds: path.droppedDocumentIds,
    })),
  })
