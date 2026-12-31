import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { DirectCandidate } from '@inzpro/api-contracts/modules/candidates/requests/format'
import { OralCategoryAssignmentInvalid } from '@inzpro/api-contracts/modules/oral-categories/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { InvalidRequest } from '@inzpro/api-contracts/utils/api-error'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { manualOrigin } from '@inzpro/domain/modules/candidates/candidate'
import { Effect, Option, Schema } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/runtime/database/OffsetPagination.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as ApproveCategoryReviewCommand from '../application/ApproveCategoryReviewCommand.js'
import * as CandidateQueue from '../application/CandidateQueue.js'
import * as DecideCandidateCommand from '../application/DecideCandidateCommand.js'
import * as ExpireCandidatesCommand from '../application/ExpireCandidatesCommand.js'
import * as SubmitCandidatesCommand from '../application/SubmitCandidatesCommand.js'
import { CategoryReviewPayload } from '../domain/CategoryReview.js'
import * as CategoryReviewResponseMapper from './CategoryReviewResponseMapper.js'

const invalid = () => Effect.fail(new OralCategoryAssignmentInvalid())
const denied = () => Effect.fail(new StaffPermissionRequired())

export const layer = HttpApiBuilder.group(ServerApi, 'Candidates', handlers =>
  handlers
    .handle('GetCategoryReview', ({ params }) =>
      Effect.gen(function* () {
        return Option.getOrNull(
          Option.map(
            yield* CandidateQueue.categoryReview((yield* CurrentUser).id, params.id),
            CategoryReviewResponseMapper.toCategoryReviewResponse,
          ),
        )
      }).pipe(Effect.catchTags({ StaffPermissionMissing: denied })),
    )
    .handle('ApproveCategoryReview', ({ params, payload }) =>
      Effect.gen(function* () {
        return yield* ApproveCategoryReviewCommand.execute({
          actorId: (yield* CurrentUser).id,
          id: params.id,
          payload: yield* Schema.decodeEffect(CategoryReviewPayload)(payload).pipe(
            Effect.catchTag('SchemaError', invalid),
          ),
        })
      }).pipe(
        Effect.catchTags({
          StaffPermissionMissing: denied,
          WorkChangeRefused: invalid,
          WorkItemNotFound: invalid,
          QuestionDocumentNotFound: invalid,
          OralCategoryNotFound: invalid,
        }),
      ),
    )
    .handle('ListCandidateBatches', ({ query }) =>
      Effect.gen(function* () {
        yield* ExpireCandidatesCommand.execute()

        return yield* CandidateQueue.batches((yield* CurrentUser).id, query)
      }).pipe(Effect.catchTags({ StaffPermissionMissing: denied })),
    )
    .handle('ListCandidates', ({ query }) =>
      Effect.gen(function* () {
        yield* ExpireCandidatesCommand.execute()

        return yield* CandidateQueue.list((yield* CurrentUser).id, query)
      }).pipe(Effect.catchTags({ StaffPermissionMissing: denied })),
    )
    .handle('GetCandidate', ({ params }) =>
      Effect.gen(function* () {
        yield* ExpireCandidatesCommand.execute()

        return Option.getOrNull(yield* CandidateQueue.detail((yield* CurrentUser).id, params.id))
      }).pipe(Effect.catchTags({ StaffPermissionMissing: denied })),
    )
    .handle('ListCandidateHistory', ({ params, query }) =>
      Effect.gen(function* () {
        yield* ExpireCandidatesCommand.execute()

        const history = yield* CandidateQueue.history((yield* CurrentUser).id, params.id, query)

        return mapOffsetPage(history, event => ({
          ...event,
          actorId: Option.getOrNull(event.actorId),
          reason: Option.getOrNull(event.reason),
          note: Option.getOrNull(event.note),
          createdAt: dateTimeUtcToUtcIsoDateTime(event.createdAt),
        }))
      }).pipe(Effect.catchTags({ StaffPermissionMissing: denied })),
    )
    .handle('AddCandidate', ({ payload }) =>
      Effect.gen(function* () {
        const { kind, question, ...metadata } = yield* Schema.decodeUnknownEffect(DirectCandidate)(
          payload,
        ).pipe(Effect.mapError(() => new InvalidRequest({ message: 'Invalid candidate.' })))

        const result = yield* SubmitCandidatesCommand.execute({
          actorId: (yield* CurrentUser).id,
          input: {
            origin: manualOrigin,
            label: 'Admin',
            candidates: [{ kind, question, metadata }],
          },
        })

        return result.candidates[0]
      }).pipe(Effect.catchTags({ StaffPermissionMissing: denied })),
    )
    .handle('DecideCandidate', ({ params, payload }) =>
      Effect.gen(function* () {
        return yield* DecideCandidateCommand.execute({
          actorId: (yield* CurrentUser).id,
          id: params.id,
          input: payload,
        })
      }).pipe(Effect.catchTags({ StaffPermissionMissing: denied })),
    ),
)
