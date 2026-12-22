import type { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import type {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import {
  type ExamSectionPosition,
  tooFewExamQuestions,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Effect } from 'effect'

import { MockExamUnavailable } from './MockExamErrors.js'

export type ExamCandidate = {
  readonly section: ExamSectionPosition
  readonly questionId: WrittenQuestionId
  readonly questionRevisionId: QuestionRevisionId
}

export type DrawnQuestion = ExamCandidate & {
  readonly answerIds: ReadonlyArray<QuestionAnswerId>
}

export const takeFromSections = Effect.fnUntraced(function* (
  sections: ReadonlyArray<{
    readonly position: ExamSectionPosition
    readonly questionCount: QuestionCount
  }>,
  shuffledCandidates: ReadonlyArray<ExamCandidate>,
) {
  const taken: Array<ExamCandidate> = []

  for (const section of sections) {
    const eligible = shuffledCandidates.filter(candidate => candidate.section === section.position)

    if (eligible.length < section.questionCount) {
      return yield* new MockExamUnavailable({ reason: tooFewExamQuestions })
    }

    taken.push(...eligible.slice(0, section.questionCount))
  }

  return taken
})
