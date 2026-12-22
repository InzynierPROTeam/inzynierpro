import type { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import {
  ExamBlueprintId,
  firstExamBlueprintVersion,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  AttemptQuestionPosition,
  MockExamAttemptId,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { Array as Arr, Context, type Duration, Effect, Layer, Option, Ref } from 'effect'
import { SecureRandom } from 'effect/crypto'

import {
  type AttemptDeadline,
  AttemptDeadlineScheduler,
} from '../application/ports/AttemptDeadlineScheduler.js'
import { MockExamAttemptReader } from '../application/ports/MockExamAttemptReader.js'
import {
  type AttemptOutcome,
  MockExamAttemptRepository,
} from '../application/ports/MockExamAttemptRepository.js'
import type { AttemptQuestion } from '../domain/AttemptQuestion.js'
import type { ExamBlueprintSection } from '../domain/ExamBlueprint.js'
import type { ExamCandidate } from '../domain/ExamDrawPolicy.js'
import { MockExamAttempt } from '../domain/MockExamAttempt.js'

export type PaperQuestion = ExamCandidate & {
  readonly body: string
  readonly answers: AttemptQuestion['answers']
  readonly correctAnswerId: QuestionAnswerId
}

export type ExamPaper = {
  readonly passThreshold: QuestionCount
  readonly duration: Duration.Duration
  readonly sections: ReadonlyArray<Pick<ExamBlueprintSection, 'position' | 'name'>>
  readonly questions: ReadonlyArray<PaperQuestion>
}

export const blueprintId = ExamBlueprintId.make('0190a000-0000-7000-8000-00000000b1e0')

type Stored = {
  readonly attempt: MockExamAttempt
  readonly questions: ReadonlyArray<AttemptQuestion>
  readonly outcome: Option.Option<AttemptOutcome>
}

export class ScheduledDeadlines extends Context.Service<
  ScheduledDeadlines,
  Effect.Effect<ReadonlyArray<AttemptDeadline>>
>()('test/mock-exams/ScheduledDeadlines') {}

const isUnfinished = MockExamAttempt.isAnyOf(['InProgress', 'Paused'])

const passedOf = ({ outcome }: Stored) => Option.flatMap(outcome, ({ result }) => result.passed)

export const layer = (paper: ExamPaper) =>
  Layer.unwrap(
    Effect.gen(function* () {
      const secureRandom = yield* SecureRandom.SecureRandom
      const store = yield* Ref.make<ReadonlyArray<Stored>>([])
      const deadlines = yield* Ref.make<ReadonlyArray<AttemptDeadline>>([])

      const paperQuestion = (revisionId: ExamCandidate['questionRevisionId']) =>
        Option.getOrThrow(
          Arr.findFirst(paper.questions, question => question.questionRevisionId === revisionId),
        )

      const findStored = (id: MockExamAttemptId) =>
        Ref.get(store).pipe(Effect.map(Arr.findFirst(stored => stored.attempt.id === id)))

      const change = (id: MockExamAttemptId, apply: (stored: Stored) => Stored) =>
        Ref.update(
          store,
          Arr.map(stored => (stored.attempt.id === id ? apply(stored) : stored)),
        )

      const repository = MockExamAttemptRepository.of({
        lock: Effect.fnUntraced(function* ({ attemptId, userId, pathId }) {
          return Option.map(
            Option.filter(
              yield* findStored(attemptId),
              ({ attempt }) =>
                attempt.userId === userId && (pathId === undefined || attempt.pathId === pathId),
            ),
            ({ attempt }) => attempt,
          )
        }),
        create: Effect.fnUntraced(function* (created) {
          const id = MockExamAttemptId.make(yield* Effect.orDie(secureRandom.uuidV7()))
          const { status: _status, questionVersion, questions, ...fields } = created

          const stored: Stored = {
            attempt: MockExamAttempt.cases.InProgress.make({
              ...fields,
              id,
              duration: paper.duration,
              closedPauses: [],
            }),
            questions: questions.map((drawn, index) => {
              const { body, answers } = paperQuestion(drawn.questionRevisionId)

              return {
                position: AttemptQuestionPosition.make(index + 1),
                section: drawn.section,
                questionId: drawn.questionId,
                questionRevisionId: drawn.questionRevisionId,
                body,
                answers: drawn.answerIds.flatMap(answerId =>
                  answers.filter(answer => answer.id === answerId),
                ),
                isWithdrawn: false,
                selectedAnswerId: Option.none(),
                answeredAt: Option.none(),
                isFlagged: false,
                version: questionVersion,
              }
            }),
            outcome: Option.none(),
          }

          yield* Ref.update(store, Arr.append(stored))

          return id
        }),
        save: attempt => change(attempt.id, stored => ({ ...stored, attempt })),
        question: (attemptId, position) =>
          findStored(attemptId).pipe(
            Effect.map(
              Option.flatMap(({ questions }) =>
                Arr.findFirst(questions, question => question.position === position),
              ),
            ),
          ),
        saveQuestion: (attemptId, saved) =>
          change(attemptId, stored => ({
            ...stored,
            questions: stored.questions.map(question =>
              question.position === saved.position ? saved : question,
            ),
          })),
        freezeAnswerSheet: Effect.fnUntraced(function* (attempt) {
          const { questions } = Option.getOrThrow(yield* findStored(attempt.id))

          return {
            blueprintPassThreshold: paper.passThreshold,
            sections: paper.sections,
            questions: questions.map(question => ({
              position: question.position,
              section: question.section,
              questionId: question.questionId,
              questionRevisionId: question.questionRevisionId,
              isWithdrawn: question.isWithdrawn,
              answer: Option.all({
                answerId: question.selectedAnswerId,
                answeredAt: question.answeredAt,
              }).pipe(
                Option.map(answer => ({
                  ...answer,
                  isCorrect:
                    answer.answerId === paperQuestion(question.questionRevisionId).correctAnswerId,
                })),
              ),
            })),
          }
        }),
        finish: (attempt, outcome) =>
          change(attempt.id, stored => ({ ...stored, attempt, outcome: Option.some(outcome) })),
        countPassedFullExams: (userId, pathId) =>
          Ref.get(store).pipe(
            Effect.map(
              items =>
                items.filter(
                  stored =>
                    stored.attempt.userId === userId &&
                    stored.attempt.pathId === pathId &&
                    Option.isNone(stored.attempt.retryOf) &&
                    Option.getOrElse(passedOf(stored), () => false),
                ).length,
            ),
          ),
        retrySource: Effect.fnUntraced(function* ({ attemptId, userId, pathId }) {
          const items = yield* Ref.get(store)

          return Arr.findFirst(
            items,
            ({ attempt }) =>
              attempt.id === attemptId && attempt.userId === userId && attempt.pathId === pathId,
          ).pipe(
            Option.map(stored => ({
              blueprintId: stored.attempt.blueprintId,
              blueprintVersion: firstExamBlueprintVersion,
              duration: stored.attempt.duration,
              isFinished: MockExamAttempt.guards.Finished(stored.attempt),
              isRetry: Option.isSome(stored.attempt.retryOf),
              passed: passedOf(stored),
              hasFinishedRetry: items.some(
                other =>
                  MockExamAttempt.guards.Finished(other.attempt) &&
                  Option.getOrNull(other.attempt.retryOf) === attemptId,
              ),
            })),
          )
        }),
        retryableQuestions: attemptId =>
          findStored(attemptId).pipe(
            Effect.map(found =>
              Option.match(found, {
                onNone: () => [],
                onSome: ({ questions }) =>
                  questions
                    .filter(
                      question =>
                        !question.isWithdrawn &&
                        Option.getOrNull(question.selectedAnswerId) !==
                          paperQuestion(question.questionRevisionId).correctAnswerId,
                    )
                    .map(({ section, questionId, questionRevisionId }) => ({
                      section,
                      questionId,
                      questionRevisionId,
                    })),
              }),
            ),
          ),
        deletePathAttempts: (userId, pathId) =>
          Ref.update(
            store,
            Arr.filter(({ attempt }) => attempt.userId !== userId || attempt.pathId !== pathId),
          ),
      })

      const reader = Layer.mock(MockExamAttemptReader)({
        unfinished: (userId, pathId) =>
          Ref.get(store).pipe(
            Effect.map(items =>
              Option.map(
                Arr.findFirst(
                  items,
                  ({ attempt }) =>
                    attempt.userId === userId && attempt.pathId === pathId && isUnfinished(attempt),
                ),
                ({ attempt }) => ({
                  attempt,
                  earnedXp: LearningXp.make(0),
                  badges: [],
                  result: Option.none(),
                }),
              ),
            ),
          ),
      })

      return Layer.mergeAll(
        reader,
        Layer.succeed(MockExamAttemptRepository, repository),
        Layer.succeed(
          AttemptDeadlineScheduler,
          AttemptDeadlineScheduler.of({
            schedule: deadline => Ref.update(deadlines, Arr.append(deadline)),
          }),
        ),
        Layer.succeed(ScheduledDeadlines, Ref.get(deadlines)),
      )
    }),
  )
