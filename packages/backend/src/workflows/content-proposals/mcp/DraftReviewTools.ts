import type { Uuid } from '@inzpro/domain/common/id'
import { contentEditPermission, contentVerifyPermission } from '@inzpro/domain/common/permission'
import {
  generalGuidelines,
  verificationGuidelines,
} from '@inzpro/domain/modules/guidelines/guidelines'
import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  verificationFailed,
  mcpVerification,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { toMarkdown } from '@inzpro/rich-content/to-markdown'
import { Array as Arr, Effect, Option } from 'effect'
import { GuidelinesVersions } from '~backend/modules/editorial-work/public.js'
import { DraftReviewService, DraftReview } from '~backend/modules/learning-content/public.js'
import { type ReviewTarget } from '~backend/modules/learning-content/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { refuse, reportInfrastructureFailure } from '~backend/runtime/mcp/ToolBoundary.js'

import * as ClaimDraftsCommand from '../application/ClaimDraftsCommand.js'
import * as CorrectDraftCommand from '../application/CorrectDraftCommand.js'
import * as DraftReviewCommand from '../application/DraftReviewCommand.js'
import * as ImageRequestCommand from '../application/ImageRequestCommand.js'
import * as RouteDraftCommand from '../application/RouteDraftCommand.js'
import * as ContentProposalMapper from './ContentProposalMapper.js'
import { DraftReviewToolkit } from './DraftReviewToolkit.js'

const defaultBatch = 5

const reviewer = Effect.fnUntraced(function* (
  permission: typeof contentEditPermission | typeof contentVerifyPermission,
) {
  const { userId, clientId } = yield* CurrentStaff
  const staffAccess = yield* StaffAccess
  yield* staffAccess
    .require(userId, permission)
    .pipe(
      Effect.catchTag('StaffPermissionMissing', () => refuse(`Missing ${permission} permission.`)),
    )

  if (!clientId) {
    return yield* refuse('An authenticated OAuth client is required.')
  }

  return { actorId: userId, clientId }
})

const decide = Effect.fnUntraced(
  function* (
    input: typeof ReviewTarget.Type & Pick<DraftReview, 'guidelinesVersions'>,
    decision: Pick<DraftReview, 'quotes' | 'reasons' | 'noChecksReason'> & {
      readonly reasoning?: string
      readonly checkRevisionIds?: ReadonlyArray<Uuid>
    },
  ) {
    const caller = yield* reviewer(contentVerifyPermission)
    const guidelinesVersions = yield* GuidelinesVersions

    const reads = input.guidelinesVersions

    if (
      ![generalGuidelines, verificationGuidelines].every(kind =>
        reads.some(read => read.kind === kind),
      )
    ) {
      return yield* refuse('Read general and verification guidelines first.')
    }

    for (const read of reads) {
      if (!(yield* guidelinesVersions.exists({ kind: read.kind, number: read.version }))) {
        return yield* refuse('Unknown guidelines version.')
      }
    }

    yield* DraftReviewCommand.execute({
      target: { ...input, ...caller },
      review: {
        ...decision,
        origin: mcpVerification,
        clientId: Option.some(caller.clientId),
        guidelinesVersions: reads,
      },
    }).pipe(
      Effect.catchTags({
        ReviewRefused: error => refuse(error.message),
        StaffPermissionMissing: error => refuse(error.permission),
      }),
    )

    return { revisionId: input.revisionId }
  },
  Effect.catchTag('InfrastructureError', reportInfrastructureFailure),
)

export const layer = DraftReviewToolkit.toLayer({
  request_image: proposal =>
    Effect.gen(function* () {
      const caller = yield* reviewer(contentEditPermission)

      const result = yield* ImageRequestCommand.execute({ ...caller, proposal })

      if (Option.isNone(result)) {
        return yield* refuse('Invalid or occupied image field, placement or source.')
      }

      return result.value
    }).pipe(Effect.catchTag('InfrastructureError', reportInfrastructureFailure)),
  review_image_request: input =>
    Effect.gen(function* () {
      const caller = yield* reviewer(contentVerifyPermission)

      const result = yield* ImageRequestCommand.execute({ ...caller, ...input })

      if (Option.isNone(result)) {
        return yield* refuse('An independent reviewer and an open request are required.')
      }

      return result.value
    }).pipe(Effect.catchTag('InfrastructureError', reportInfrastructureFailure)),
  route_draft: input =>
    Effect.gen(function* () {
      const caller = yield* reviewer(
        input.state === verificationFailed ? contentEditPermission : contentVerifyPermission,
      )

      if (!(yield* RouteDraftCommand.execute({ ...input, ...caller }))) {
        return yield* refuse('The draft, queue or claim changed.')
      }

      return { revisionId: input.revisionId }
    }).pipe(
      Effect.catchTags({
        StaffPermissionMissing: error => refuse(error.permission),
        InfrastructureError: reportInfrastructureFailure,
      }),
    ),
  correct_draft: input =>
    Effect.gen(function* () {
      const caller = yield* reviewer(contentEditPermission)
      const guidelinesVersions = yield* GuidelinesVersions

      if (
        ![generalGuidelines, input.kind].every(kind =>
          input.guidelinesVersions.some(read => read.kind === kind),
        )
      ) {
        return yield* refuse('Read general and question guidelines first.')
      }

      for (const read of input.guidelinesVersions) {
        if (!(yield* guidelinesVersions.exists({ kind: read.kind, number: read.version }))) {
          return yield* refuse('Unknown guidelines version.')
        }
      }

      const content =
        input.kind === writtenQuestionRevision
          ? yield* ContentProposalMapper.toWrittenContent({
              ...input,
              answers: input.answers ?? [],
              explanation: input.explanation ?? '',
            })
          : yield* ContentProposalMapper.toOralContent({ ...input, answer: input.answer ?? '' })

      const version = yield* CorrectDraftCommand.execute({
        target: { ...input, ...caller },
        content,
      })

      return { revisionId: input.revisionId, version }
    }).pipe(
      Effect.catchTags({
        ReviewRefused: error => refuse(error.message),
        StaffPermissionMissing: error => refuse(error.permission),
        UnsupportedMarkdown: () => refuse('Unsupported Markdown.'),
        SchemaError: error => refuse(error.message),
        InfrastructureError: reportInfrastructureFailure,
      }),
    ),
  next_drafts: input =>
    Effect.gen(function* () {
      const caller = yield* reviewer(
        input.state === verificationFailed ? contentEditPermission : contentVerifyPermission,
      )

      const drafts = yield* ClaimDraftsCommand.execute({
        ...caller,
        ...input,
        limit: input.limit ?? defaultBatch,
      })

      return {
        imageRequests:
          input.state === verificationFailed
            ? []
            : yield* (yield* DraftReviewService).images({
                status: 'proposed',
                reviewerId: caller.actorId,
                limit: input.limit ?? defaultBatch,
              }),
        drafts: drafts.map(({ checks, ...draft }) => ({
          ...draft,
          checks: Object.values(Arr.groupBy(checks, check => check.id)).map(options => {
            const [first] = options

            return {
              revisionId: first.id,
              prompt: first.prompt,
              explanation: toMarkdown(first.explanation),
              options: options.map(({ text, isCorrect }) => ({ text, isCorrect })),
            }
          }),
        })),
      }
    }).pipe(Effect.catchTag('InfrastructureError', reportInfrastructureFailure)),
  verify_draft: input =>
    decide(input, {
      ...input,
      quotes: input.quotes ?? [],
      reasons: [],
      noChecksReason: Option.fromUndefinedOr(input.noChecksReason),
    }),
  fail_verification: input =>
    decide(input, { quotes: [], reasons: input.reasons, noChecksReason: Option.none() }),
})
