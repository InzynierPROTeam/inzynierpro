import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ExamBlueprintReader } from '../../application/ports/ExamBlueprintReader.js'
import { makeBlueprintCatalogueReadStatements } from './BlueprintCatalogueReadStatements.js'
import { makeBlueprintReadStatements, readBlueprint } from './BlueprintReadStatements.js'

export const layer = Layer.effect(
  ExamBlueprintReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeBlueprintReadStatements(sql)

    const catalogue = makeBlueprintCatalogueReadStatements(sql)

    const findManaged = Effect.gen(function* () {
      const assignments = yield* catalogue.findAssignments()
      const paths = Map.groupBy(assignments, assignment => assignment.blueprintId)

      return yield* Effect.forEach(yield* catalogue.findBlueprints(), ({ id }) =>
        statements.findLatestVersion(id).pipe(
          Effect.flatMap(version => readBlueprint(statements, version)),
          Effect.map(
            Option.map(blueprint => ({
              ...blueprint,
              pathIds: (paths.get(id) ?? []).map(assignment => assignment.qualificationPathId),
            })),
          ),
        ),
      ).pipe(Effect.map(Arr.getSomes))
    })

    return ExamBlueprintReader.of({
      managed: findManaged.pipe(
        InfrastructureError.wrap('ExamBlueprintReader'),
        Effect.withSpan('MockExams.SqlExamBlueprintReader.managed'),
      ),
      scopeDocuments: Effect.fn('MockExams.SqlExamBlueprintReader.scopeDocuments')(
        pathIds => catalogue.findScopeDocuments(pathIds),
        InfrastructureError.wrap('ExamBlueprintReader'),
      ),
      pathAvailability: Effect.fn('MockExams.SqlExamBlueprintReader.pathAvailability')(
        request => catalogue.findPathAvailability(request),
        InfrastructureError.wrap('ExamBlueprintReader'),
      ),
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
