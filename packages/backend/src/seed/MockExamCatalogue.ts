import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  ExamBlueprintId,
  ExamDurationMinutes,
  ExamSectionName,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer } from 'effect'
import * as MockExams from '~backend/modules/mock-exams/layers.js'
import { ExamBlueprintPublication } from '~backend/modules/mock-exams/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { catalogueId } from './CatalogueId.js'
import { buildingLaw, technicalConditions } from './WrittenContent.js'

const demonstrativeBlueprint = ExamBlueprintId.make(catalogueId('47', 1))

const demonstrativeDraft = {
  durationMinutes: ExamDurationMinutes.make(10),
  passThreshold: QuestionCount.make(6),
  sections: [
    {
      name: ExamSectionName.make('Prawo budowlane'),
      questionCount: QuestionCount.make(5),
      documentIds: [buildingLaw],
    },
    {
      name: ExamSectionName.make('Warunki techniczne'),
      questionCount: QuestionCount.make(5),
      documentIds: [technicalConditions],
    },
  ],
}

const demonstrativePath = QualificationPathId.make(catalogueId('10', 1))

const publishDemonstrativeBlueprint = Effect.gen(function* () {
  const examBlueprintPublication = yield* ExamBlueprintPublication

  yield* examBlueprintPublication.publishVersion(demonstrativeBlueprint, demonstrativeDraft)
  yield* examBlueprintPublication.assign(demonstrativeBlueprint, demonstrativePath)
})

export const seedMockExamCatalogue = Effect.gen(function* () {
  const transaction = yield* Transaction
  const examBlueprintPublication = yield* ExamBlueprintPublication

  yield* transaction
    .run(examBlueprintPublication.assign(demonstrativeBlueprint, demonstrativePath))
    .pipe(
      Effect.catchTag('ExamBlueprintNotFound', () =>
        transaction.run(publishDemonstrativeBlueprint),
      ),
    )
}).pipe(
  Effect.provide(
    Layer.mergeAll(MockExams.services.pipe(Layer.provide(MockExams.adapters)), Transaction.layer),
  ),
)
