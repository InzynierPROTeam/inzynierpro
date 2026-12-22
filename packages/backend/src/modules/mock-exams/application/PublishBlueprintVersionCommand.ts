import {
  type ExamBlueprintId,
  firstExamBlueprintVersion,
  nextExamBlueprintVersion,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { MockExamReader } from '~backend/modules/mock-exams/application/MockExamReader.js'
import { MockExamRepository } from '~backend/modules/mock-exams/application/MockExamRepository.js'
import { InvalidExamBlueprint } from '~backend/modules/mock-exams/domain/Errors.js'
import type { ExamBlueprintDraft } from '~backend/modules/mock-exams/domain/ExamBlueprintModel.js'
import { examBlueprintViolation } from '~backend/modules/mock-exams/domain/ExamBlueprintRules.js'

export const publishBlueprintVersion = Effect.fn('MockExams.publishBlueprintVersion')(function* (
  blueprintId: ExamBlueprintId,
  draft: ExamBlueprintDraft,
) {
  const mockExamReader = yield* MockExamReader
  const mockExamRepository = yield* MockExamRepository
  const transaction = yield* Transaction

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* mockExamRepository.createBlueprint(blueprintId)
      yield* mockExamRepository.lockBlueprint(blueprintId)

      const pathIds = yield* mockExamReader.assignedPaths(blueprintId)
      const pathDocuments = yield* Effect.forEach(pathIds, mockExamReader.pathDocumentIds)
      const violation = examBlueprintViolation(draft, pathDocuments)

      if (Option.isSome(violation)) {
        return yield* new InvalidExamBlueprint({ reason: violation.value })
      }

      const latest = yield* mockExamReader.blueprint(blueprintId)

      const version = Option.match(latest, {
        onNone: () => firstExamBlueprintVersion,
        onSome: current => nextExamBlueprintVersion(current.version),
      })

      yield* mockExamRepository.insertBlueprintVersion({ ...draft, blueprintId, version })

      return version
    }),
  )
})
