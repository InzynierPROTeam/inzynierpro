import { ExamSectionPosition } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Array as Arr, Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ExamBlueprintRepository } from '../../application/ports/ExamBlueprintRepository.js'
import { makeBlueprintStatements, readBlueprint } from './BlueprintStatements.js'

export const layer = Layer.effect(
  ExamBlueprintRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeBlueprintStatements(sql)

    return ExamBlueprintRepository.of({
      createIfMissing: Effect.fn('SqlExamBlueprintRepository.createIfMissing')(
        blueprintId => statements.createBlueprint({ id: blueprintId }),
        InfrastructureError.wrap('ExamBlueprintRepository'),
      ),
      lock: Effect.fn('SqlExamBlueprintRepository.lock')(
        blueprintId => statements.lockBlueprint(blueprintId),
        InfrastructureError.wrap('ExamBlueprintRepository'),
      ),
      latest: Effect.fn('SqlExamBlueprintRepository.latest')(function* (blueprintId) {
        return yield* readBlueprint(statements, yield* statements.findLatestVersion(blueprintId))
      }, InfrastructureError.wrap('ExamBlueprintRepository')),
      assignedPaths: Effect.fn('SqlExamBlueprintRepository.assignedPaths')(function* (blueprintId) {
        const paths = yield* statements.findAssignedPaths(blueprintId)

        return paths.map(path => path.qualificationPathId)
      }, InfrastructureError.wrap('ExamBlueprintRepository')),
      pathDocumentIds: Effect.fn('SqlExamBlueprintRepository.pathDocumentIds')(function* (pathId) {
        const documents = yield* statements.findPathDocuments(pathId)

        return documents.map(document => document.documentId)
      }, InfrastructureError.wrap('ExamBlueprintRepository')),
      addVersion: Effect.fn('SqlExamBlueprintRepository.addVersion')(function* (
        blueprintId,
        version,
        draft,
      ) {
        yield* statements.addVersion({
          blueprintId,
          version,
          durationMinutes: draft.durationMinutes,
          passThreshold: draft.passThreshold,
        })

        const sections = draft.sections.map((section, index) => ({
          blueprintId,
          version,
          position: ExamSectionPosition.make(index + 1),
          name: section.name,
          questionCount: section.questionCount,
        }))

        const documents = draft.sections.flatMap((section, index) =>
          section.documentIds.map(documentId => ({
            blueprintId,
            version,
            sectionPosition: ExamSectionPosition.make(index + 1),
            documentId,
          })),
        )

        if (Arr.isArrayNonEmpty(sections)) {
          yield* statements.addSections(sections)
        }

        if (Arr.isArrayNonEmpty(documents)) {
          yield* statements.addSectionDocuments(documents)
        }
      }, InfrastructureError.wrap('ExamBlueprintRepository')),
      assign: Effect.fn('SqlExamBlueprintRepository.assign')(
        (pathId, blueprintId) =>
          statements.assignBlueprint({ qualificationPathId: pathId, blueprintId }),
        InfrastructureError.wrap('ExamBlueprintRepository'),
      ),
    })
  }),
)
