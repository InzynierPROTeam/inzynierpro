import type { ExamBlueprintId } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { MockExamReader } from '~backend/modules/mock-exams/application/MockExamReader.js'
import { MockExamRepository } from '~backend/modules/mock-exams/application/MockExamRepository.js'
import {
  ExamBlueprintNotFound,
  InvalidExamBlueprint,
} from '~backend/modules/mock-exams/domain/Errors.js'
import { examBlueprintViolation } from '~backend/modules/mock-exams/domain/ExamBlueprintRules.js'

export const assignBlueprint = Effect.fn('MockExams.assignBlueprint')(function* (
  blueprintId: ExamBlueprintId,
  pathId: QualificationPathId,
) {
  const mockExamReader = yield* MockExamReader
  const mockExamRepository = yield* MockExamRepository
  const transaction = yield* Transaction

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* mockExamRepository.lockBlueprint(blueprintId)
      const latest = yield* mockExamReader.blueprint(blueprintId)

      if (Option.isNone(latest)) {
        return yield* new ExamBlueprintNotFound()
      }

      const draft = {
        ...latest.value,
        sections: latest.value.sections.map(section => ({
          ...section,
          documentIds: section.documents.map(document => document.id),
        })),
      }

      const violation = examBlueprintViolation(draft, [
        yield* mockExamReader.pathDocumentIds(pathId),
      ])

      if (Option.isSome(violation)) {
        return yield* new InvalidExamBlueprint({ reason: violation.value })
      }

      yield* mockExamRepository.assignBlueprint(pathId, blueprintId)
    }),
  )
})
