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
