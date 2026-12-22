import type {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  ExamBlueprintId,
  ExamBlueprintVersion,
  ExamDurationMinutes,
  ExamSectionName,
  ExamSectionPosition,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Schema } from 'effect'

export type ExamSectionDraft = {
  readonly name: ExamSectionName
  readonly questionCount: QuestionCount
  readonly documentIds: ReadonlyArray<ReferenceDocumentId>
}

export type ExamBlueprintDraft = {
  readonly durationMinutes: ExamDurationMinutes
  readonly passThreshold: QuestionCount
  readonly sections: ReadonlyArray<ExamSectionDraft>
}

export type ExamBlueprintSection = {
  readonly position: ExamSectionPosition
  readonly name: ExamSectionName
  readonly questionCount: QuestionCount
  readonly documents: ReadonlyArray<{ readonly id: ReferenceDocumentId; readonly title: string }>
}

export type ExamBlueprint = {
  readonly id: ExamBlueprintId
  readonly version: ExamBlueprintVersion
  readonly durationMinutes: ExamDurationMinutes
  readonly passThreshold: QuestionCount
  readonly sections: ReadonlyArray<ExamBlueprintSection>
}

export type SectionAvailability = {
  readonly position: ExamSectionPosition
  readonly availableQuestionCount: QuestionCount
}

export const noExamSections = 'no-sections'
export const emptyExamSection = 'empty-section'
export const examThresholdOutOfRange = 'threshold-out-of-range'
export const examSharedDocument = 'shared-document'
export const examDocumentOutsidePath = 'document-outside-path'

export const InvalidExamBlueprintReason = Schema.Literals([
  noExamSections,
  emptyExamSection,
  examThresholdOutOfRange,
  examSharedDocument,
  examDocumentOutsidePath,
])

export type InvalidExamBlueprintReason = typeof InvalidExamBlueprintReason.Type
