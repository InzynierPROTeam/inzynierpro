import type { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  type ExamSectionPosition,
  tooFewExamQuestions,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Effect, Random } from 'effect'
import { MockExamUnavailable } from '~backend/modules/mock-exams/domain/Errors.js'
import type {
  DrawnQuestion,
  ExamCandidate,
} from '~backend/modules/mock-exams/domain/MockExamAttemptModel.js'

export const drawExamQuestions = Effect.fnUntraced(function* (
  sections: ReadonlyArray<{
    readonly position: ExamSectionPosition
    readonly questionCount: QuestionCount
  }>,
  candidates: ReadonlyArray<ExamCandidate>,
) {
  const drawn: Array<ExamCandidate> = []

  for (const section of sections) {
    const eligible = candidates.filter(candidate => candidate.section === section.position)

    if (eligible.length < section.questionCount) {
      return yield* new MockExamUnavailable({ reason: tooFewExamQuestions })
    }

    const shuffled = yield* Random.shuffle(eligible)
    drawn.push(...shuffled.slice(0, section.questionCount))
  }

  return yield* Random.shuffle(drawn)
})

export const shuffleAnswerOptions = (questions: ReadonlyArray<DrawnQuestion>) =>
  Effect.forEach(questions, question =>
    Effect.map(Random.shuffle(question.answerIds), answerIds => ({ ...question, answerIds })),
  )
