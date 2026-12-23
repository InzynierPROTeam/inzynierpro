import {
  QuestionRevisionId,
  WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { ExamSectionPosition } from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  initialAttemptQuestionVersion,
  inProgressAttempt,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'

import * as AttemptFixtures from './AttemptFixtures.js'
import type { Given } from './MockExamAttemptRepositoryContract.js'

const drawnQuestion = (number: number) => ({
  section: ExamSectionPosition.make(1),
  questionId: WrittenQuestionId.make(AttemptFixtures.uuid(400 + number)),
  questionRevisionId: QuestionRevisionId.make(AttemptFixtures.uuid(500 + number)),
  answerIds: [AttemptFixtures.answerId(number * 10 + 2), AttemptFixtures.answerId(number * 10 + 1)],
})

const revision = (number: number) => ({
  body: `Question ${number}`,
  answers: [
    { id: AttemptFixtures.answerId(number * 10 + 1), text: 'First' },
    { id: AttemptFixtures.answerId(number * 10 + 2), text: 'Second' },
  ],
})

export const newAttempt = (): Given => {
  const { id: _id, duration, closedPauses: _pauses, ...fields } = AttemptFixtures.attemptFields

  return {
    attempt: {
      ...fields,
      status: inProgressAttempt,
      questionVersion: initialAttemptQuestionVersion,
      questions: [drawnQuestion(1), drawnQuestion(2)],
    },
    duration,
    revisions: [revision(1), revision(2)],
  }
}
