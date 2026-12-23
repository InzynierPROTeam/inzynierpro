import type { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  AttemptQuestionPosition,
  MockExamAttemptId,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { type Duration, Effect, Equal, Layer, Option } from 'effect'

import { MockExamAttemptRepository } from '../application/ports/MockExamAttemptRepository.js'
import * as AttemptClockPolicy from '../domain/AttemptClockPolicy.js'
import type { AttemptQuestion } from '../domain/AttemptQuestion.js'
import { type AttemptKey, MockExamAttempt } from '../domain/MockExamAttempt.js'
import * as MockExamAttemptDecider from '../domain/MockExamAttemptDecider.js'
import * as AttemptFixtures from './AttemptFixtures.js'

export type Revision = {
  readonly body: string
  readonly answers: ReadonlyArray<{ readonly id: QuestionAnswerId; readonly text: string }>
}

export type Content = {
  readonly duration: Duration.Duration
  readonly revisions: ReadonlyMap<QuestionRevisionId, Revision>
}

type Stored = {
  readonly attempt: MockExamAttempt
  readonly questions: ReadonlyArray<AttemptQuestion>
}

const isUnfinished = ({ attempt }: Stored) =>
  MockExamAttempt.guards.InProgress(attempt) || MockExamAttempt.guards.Paused(attempt)

const isOwnedBy = (key: Pick<AttemptKey, 'userId' | 'pathId'>) => (stored: Stored) =>
  stored.attempt.userId === key.userId && stored.attempt.pathId === key.pathId

export const layer = ({ duration, revisions }: Content) => {
  const attempts = new Map<MockExamAttemptId, Stored>()

  const change = (attemptId: MockExamAttemptId, next: (stored: Stored) => Stored) =>
    Effect.sync(() => {
      const stored = attempts.get(attemptId)

      if (stored !== undefined) {
        attempts.set(attemptId, next(stored))
      }
    })

  return Layer.mock(MockExamAttemptRepository)({
    create: ({ questions, questionVersion, status: _status, ...fields }) =>
      Effect.suspend(() => {
        if (
          [...attempts.values()].some(stored => isOwnedBy(fields)(stored) && isUnfinished(stored))
        ) {
          return Effect.die(new Error('A learner has one unfinished attempt on a path'))
        }

        const id = MockExamAttemptId.make(AttemptFixtures.uuid(1000 + attempts.size))

        attempts.set(id, {
          attempt: MockExamAttempt.cases.InProgress.make({
            ...fields,
            id,
            duration,
            closedPauses: [],
          }),
          questions: questions.map(({ answerIds, ...question }, index) => {
            const revision = Option.getOrThrow(
              Option.fromUndefinedOr(revisions.get(question.questionRevisionId)),
            )

            return {
              ...question,
              position: AttemptQuestionPosition.make(index + 1),
              body: revision.body,
              answers: answerIds.flatMap(answerId =>
                revision.answers.filter(answer => answer.id === answerId),
              ),
              isWithdrawn: false,
              selectedAnswerId: Option.none(),
              answeredAt: Option.none(),
              isFlagged: false,
              version: questionVersion,
            }
          }),
        })

        return Effect.succeed(id)
      }),
    lock: key =>
      Effect.sync(() =>
        Option.fromUndefinedOr(attempts.get(key.attemptId)).pipe(
          Option.filter(isOwnedBy(key)),
          Option.map(({ attempt }) => attempt),
        ),
      ),
    save: (attempt, event, pauses) =>
      Effect.suspend(() => {
        const stored = attempts.get(attempt.id)

        if (stored === undefined) {
          return Effect.void
        }

        const evolved = MockExamAttemptDecider.evolve(stored.attempt, event)

        if (
          !Equal.equals(attempt, evolved) ||
          !Equal.equals(pauses, AttemptClockPolicy.pausesOf(evolved))
        ) {
          return Effect.die(new Error('The saved attempt does not follow from its event'))
        }

        attempts.set(attempt.id, { ...stored, attempt: evolved })

        return Effect.void
      }),
    question: (attemptId, position) =>
      Effect.sync(() =>
        Option.fromUndefinedOr(
          attempts.get(attemptId)?.questions.find(question => question.position === position),
        ),
      ),
    saveQuestion: (attemptId, saved) =>
      change(attemptId, stored => ({
        ...stored,
        questions: stored.questions.map(question =>
          question.position === saved.position
            ? {
                ...question,
                selectedAnswerId: saved.selectedAnswerId,
                answeredAt: saved.answeredAt,
                isFlagged: saved.isFlagged,
                version: saved.version,
              }
            : question,
        ),
      })),
  })
}
