import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import {
  ExamSectionName,
  ExamSectionPosition,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { AttemptQuestionPosition } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Option } from 'effect'

import type { AnswerSheet, FrozenQuestion } from '../domain/ExamScoringPolicy.js'
import * as AttemptFixtures from './AttemptFixtures.js'

export type Mark = 'correct' | 'wrong' | 'unanswered' | 'withdrawn'

const frozenQuestion = (mark: Mark, section: number, index: number): FrozenQuestion => ({
  position: AttemptQuestionPosition.make(index + 1),
  section: ExamSectionPosition.make(section),
  questionId: WrittenQuestionId.make(AttemptFixtures.uuid(200 + index)),
  questionRevisionId: QuestionRevisionId.make(AttemptFixtures.uuid(300 + index)),
  isWithdrawn: mark === 'withdrawn',
  answer:
    mark === 'unanswered'
      ? Option.none()
      : Option.some({
          answerId: AttemptFixtures.answerId(index),
          isCorrect: mark !== 'wrong',
          answeredAt: AttemptFixtures.minutesIn(1),
        }),
})

export const answerSheet = (
  passThreshold: number,
  ...sections: ReadonlyArray<ReadonlyArray<Mark>>
): AnswerSheet => {
  const marked = sections.flatMap((marks, section) =>
    marks.map(mark => ({ mark, section: section + 1 })),
  )

  return {
    blueprintPassThreshold: QuestionCount.make(passThreshold),
    sections: sections.map((_, index) => ({
      position: ExamSectionPosition.make(index + 1),
      name: ExamSectionName.make(`Section ${index + 1}`),
    })),
    questions: marked.map(({ mark, section }, index) => frozenQuestion(mark, section, index)),
  }
}
