import { Array as Arr, Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ExamBlueprintReader } from '../../application/ports/ExamBlueprintReader.js'
import { makeBlueprintReadStatements, readBlueprint } from './BlueprintReadStatements.js'

export const layer = Layer.effect(
  ExamBlueprintReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeBlueprintReadStatements(sql)

    return ExamBlueprintReader.of({
      assignedTo: Effect.fn('MockExams.SqlExamBlueprintReader.assignedTo')(function* (pathId) {
        return yield* readBlueprint(statements, yield* statements.findPathVersion(pathId))
      }, InfrastructureError.wrap('ExamBlueprintReader')),
      availability: Effect.fn('MockExams.SqlExamBlueprintReader.availability')(
        blueprint => statements.findSectionAvailability(blueprint),
        InfrastructureError.wrap('ExamBlueprintReader'),
      ),
      candidates: Effect.fn('MockExams.SqlExamBlueprintReader.candidates')(
        blueprint => statements.findSectionCandidates(blueprint),
        InfrastructureError.wrap('ExamBlueprintReader'),
      ),
      answerIds: Effect.fn('MockExams.SqlExamBlueprintReader.answerIds')(function* (revisionIds) {
        return Arr.isReadonlyArrayNonEmpty(revisionIds)
          ? yield* statements.findCandidateAnswers(revisionIds)
          : []
      }, InfrastructureError.wrap('ExamBlueprintReader')),
    })
  }),
)
