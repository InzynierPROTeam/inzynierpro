import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  ExamBlueprintId,
  ExamDurationMinutes,
  ExamSectionName,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { assignBlueprint } from '~backend/modules/mock-exams/application/AssignBlueprintCommand.js'
import { MockExamReader } from '~backend/modules/mock-exams/application/MockExamReader.js'
import { publishBlueprintVersion } from '~backend/modules/mock-exams/application/PublishBlueprintVersionCommand.js'
import * as MockExamReaderPostgres from '~backend/modules/mock-exams/infrastructure/SqlMockExamReader.js'
import * as MockExamRepositoryPostgres from '~backend/modules/mock-exams/infrastructure/SqlMockExamRepository.js'

import { catalogueId } from './CatalogueId.js'
import { buildingLaw, technicalConditions } from './WrittenContent.js'

const demonstrativeBlueprint = ExamBlueprintId.make(catalogueId('47', 1))

export const seedMockExamCatalogue = Effect.gen(function* () {
  const mockExamReader = yield* MockExamReader
  const existing = yield* mockExamReader.blueprint(demonstrativeBlueprint)

  if (Option.isNone(existing)) {
    yield* publishBlueprintVersion(demonstrativeBlueprint, {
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
    })
  }

  yield* assignBlueprint(demonstrativeBlueprint, QualificationPathId.make(catalogueId('10', 1)))
}).pipe(
  Effect.provide(
    Layer.mergeAll(
      MockExamReaderPostgres.layer,
      MockExamRepositoryPostgres.layer,
      Transaction.layer,
    ),
  ),
)
