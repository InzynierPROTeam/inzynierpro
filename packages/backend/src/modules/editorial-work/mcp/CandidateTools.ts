import {
  DirectCandidate,
  candidateValidation,
} from '@inzpro/api-contracts/modules/candidates/requests/format'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { mcpOrigin } from '@inzpro/domain/modules/candidates/candidate'
import { Array as Arr, Effect, Result, Schema, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { ProposalLimits } from '~backend/runtime/mcp/ProposalLimits.js'
import { refuse, reportInfrastructureFailure } from '~backend/runtime/mcp/ToolBoundary.js'

import * as CandidateQueue from '../application/CandidateQueue.js'
import * as ClaimCandidatesCommand from '../application/ClaimCandidatesCommand.js'
import * as DecideCandidateCommand from '../application/DecideCandidateCommand.js'
import * as ExpireCandidatesCommand from '../application/ExpireCandidatesCommand.js'
import * as SubmitCandidatesCommand from '../application/SubmitCandidatesCommand.js'
import { CandidateToolkit } from './CandidateToolkit.js'

const defaultLimit = 5
const decode = Schema.decodeUnknownResult(DirectCandidate, candidateValidation)

export const layer = CandidateToolkit.toLayer({
  read_candidate: ({ id }) =>
    Effect.gen(function* () {
      const { userId } = yield* CurrentStaff
      yield* ExpireCandidatesCommand.execute()
      const found = yield* CandidateQueue.detail(userId, id)

      if (Option.isNone(found)) {
        return yield* refuse('Candidate not found.')
      }

      const { note: _, ...metadata } = found.value.metadata

      return { ...found.value, metadata, matches: yield* CandidateQueue.matches(id) }
    }).pipe(
      Effect.catchTags({
        StaffPermissionMissing: () => refuse('Requires content:edit.'),
        InfrastructureError: reportInfrastructureFailure,
      }),
    ),
  resolve_candidate: ({ id, decision }) =>
    Effect.gen(function* () {
      const { userId } = yield* CurrentStaff
      yield* (yield* ProposalLimits).take(userId)

      const changed = yield* DecideCandidateCommand.execute({
        id,
        actorId: userId,
        input: decision,
        requireClaim: true,
      })

      if (!changed) {
        return yield* refuse('Requires your active claim and a valid target of the same kind.')
      }

      return { id, status: decision.status }
    }).pipe(
      Effect.catchTags({
        StaffPermissionMissing: () => refuse('Requires content:edit.'),
        InfrastructureError: reportInfrastructureFailure,
      }),
    ),
  next_candidates: input =>
    Effect.gen(function* () {
      const { userId } = yield* CurrentStaff
      yield* (yield* ProposalLimits).take(userId)

      return {
        candidates: yield* ClaimCandidatesCommand.execute({
          actorId: userId,
          filters: {
            ...input,
            limit: input.limit ?? defaultLimit,
          },
        }),
      }
    }).pipe(
      Effect.catchTags({
        StaffPermissionMissing: () => refuse('Requires content:edit.'),
        InfrastructureError: reportInfrastructureFailure,
      }),
    ),
  submit_candidates: ({ label, description, candidates }) =>
    Effect.gen(function* () {
      const { userId } = yield* CurrentStaff
      yield* (yield* StaffAccess).require(userId, contentEditPermission)
      yield* (yield* ProposalLimits).take(userId)

      const decoded = candidates.map(candidate => decode(candidate))

      const invalidIndices = decoded.flatMap((result, index) =>
        Result.isFailure(result) ? [index] : [],
      )

      const valid = Arr.getSuccesses(decoded).map(({ kind, question, ...metadata }) => ({
        kind,
        question,
        metadata,
      }))

      if (invalidIndices.length > 0 || !Arr.isArrayNonEmpty(valid)) {
        return { invalidIndices }
      }

      return yield* SubmitCandidatesCommand.execute({
        actorId: userId,
        input: {
          origin: mcpOrigin,
          label,
          description,
          candidates: valid,
        },
      })
    }).pipe(
      Effect.catchTags({
        StaffPermissionMissing: () => refuse('Requires content:edit.'),
        InfrastructureError: reportInfrastructureFailure,
      }),
    ),
})
