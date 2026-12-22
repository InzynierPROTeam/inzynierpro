import { Array as Arr, Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ExamBlueprintReader } from '../../application/ports/ExamBlueprintReader.js'
import { makeBlueprintStatements, readBlueprint } from './BlueprintStatements.js'

export const layer = Layer.effect(
  ExamBlueprintReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeBlueprintStatements(sql)

    return ExamBlueprintReader.of({
      assignedTo: Effect.fn('ExamBlueprintReader.assignedTo')(function* (pathId) {
        return yield* readBlueprint(statements, yield* statements.findPathVersion(pathId))
      }, InfrastructureError.wrap('ExamBlueprintReader')),
      availability: Effect.fn('ExamBlueprintReader.availability')(
        blueprint => statements.findSectionAvailability(blueprint),
        InfrastructureError.wrap('ExamBlueprintReader'),
      ),
      candidates: Effect.fn('ExamBlueprintReader.candidates')(
        blueprint => statements.findSectionCandidates(blueprint),
        InfrastructureError.wrap('ExamBlueprintReader'),
      ),
      answerIds: Effect.fn('ExamBlueprintReader.answerIds')(function* (revisionIds) {
        return Arr.isReadonlyArrayNonEmpty(revisionIds)
          ? yield* statements.findCandidateAnswers(revisionIds)
          : []
      }, InfrastructureError.wrap('ExamBlueprintReader')),
    })
  }),
)
