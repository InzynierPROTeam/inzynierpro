import type { ExamBlueprintId } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import * as ExamBlueprintPolicy from '../domain/ExamBlueprintPolicy.js'
import { InvalidExamBlueprint } from '../domain/MockExamErrors.js'
import { ExamBlueprintNotFound } from './MockExamApplicationErrors.js'
import { ExamBlueprintRepository } from './ports/ExamBlueprintRepository.js'

export const execute = Effect.fn('AssignBlueprintCommand.execute')(function* (
  blueprintId: ExamBlueprintId,
  pathId: QualificationPathId,
) {
  const transaction = yield* Transaction
  const examBlueprintRepository = yield* ExamBlueprintRepository

  yield* transaction.run(
    Effect.gen(function* () {
      yield* examBlueprintRepository.lock(blueprintId)

      const latest = yield* examBlueprintRepository.latest(blueprintId)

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

      const violation = ExamBlueprintPolicy.violationOf(draft, [
        yield* examBlueprintRepository.pathDocumentIds(pathId),
      ])

      if (Option.isSome(violation)) {
        return yield* new InvalidExamBlueprint({ reason: violation.value })
      }

      yield* examBlueprintRepository.assign(pathId, blueprintId)
    }),
  )
})
