import {
  type ExamBlueprintId,
  type ExamBlueprintVersion,
  firstExamBlueprintVersion,
  nextExamBlueprintVersion,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Effect, Layer, Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ExamBlueprintDraft } from '../domain/ExamBlueprint.js'
import * as ExamBlueprintPolicy from '../domain/ExamBlueprintPolicy.js'
import { InvalidExamBlueprint } from '../domain/MockExamErrors.js'
import { ExamBlueprintNotFound } from './MockExamApplicationErrors.js'
import { ExamBlueprintRepository } from './ports/ExamBlueprintRepository.js'

export class ExamBlueprintPublication extends Context.Service<
  ExamBlueprintPublication,
  {
    readonly publishVersion: (
      blueprintId: ExamBlueprintId,
      draft: ExamBlueprintDraft,
    ) => Effect.Effect<ExamBlueprintVersion, InvalidExamBlueprint | InfrastructureError>
    readonly assign: (
      blueprintId: ExamBlueprintId,
      pathId: QualificationPathId,
    ) => Effect.Effect<void, ExamBlueprintNotFound | InvalidExamBlueprint | InfrastructureError>
  }
>()('backend/mock-exams/ExamBlueprintPublication') {
  static readonly layer = Layer.effect(
    ExamBlueprintPublication,
    Effect.gen(function* () {
      const examBlueprintRepository = yield* ExamBlueprintRepository

      return ExamBlueprintPublication.of({
        publishVersion: Effect.fn('MockExams.ExamBlueprintPublication.publishVersion')(
          function* (blueprintId, draft) {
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
          },
        ),
        assign: Effect.fn('MockExams.ExamBlueprintPublication.assign')(
          function* (blueprintId, pathId) {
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
          },
        ),
      })
    }),
  )
}
