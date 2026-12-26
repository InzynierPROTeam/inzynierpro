import {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import {
  ExamBlueprintId,
  ExamDurationMinutes,
  ExamSectionName,
  maxExamSectionDocuments,
  maxExamSectionNameLength,
  maxExamSections,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'

export const BlueprintParams = Schema.Struct({ blueprintId: ExamBlueprintId })

export const BlueprintPathParams = Schema.Struct({
  blueprintId: ExamBlueprintId,
  pathId: QualificationPathId,
})

export const ExamBlueprintPayload = Schema.Struct({
  durationMinutes: ExamDurationMinutes,
  passThreshold: QuestionCount,
  sections: Schema.Array(
    Schema.Struct({
      name: ExamSectionName.check(Schema.isMaxLength(maxExamSectionNameLength)),
      questionCount: QuestionCount,
      documentIds: Schema.Array(ReferenceDocumentId).check(
        Schema.isMaxLength(maxExamSectionDocuments),
      ),
    }),
  ).check(Schema.isMaxLength(maxExamSections)),
})
