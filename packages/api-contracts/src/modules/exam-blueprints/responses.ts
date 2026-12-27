import {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import {
  ExamBlueprintId,
  ExamBlueprintVersion,
  ExamDurationMinutes,
  ExamSectionName,
  ExamSectionPosition,
  InvalidExamBlueprintReason,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { OffsetPaginatedResponse } from '~api-contracts/utils/pagination.js'

const section = {
  position: ExamSectionPosition,
  name: ExamSectionName,
  questionCount: QuestionCount,
}

export const ManagedExamBlueprint = Schema.Struct({
  id: ExamBlueprintId,
  version: ExamBlueprintVersion,
  durationMinutes: ExamDurationMinutes,
  passThreshold: QuestionCount,
  sections: Schema.Array(
    Schema.Struct({
      ...section,
      documents: Schema.Array(
        Schema.Struct({ id: ReferenceDocumentId, title: Schema.NonEmptyString }),
      ),
    }),
  ),
  pathIds: Schema.Array(QualificationPathId),
})

export type ManagedExamBlueprint = typeof ManagedExamBlueprint.Type

export const ManagedExamBlueprints = OffsetPaginatedResponse(ManagedExamBlueprint)

export const ExamBlueprintOptions = Schema.Struct({
  paths: Schema.Array(Schema.Struct({ id: QualificationPathId, name: Schema.NonEmptyString })),
  documents: Schema.Array(
    Schema.Struct({
      id: ReferenceDocumentId,
      title: Schema.NonEmptyString,
      pathIds: Schema.Array(QualificationPathId),
    }),
  ),
})

export type ExamBlueprintOptions = typeof ExamBlueprintOptions.Type

export const ExamBlueprintPathPreview = Schema.Struct({
  violation: Schema.NullOr(InvalidExamBlueprintReason),
  sections: Schema.Array(Schema.Struct({ ...section, availableQuestionCount: QuestionCount })),
})

export type ExamBlueprintPathPreview = typeof ExamBlueprintPathPreview.Type

export const PublishedExamBlueprint = Schema.Struct({
  id: ExamBlueprintId,
  version: ExamBlueprintVersion,
})
