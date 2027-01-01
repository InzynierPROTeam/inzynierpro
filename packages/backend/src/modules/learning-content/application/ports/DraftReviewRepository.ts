import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { ImageStatus } from '@inzpro/domain/modules/learning-content/image-request'
import { DraftQueue } from '@inzpro/domain/modules/learning-content/question-draft'
import { QuestionReferencePosition } from '@inzpro/domain/modules/learning-content/question-reference'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Context, Schema, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import {
  DraftReview,
  ClaimedDraft,
  ReviewTarget,
  DraftRouting,
  ReviewGuidelines,
  type DraftRelease,
} from '../../domain/DraftReview.js'
import { EditorialFilters } from '../../domain/EditorialFilters.js'
import { ImageProposal, ImageDecision, type ImageRequest } from '../../domain/ImageRequest.js'

export const Reviewer = Schema.Struct({
  actorId: UserId,
  clientId: OauthClientKey,
  now: DateTimeUtc,
})

export const ClaimRequest = Schema.Struct({
  ...Reviewer.fields,
  ...EditorialFilters.fields,
  state: DraftQueue,
  revisionId: Schema.optionalKey(Uuid),
  limit: Schema.Int,
  until: DateTimeUtc,
})

export const ReviewRequest = Schema.Struct({ ...Reviewer.fields, ...ReviewTarget.fields })

export const RouteRequest = Schema.Struct({ ...Reviewer.fields, ...DraftRouting.fields })

export const CorrectionRequest = Schema.Struct({
  ...ReviewRequest.fields,
  guidelinesVersions: Schema.Array(ReviewGuidelines),
})

const reviewUnitFields = {
  position: QuestionReferencePosition,
  address: Schema.NullOr(DocumentSectionAddress),
  editionId: Schema.NullOr(DocumentEditionId),
  inScope: Schema.Boolean,
}

export const ReviewUnit = Schema.Struct({
  ...reviewUnitFields,
  contents: Schema.Array(RichContent),
})

export const ReviewUnitRow = Schema.Struct({
  ...reviewUnitFields,
  content: Schema.NullOr(RichContent),
})

export const ReviewCheckOption = Schema.Struct({
  id: Uuid,
  prompt: Schema.String,
  explanation: RichContent,
  text: Schema.String,
  isCorrect: Schema.Boolean,
})

export const ReviewDetails = Schema.Struct({
  complete: Schema.Boolean,
  expertAllowed: Schema.Boolean,
  blocker: Schema.OptionFromNullOr(Schema.String),
})

export const RequestImage = Schema.Struct({
  actorId: UserId,
  clientId: OauthClientKey,
  proposal: ImageProposal,
})

export const ReviewImage = Schema.Struct({
  actorId: UserId,
  clientId: Schema.optionalKey(OauthClientKey),
  ...ImageDecision.fields,
})

export const ListImages = Schema.Struct({
  status: ImageStatus,
  reviewerId: Schema.optionalKey(UserId),
  limit: Schema.optionalKey(Schema.Int),
})

export const ReleasedDraft = Schema.Struct({ failedReview: Schema.Boolean })

export class DraftReviewRepository extends Context.Service<
  DraftReviewRepository,
  {
    readonly requestImage: (
      input: typeof RequestImage.Type,
    ) => Effect.Effect<Option.Option<typeof ImageRequest.Type>, InfrastructureError>
    readonly reviewImage: (
      input: typeof ReviewImage.Type,
    ) => Effect.Effect<Option.Option<typeof ImageRequest.Type>, InfrastructureError>
    readonly images: (
      input: typeof ListImages.Type,
    ) => Effect.Effect<ReadonlyArray<typeof ImageRequest.Type>, InfrastructureError>
    readonly units: (
      input: typeof ReviewRequest.Type,
    ) => Effect.Effect<ReadonlyArray<typeof ReviewUnit.Type>, InfrastructureError>
    readonly details: (
      input: typeof ReviewTarget.Type,
    ) => Effect.Effect<
      typeof ReviewDetails.Type & { readonly checks: ReadonlyArray<Uuid> },
      InfrastructureError
    >
    readonly claim: (
      input: typeof ClaimRequest.Type,
    ) => Effect.Effect<
      ReadonlyArray<
        typeof ClaimedDraft.Type & { readonly checks: ReadonlyArray<typeof ReviewCheckOption.Type> }
      >,
      InfrastructureError
    >
    readonly route: (input: typeof RouteRequest.Type) => Effect.Effect<boolean, InfrastructureError>
    readonly release: (
      input: typeof DraftRelease.Type,
    ) => Effect.Effect<Option.Option<typeof ReleasedDraft.Type>, InfrastructureError>
    readonly archive: (
      input: typeof CorrectionRequest.Type,
    ) => Effect.Effect<void, InfrastructureError>
    readonly lock: (
      input: typeof ReviewRequest.Type,
    ) => Effect.Effect<Option.Option<typeof ClaimedDraft.Type>, InfrastructureError>
    readonly record: (
      input: typeof ReviewRequest.Type,
      review: DraftReview,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/learning-content/DraftReviewRepository') {}
