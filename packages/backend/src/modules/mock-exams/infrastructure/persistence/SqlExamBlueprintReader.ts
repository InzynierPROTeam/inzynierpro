import type { ExamBlueprintId } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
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

    const withPaths = Effect.fnUntraced(function* (blueprintIds: ReadonlyArray<ExamBlueprintId>) {
      if (!Arr.isReadonlyArrayNonEmpty(blueprintIds)) {
        return []
      }

      const assignments = yield* catalogue.findAssignments(blueprintIds)
      const paths = Map.groupBy(assignments, assignment => assignment.blueprintId)

      return yield* Effect.forEach(blueprintIds, id =>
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
      managedPage: Effect.fn('MockExams.SqlExamBlueprintReader.managedPage')(function* (request) {
        const { data, meta } = yield* catalogue.paginateBlueprints(undefined, request)

        return { data: yield* withPaths(data.map(({ id }) => id)), meta }
      }, InfrastructureError.wrap('ExamBlueprintReader')),
      managed: Effect.fn('MockExams.SqlExamBlueprintReader.managed')(function* (blueprintId) {
        const found = yield* catalogue.findBlueprint(blueprintId)

        if (Option.isNone(found)) {
          return Option.none()
        }

        return Arr.head(yield* withPaths([found.value.id]))
      }, InfrastructureError.wrap('ExamBlueprintReader')),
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
