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
}) => {
  const documents = new Map(
    review.documents.map(({ id, abbreviation, title }) => [id, { id, abbreviation, title }]),
  )

  const documentsOf = (ids: PlannedReview['paths'][number]['addedDocumentIds']) =>
    ids.flatMap(id => Option.toArray(Option.fromUndefinedOr(documents.get(id))))

  return Schema.decodeSync(SyllabusReview)({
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
      document: Option.getOrNull(
        Option.flatMap(documentId, id => Option.fromUndefinedOr(documents.get(id))),
      ),
      section: Option.getOrNull(section),
    })),
    paths: review.paths.flatMap(path => {
      const label = review.pathNames.find(candidate => candidate.pathId === path.pathId)

      return label === undefined
        ? []
        : [
            {
              pathId: path.pathId,
              chamberName: label.chamberName,
              name: label.name,
              documentCount: path.documents.length,
              addedDocuments: documentsOf(path.addedDocumentIds),
              droppedDocuments: documentsOf(path.droppedDocumentIds),
            },
          ]
    }),
  })
}
