import {
  type ExamBlueprintId,
  firstExamBlueprintVersion,
  nextExamBlueprintVersion,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import type { ExamBlueprintDraft } from '../domain/ExamBlueprint.js'
import * as ExamBlueprintPolicy from '../domain/ExamBlueprintPolicy.js'
import { InvalidExamBlueprint } from '../domain/MockExamErrors.js'
import { ExamBlueprintRepository } from './ports/ExamBlueprintRepository.js'

export const execute = Effect.fn('PublishBlueprintVersionCommand.execute')(function* (
  blueprintId: ExamBlueprintId,
  draft: ExamBlueprintDraft,
) {
  const transaction = yield* Transaction
  const examBlueprintRepository = yield* ExamBlueprintRepository

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* examBlueprintRepository.createIfMissing(blueprintId)
      yield* examBlueprintRepository.lock(blueprintId)

      const pathIds = yield* examBlueprintRepository.assignedPaths(blueprintId)

      const pathDocuments = yield* Effect.forEach(pathIds, pathId =>
        examBlueprintRepository.pathDocumentIds(pathId),
      )

      const violation = ExamBlueprintPolicy.violationOf(draft, pathDocuments)

      if (Option.isSome(violation)) {
        return yield* new InvalidExamBlueprint({ reason: violation.value })
      }

      const latest = yield* examBlueprintRepository.latest(blueprintId)

      const version = Option.match(latest, {
        onNone: () => firstExamBlueprintVersion,
        onSome: current => nextExamBlueprintVersion(current.version),
      })

      yield* examBlueprintRepository.addVersion(blueprintId, version, draft)

      return version
    }),
  )
})
