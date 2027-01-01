import { Uuid } from '@inzpro/domain/common/id'
import { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import {
  DraftQueue,
  VerificationReasoning,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { Schema } from 'effect'
import { Tool, Toolkit } from 'effect/ai'
import { GuidelinesVersions } from '~backend/modules/editorial-work/public.js'
import { EditorialFilters } from '~backend/modules/learning-content/public.js'
import {
  ImageProposal,
  ImageRequest,
  ImageReview,
} from '~backend/modules/learning-content/public.js'
import {
  OralClassification,
  WrittenClassification,
} from '~backend/modules/learning-content/public.js'
import {
  DraftRouting,
  DraftQuote,
  ReviewGuidelines,
} from '~backend/modules/learning-content/public.js'
import {
  ClaimedDraft,
  ReviewTarget,
  DraftReviewService,
} from '~backend/modules/learning-content/public.js'
import { StaffChanges, StaffAccess } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { ToolRefused } from '~backend/runtime/mcp/ToolBoundary.js'

import { ReferenceInput } from './ContentProposalToolkit.js'

const maximumBatch = 20

const dependencies = [
  CurrentStaff,
  StaffChanges,
  StaffAccess,
  Transaction,
  DraftReviewService,
  GuidelinesVersions,
]

const target = {
  ...ReviewTarget.fields,
  guidelinesVersions: Schema.NonEmptyArray(ReviewGuidelines),
}

const success = Schema.Struct({ revisionId: Uuid })

export const DraftReviewToolkit = Toolkit.make(
  Tool.make('request_image', {
    description:
      'Request an original illustration with prompt or fresh official act figure with editionId. Use a checkId for knowledge_check. Placement is end or a one-based block number.',
    parameters: ImageProposal,
    success: ImageRequest,
    failure: ToolRefused,
    dependencies,
  }),
  Tool.make('review_image_request', {
    description: 'Independently confirm or reject an image need with a reason.',
    parameters: ImageReview,
    success: ImageRequest,
    failure: ToolRefused,
    dependencies,
  }),
  Tool.make('route_draft', {
    description:
      'Mark your claimed draft needs_review with a reason, or release a blocked draft to its original state after resolving the blocker.',
    parameters: DraftRouting,
    success,
    failure: ToolRefused,
    dependencies,
  }),
  Tool.make('correct_draft', {
    description:
      'Replace a claimed failed draft and return it for independent verification. Supply complete question content in Markdown.',
    parameters: Schema.Struct({
      ...target,
      body: Schema.String,
      answers: Schema.optionalKey(
        Schema.Array(Schema.Struct({ text: Schema.String, isCorrect: Schema.Boolean })),
      ),
      answer: Schema.optionalKey(Schema.String),
      expansion: Schema.optionalKey(Schema.NullOr(Schema.String)),
      explanation: Schema.optionalKey(Schema.String),
      classification: Schema.optionalKey(Schema.Union([OralClassification, WrittenClassification])),
      references: Schema.Array(ReferenceInput),
    }),
    success: Schema.Struct({ revisionId: Uuid, version: QuestionDraftVersion }),
    failure: ToolRefused,
    dependencies,
  }),
  Tool.make('next_drafts', {
    description:
      'Claim up to 20 drafts for two hours. Read the returned revisions before verification or correction.',
    parameters: Schema.Struct({
      ...EditorialFilters.fields,
      state: DraftQueue,
      revisionId: Schema.optionalKey(Uuid),
      limit: Schema.optionalKey(
        Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: maximumBatch })),
      ),
    }),
    success: Schema.Struct({
      imageRequests: Schema.Array(ImageRequest),
      drafts: Schema.Array(
        Schema.Struct({
          ...ClaimedDraft.fields,
          checks: Schema.Array(
            Schema.Struct({
              revisionId: Uuid,
              prompt: Schema.String,
              explanation: Schema.String,
              options: Schema.Array(
                Schema.Struct({ text: Schema.String, isCorrect: Schema.Boolean }),
              ),
            }),
          ),
        }),
      ),
    }),
    failure: ToolRefused,
    dependencies,
  }),
  Tool.make('verify_draft', {
    description:
      'Confirm original wording, classification, all answers and checks. Quote each essential reference by position, editionId and address with at least three consecutive words of the unit and its subunits, or one of them whole, or give expert reasoning where permitted.',
    parameters: Schema.Struct({
      ...target,
      originalWording: Schema.Literal(true),
      quotes: Schema.optionalKey(Schema.Array(DraftQuote)),
      reasoning: Schema.optionalKey(VerificationReasoning),
      noChecksReason: Schema.optionalKey(VerificationReasoning),
      checkRevisionIds: Schema.optionalKey(Schema.Array(Uuid)),
    }),
    success,
    failure: ToolRefused,
    dependencies,
  }),
  Tool.make('fail_verification', {
    description:
      'Return an unverified draft to editing with specific reasons and all guidelines versions read.',
    parameters: Schema.Struct({ ...target, reasons: Schema.NonEmptyArray(VerificationReasoning) }),
    success,
    failure: ToolRefused,
    dependencies,
  }),
)
