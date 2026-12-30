import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { DirectCandidate } from '@inzpro/api-contracts/modules/candidates/requests/format'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { InvalidRequest } from '@inzpro/api-contracts/utils/api-error'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Effect, Option, Schema } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as CandidateQueue from '../application/CandidateQueue.js'
import * as DecideCandidateCommand from '../application/DecideCandidateCommand.js'
import * as SubmitCandidatesCommand from '../application/SubmitCandidatesCommand.js'

const denied = () => Effect.fail(new StaffPermissionRequired())

export const layer = HttpApiBuilder.group(ServerApi, 'Candidates', handlers =>
  handlers
    .handle('ListCandidateBatches', ({ query }) =>
      Effect.gen(function* () {
        return yield* CandidateQueue.batches((yield* CurrentUser).id, query)
      }).pipe(Effect.catchTags({ StaffPermissionMissing: denied })),
    )
    .handle('ListCandidates', ({ query }) =>
      Effect.gen(function* () {
        return yield* CandidateQueue.list((yield* CurrentUser).id, query)
      }).pipe(Effect.catchTags({ StaffPermissionMissing: denied })),
    )
    .handle('GetCandidate', ({ params }) =>
      Effect.gen(function* () {
        const found = yield* CandidateQueue.detail((yield* CurrentUser).id, params.id)

        if (Option.isNone(found)) {
          return null
        }

        return {
          ...found.value,
          history: found.value.history.map(event => ({
            ...event,
            actorId: Option.getOrNull(event.actorId),
            reason: Option.getOrNull(event.reason),
            note: Option.getOrNull(event.note),
            createdAt: dateTimeUtcToUtcIsoDateTime(event.createdAt),
          })),
        }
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
            origin: 'manual',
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
