import type { NoReferenceImpactPayload } from '@inzpro/api-contracts/modules/work-items/requests'
import { Option, type Effect } from 'effect'
import {
  toChangeResponse as toEliAmendmentChangeDto,
  toEditionWarningResponse as toEditionWarningDto,
} from '~backend/modules/sources/http/SharedEliBuildResponseMapper.js'
import { toResponse as toDocumentSectionDto } from '~backend/modules/sources/http/SharedSectionResponseMapper.js'
import type { EditionReview, EditionReviewChange } from '~backend/modules/sources/public.js'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'

import type * as GetReferenceCheckQuery from '../application/GetReferenceCheckQuery.js'

export const toEditionReviewDto = (review: EditionReview) => ({
  ...review,
  addedCount: Option.getOrNull(review.addedCount),
  changedCount: Option.getOrNull(review.changedCount),
  removedCount: Option.getOrNull(review.removedCount),
  warnings: review.warnings.map(toEditionWarningDto),
})

export const editionReviewContents = ({ before, after }: EditionReviewChange) => [
  ...Option.toArray(before.content),
  ...Option.toArray(after.content),
]

export const toEditionReviewChangeDto = (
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
  before: toDocumentSectionDto(before, addresses),
  after: toDocumentSectionDto(after, addresses),
  beforePosition,
  afterPosition,
  buildIdentifier,
  instructions: instructions.map(toEliAmendmentChangeDto),
  manualInstructions,
})

type ReferenceCheckDetailsModel = Effect.Success<ReturnType<typeof GetReferenceCheckQuery.execute>>

export const referenceCheckContents = (check: ReferenceCheckDetailsModel) =>
  check.fragments.flatMap(({ before, after }) =>
    [before, after].flatMap(section =>
      Option.toArray(Option.flatMap(section, unit => unit.content)),
    ),
  )

export const toReferenceCheckDto = (
  check: ReferenceCheckDetailsModel,
  addresses: ContentAssetAddresses,
) => ({
  ...check,
  verification: Option.getOrNull(check.verification),
  fragments: check.fragments.map(({ before, after, beforeAddress, afterAddress, decision }) => ({
    beforeAddress: Option.getOrNull(beforeAddress),
    afterAddress: Option.getOrNull(afterAddress),
    before: Option.getOrNull(Option.map(before, unit => toDocumentSectionDto(unit, addresses))),
    after: Option.getOrNull(Option.map(after, unit => toDocumentSectionDto(unit, addresses))),
    decision: Option.getOrNull(
      Option.map(decision, ({ itemId, reasoning }) => ({ itemId, reasoning })),
    ),
  })),
})

export const toFragmentVersionPair = (
  fragment: (typeof NoReferenceImpactPayload.Type)['fragment'],
) => ({
  beforeAddress: Option.fromNullishOr(fragment.beforeAddress),
  afterAddress: Option.fromNullishOr(fragment.afterAddress),
})
