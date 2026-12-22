import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  ExamBlueprintId,
  ExamDurationMinutes,
  ExamSectionName,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import * as MockExams from '~backend/modules/mock-exams/layers.js'
import { assignBlueprint, publishBlueprintVersion } from '~backend/modules/mock-exams/public.js'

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

const assignDemonstrativeBlueprint = assignBlueprint(
  demonstrativeBlueprint,
  QualificationPathId.make(catalogueId('10', 1)),
)

export const seedMockExamCatalogue = assignDemonstrativeBlueprint.pipe(
  Effect.catchTag('ExamBlueprintNotFound', () =>
    publishBlueprintVersion(demonstrativeBlueprint, demonstrativeDraft).pipe(
      Effect.andThen(assignDemonstrativeBlueprint),
    ),
  ),
  Effect.provide(Layer.mergeAll(MockExams.adapters, Transaction.layer)),
)
