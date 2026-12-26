import { ExamSectionPosition } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Array as Arr, Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ExamBlueprintRepository } from '../../application/ports/ExamBlueprintRepository.js'
import { makeBlueprintReadStatements, readBlueprint } from './BlueprintReadStatements.js'
import { makeBlueprintWriteStatements } from './BlueprintWriteStatements.js'

export const layer = Layer.effect(
  ExamBlueprintRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const reads = makeBlueprintReadStatements(sql)
    const writes = makeBlueprintWriteStatements(sql)

    const reserveId = writes.reserveBlueprintId()

    return ExamBlueprintRepository.of({
      nextId: reserveId.pipe(
        Effect.map(reserved => reserved.id),
        InfrastructureError.wrap('ExamBlueprintRepository'),
        Effect.withSpan('MockExams.SqlExamBlueprintRepository.nextId'),
      ),
      createIfMissing: Effect.fn('MockExams.SqlExamBlueprintRepository.createIfMissing')(
        blueprintId => writes.createBlueprint({ id: blueprintId }),
        InfrastructureError.wrap('ExamBlueprintRepository'),
      ),
      lock: Effect.fn('MockExams.SqlExamBlueprintRepository.lock')(
        blueprintId => writes.lockBlueprint(blueprintId),
        InfrastructureError.wrap('ExamBlueprintRepository'),
      ),
      latest: Effect.fn('MockExams.SqlExamBlueprintRepository.latest')(function* (blueprintId) {
        return yield* readBlueprint(reads, yield* reads.findLatestVersion(blueprintId))
      }, InfrastructureError.wrap('ExamBlueprintRepository')),
      assignedPaths: Effect.fn('MockExams.SqlExamBlueprintRepository.assignedPaths')(function* (
        blueprintId,
      ) {
        const paths = yield* reads.findAssignedPaths(blueprintId)

        return paths.map(path => path.qualificationPathId)
      }, InfrastructureError.wrap('ExamBlueprintRepository')),
      pathDocumentIds: Effect.fn('MockExams.SqlExamBlueprintRepository.pathDocumentIds')(function* (
        pathId,
      ) {
        const documents = yield* reads.findPathDocuments(pathId)

        return documents.map(document => document.documentId)
      }, InfrastructureError.wrap('ExamBlueprintRepository')),
      addVersion: Effect.fn('MockExams.SqlExamBlueprintRepository.addVersion')(function* (
        blueprintId,
        version,
        draft,
      ) {
        yield* writes.addVersion({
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
          yield* writes.addSections(sections)
        }

        if (Arr.isArrayNonEmpty(documents)) {
          yield* writes.addSectionDocuments(documents)
        }
      }, InfrastructureError.wrap('ExamBlueprintRepository')),
      assign: Effect.fn('MockExams.SqlExamBlueprintRepository.assign')(
        (pathId, blueprintId) =>
          writes.assignBlueprint({ qualificationPathId: pathId, blueprintId }),
        InfrastructureError.wrap('ExamBlueprintRepository'),
      ),
    })
  }),
)
