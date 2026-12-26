import {
  QuestionCount,
  type ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import {
  emptyExamSection,
  examDocumentOutsidePath,
  examSharedDocument,
  examThresholdOutOfRange,
  type InvalidExamBlueprintReason,
  noExamSections,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  type MockExamUnavailableReason,
  noExamBlueprint,
  tooFewExamQuestions,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Array as Arr, Option } from 'effect'

import {
  type ExamBlueprint,
  type ExamBlueprintDraft,
  type SectionAvailability,
} from './ExamBlueprint.js'

export const questionCountOf = (
  sections: ReadonlyArray<{ readonly questionCount: QuestionCount }>,
): QuestionCount =>
  QuestionCount.make(sections.reduce((total, section) => total + section.questionCount, 0))

export const draftOf = ({
  durationMinutes,
  passThreshold,
  sections,
}: ExamBlueprint): ExamBlueprintDraft => ({
  durationMinutes,
  passThreshold,
  sections: sections.map(({ name, questionCount, documents }) => ({
    name,
    questionCount,
    documentIds: documents.map(document => document.id),
  })),
})

export const violationOf = (
  draft: ExamBlueprintDraft,
  documentsOfAssignedPaths: ReadonlyArray<ReadonlyArray<ReferenceDocumentId>>,
): Option.Option<InvalidExamBlueprintReason> => {
  if (!Arr.isReadonlyArrayNonEmpty(draft.sections)) {
    return Option.some(noExamSections)
  }

  if (
    draft.sections.some(section => section.questionCount < 1 || section.documentIds.length === 0)
  ) {
    return Option.some(emptyExamSection)
  }

  if (draft.passThreshold < 1 || draft.passThreshold > questionCountOf(draft.sections)) {
    return Option.some(examThresholdOutOfRange)
  }

  const documentIds = draft.sections.flatMap(section => section.documentIds)

  if (new Set(documentIds).size < documentIds.length) {
    return Option.some(examSharedDocument)
  }

  return documentsOfAssignedPaths.every(onPath => documentIds.every(id => onPath.includes(id)))
    ? Option.none()
    : Option.some(examDocumentOutsidePath)
}

export const availableQuestionCountOf = (
  availability: ReadonlyArray<SectionAvailability>,
  position: SectionAvailability['position'],
) =>
  availability.find(section => section.position === position)?.availableQuestionCount ??
  QuestionCount.make(0)

export const unavailableReasonOf = (
  blueprint: Option.Option<ExamBlueprint>,
  availability: ReadonlyArray<SectionAvailability>,
): Option.Option<MockExamUnavailableReason> =>
  Option.match(blueprint, {
    onNone: () => Option.some(noExamBlueprint),
    onSome: ({ sections }) =>
      sections.some(
        section => availableQuestionCountOf(availability, section.position) < section.questionCount,
      )
        ? Option.some(tooFewExamQuestions)
        : Option.none(),
  })
