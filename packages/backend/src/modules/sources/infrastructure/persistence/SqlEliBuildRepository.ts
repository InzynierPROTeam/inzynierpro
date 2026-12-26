import { EliWarningIndex } from '@inzpro/domain/modules/learning-content/eli-build'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { EliBuildRepository } from '../../application/ports/EliBuildRepository.js'
import { makeEliBuildWriteStatements } from './EliBuildWriteStatements.js'

const batchSize = 500

export const layer = Layer.effect(
  EliBuildRepository,
  Effect.gen(function* () {
    const statements = makeEliBuildWriteStatements(yield* SqlClient.SqlClient)
    const wrap = InfrastructureError.wrap('EliBuildRepository')

    return EliBuildRepository.of({
      create: Effect.fn('Sources.SqlEliBuildRepository.create')(function* (input) {
        return yield* statements.create({ ...input, actorId: Option.some(input.actorId) })
      }, wrap),
      complete: Effect.fn('Sources.SqlEliBuildRepository.complete')(function* (
        id,
        editionId,
        { warnings, changes, ...summary },
      ) {
        yield* statements.complete({
          id,
          editionId: Option.some(editionId),
          report: Option.some(summary),
          failureReason: Option.none(),
        })

        const warningRows = warnings.map((warning, position) => ({
          buildId: id,
          position: EliWarningIndex.make(position),
          kind: warning.kind,
          reason: Option.fromUndefinedOr(warning.reason),
          instruction: Option.fromUndefinedOr(warning.instruction),
          address: warning.address,
          handled: warning.handled,
          resolutionAddress: warning.resolutionAddress,
        }))

        for (const batch of Arr.chunksOf(warningRows, batchSize)) {
          yield* statements.addWarnings(batch)
        }

        const changeRows = changes.map((change, position) => ({
          ...change,
          buildId: id,
          position,
        }))

        for (const batch of Arr.chunksOf(changeRows, batchSize)) {
          yield* statements.addInstructions(batch)
        }
      }, wrap),
      recordFailure: Effect.fn('Sources.SqlEliBuildRepository.recordFailure')(function* (
        id,
        reason,
      ) {
        yield* statements.recordFailure({ id, failureReason: Option.some(reason) })
      }, wrap),
      removeEditionBuilds: Effect.fn('Sources.SqlEliBuildRepository.removeEditionBuilds')(
        function* (editionId) {
          yield* statements.removeEditionBuilds(editionId)
        },
        wrap,
      ),
      updateWarnings: Effect.fn('Sources.SqlEliBuildRepository.updateWarnings')(function* (
        warnings,
      ) {
        for (const { buildId, index, handled, address, resolutionAddress } of warnings) {
          yield* statements.updateWarning({
            buildId,
            position: index,
            handled,
            address,
            resolutionAddress,
          })
        }
      }, wrap),
    })
  }),
)
