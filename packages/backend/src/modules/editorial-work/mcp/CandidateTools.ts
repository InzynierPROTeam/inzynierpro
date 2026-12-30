import {
  DirectCandidate,
  candidateValidation,
} from '@inzpro/api-contracts/modules/candidates/requests/format'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { mcpOrigin } from '@inzpro/domain/modules/candidates/candidate'
import { Array as Arr, Effect, Result, Schema } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { CurrentStaff } from '~backend/runtime/mcp/CurrentStaff.js'
import { ProposalLimits } from '~backend/runtime/mcp/ProposalLimits.js'
import { refuse, reportInfrastructureFailure } from '~backend/runtime/mcp/ToolBoundary.js'

import * as SubmitCandidatesCommand from '../application/SubmitCandidatesCommand.js'
import { CandidateToolkit } from './CandidateToolkit.js'

const decode = Schema.decodeUnknownResult(DirectCandidate, candidateValidation)

export const layer = CandidateToolkit.toLayer({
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
