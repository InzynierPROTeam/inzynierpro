import { Option, type Effect } from 'effect'
import * as SharedEliBuildResponseMapper from '~backend/modules/sources/http/SharedEliBuildResponseMapper.js'
import * as SharedSectionResponseMapper from '~backend/modules/sources/http/SharedSectionResponseMapper.js'
import type { EditionReview, EditionReviewChange } from '~backend/modules/sources/public.js'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'

import type * as GetReferenceCheckQuery from '../application/GetReferenceCheckQuery.js'

export const toEditionReviewResponse = (review: EditionReview) => ({
  ...review,
  addedCount: Option.getOrNull(review.addedCount),
  changedCount: Option.getOrNull(review.changedCount),
  removedCount: Option.getOrNull(review.removedCount),
  warnings: review.warnings.map(SharedEliBuildResponseMapper.toEditionWarningResponse),
})

export const editionReviewContents = ({ before, after }: EditionReviewChange) => [
  ...Option.toArray(before.content),
  ...Option.toArray(after.content),
]

export const toEditionReviewChangeResponse = (
  {
    before,
    after,
    beforePosition,
    afterPosition,
    buildIdentifier,
    instructions,
    manualInstructions,
  }: EditionReviewChange,
  addresses: ContentAssetAddresses,
) => ({
  before: SharedSectionResponseMapper.toResponse(before, addresses),
  after: SharedSectionResponseMapper.toResponse(after, addresses),
  beforePosition,
  afterPosition,
  buildIdentifier,
  instructions: instructions.map(SharedEliBuildResponseMapper.toChangeResponse),
  manualInstructions,
})

type ReferenceCheckDetailsModel = Effect.Success<ReturnType<typeof GetReferenceCheckQuery.execute>>

export const referenceCheckContents = (check: ReferenceCheckDetailsModel) =>
  check.fragments.flatMap(({ before, after }) =>
    [before, after].flatMap(section =>
      Option.toArray(Option.flatMap(section, unit => unit.content)),
    ),
  )

export const toReferenceCheckResponse = (
  check: ReferenceCheckDetailsModel,
  addresses: ContentAssetAddresses,
) => ({
  ...check,
  verification: Option.getOrNull(check.verification),
  fragments: check.fragments.map(({ before, after, beforeAddress, afterAddress, decision }) => ({
    beforeAddress: Option.getOrNull(beforeAddress),
    afterAddress: Option.getOrNull(afterAddress),
    before: Option.getOrNull(
      Option.map(before, unit => SharedSectionResponseMapper.toResponse(unit, addresses)),
    ),
    after: Option.getOrNull(
      Option.map(after, unit => SharedSectionResponseMapper.toResponse(unit, addresses)),
    ),
    decision: Option.getOrNull(
      Option.map(decision, ({ itemId, reasoning }) => ({ itemId, reasoning })),
    ),
  })),
})
