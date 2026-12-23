import { describe, expect, it } from '@effect/vitest'
import { LearningEventId, studyMode } from '@inzpro/domain/modules/learning/review'
import {
  AttemptQuestionPosition,
  MockExamAttemptId,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { DateTime, Effect, Layer, Option } from 'effect'
import { ReviewScheduler } from '~backend/modules/learning/public.js'

import { type AnswerEvidence, EvidenceSource } from '../domain/AnswerEvidence.js'
import * as ApplicationFixtures from '../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../testing/StudyFixtures.js'
import { AnswerStatisticsRepository } from './ports/AnswerStatisticsRepository.js'
import {
  type NewReviewState,
  ReviewHistoryRepository,
  type StoredReviewEvent,
} from './ports/ReviewHistoryRepository.js'
import { WrittenEvidence } from './WrittenEvidence.js'

const { pathId, userId } = ApplicationFixtures

describe('WrittenEvidence', () => {
  const questionId = StudyFixtures.questionIdOf(1)
  const revisionId = StudyFixtures.revisionIdOf(1)

  const learner = {
    userId,
    qualificationPathId: pathId,
    goalVersion: UserExamGoalVersion.make(1),
  }

  const later = DateTime.add(StudyFixtures.openedAt, { days: 3 })

  const studied = (answeredAt: DateTime.Utc): AnswerEvidence => ({
    questionId,
    questionRevisionId: revisionId,
    answerId: StudyFixtures.correctAnswerIdOf(1),
    isCorrect: true,
    mode: studyMode,
    assistance: 'none',
    answeredAt,
    source: EvidenceSource.StudySessionAnswer({
      sessionId: StudyFixtures.sessionId,
      position: StudyFixtures.sheetQuestion(1).position,
    }),
  })

  const examBatch = (answeredAt: DateTime.Utc) => ({
    userId,
    pathId,
    goalVersion: learner.goalVersion,
    attemptId: MockExamAttemptId.make(StudyFixtures.uuid(20)),
    answers: [
      {
        position: AttemptQuestionPosition.make(1),
        questionId,
        questionRevisionId: revisionId,
        answerId: StudyFixtures.wrongAnswerIdOf(1),
        isCorrect: false,
        answeredAt,
      },
    ],
  })

  const history = ({ currentRevisionId = revisionId } = {}) => {
    const events: Array<StoredReviewEvent> = []
    const states: Array<NewReviewState> = []
    const statistics: Array<string> = []

    const layer = WrittenEvidence.layer.pipe(
      Layer.provide(
        Layer.mergeAll(
          ReviewScheduler.layer,
          Layer.mock(ReviewHistoryRepository)({
            contents: () =>
              Effect.succeed([
                {
                  questionRevisionId: revisionId,
                  substantiveRevisionId: revisionId,
                  currentSubstantiveRevisionId: currentRevisionId,
                },
              ]),
            events: () => Effect.sync(() => [...events]),
            addEvents: (_, [evidence]) =>
              Effect.sync(() => {
                const id = LearningEventId.make(StudyFixtures.uuid(500 + events.length))

                events.push({ ...evidence, id, substantiveRevisionId: revisionId })

                return new Map([[evidence.questionId, id]])
              }),
            storeStates: stored =>
              Effect.sync(() => {
                states.push(...stored)
              }),
          }),
          Layer.mock(AnswerStatisticsRepository)({
            record: answers =>
              Effect.sync(() => {
                statistics.push(...answers.map(answer => answer.mode))
              }),
          }),
        ),
      ),
    )

    return { states, statistics, layer }
  }

  it.effect('counts a late exam answer at the time it was given', () =>
    Effect.gen(function* () {
      const inOrder = history()
      const late = history()

      yield* WrittenEvidence.use(evidence =>
        Effect.andThen(
          evidence.recordExamAnswers(examBatch(StudyFixtures.openedAt)),
          evidence.record(learner, [studied(later)]),
        ),
      ).pipe(Effect.provide(inOrder.layer))

      yield* WrittenEvidence.use(evidence =>
        Effect.andThen(
          evidence.record(learner, [studied(later)]),
          evidence.recordExamAnswers(examBatch(StudyFixtures.openedAt)),
        ),
      ).pipe(Effect.provide(late.layer))

      expect(late.states.at(-1)?.card).toEqual(inOrder.states.at(-1)?.card)
      expect(late.states.at(-1)?.card.lastReviewAt).toEqual(Option.some(later))
      expect(late.statistics).toEqual(['study', 'exam'])
    }),
  )

  it.effect('answers with the card each question had before the answer', () =>
    Effect.gen(function* () {
      const { states, layer } = history()

      const [first, second] = yield* WrittenEvidence.use(evidence =>
        Effect.all([
          evidence.record(learner, [studied(StudyFixtures.openedAt)]),
          evidence.record(learner, [studied(later)]),
        ]),
      ).pipe(Effect.provide(layer))

      expect(first.size).toBe(0)
      expect(second.get(questionId)).toEqual(states[0]?.card)
    }),
  )

  it.effect('keeps the review state when the answered wording was replaced', () =>
    Effect.gen(function* () {
      const { states, statistics, layer } = history({
        currentRevisionId: StudyFixtures.revisionIdOf(2),
      })

      yield* WrittenEvidence.use(evidence =>
        evidence.record(learner, [studied(StudyFixtures.openedAt)]),
      ).pipe(Effect.provide(layer))

      expect(states).toEqual([])
      expect(statistics).toEqual(['study'])
    }),
  )

  it.effect('reads and writes nothing without answers', () =>
    Effect.gen(function* () {
      const { states, statistics, layer } = history()

      yield* WrittenEvidence.use(evidence => evidence.record(learner, [])).pipe(
        Effect.provide(layer),
      )

      expect([states, statistics]).toEqual([[], []])
    }),
  )
})
