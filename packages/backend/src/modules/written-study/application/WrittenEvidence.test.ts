import { describe, expect, it } from '@effect/vitest'
import { studyMode } from '@inzpro/domain/modules/learning/review'
import {
  AttemptQuestionPosition,
  MockExamAttemptId,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { DateTime, Effect, Layer, Option } from 'effect'
import { ReviewScheduler } from '~backend/modules/learning/public.js'

import { type AnswerEvidence, EvidenceSource } from '../domain/AnswerEvidence.js'
import * as ApplicationFixtures from '../testing/ApplicationFixtures.js'
import * as InMemoryReviewHistoryRepository from '../testing/InMemoryReviewHistoryRepository.js'
import * as StudyFixtures from '../testing/StudyFixtures.js'
import { AnswerStatisticsRepository } from './ports/AnswerStatisticsRepository.js'
import { ReviewHistoryRepository } from './ports/ReviewHistoryRepository.js'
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
    const statistics: Array<string> = []

    const repository = InMemoryReviewHistoryRepository.layer({
      revisions: new Map([
        [
          revisionId,
          {
            questionRevisionId: revisionId,
            substantiveRevisionId: revisionId,
            currentSubstantiveRevisionId: currentRevisionId,
          },
        ],
      ]),
    })

    const layer = WrittenEvidence.layer.pipe(
      Layer.provideMerge(
        Layer.mergeAll(
          repository,
          ReviewScheduler.layer,
          Layer.mock(AnswerStatisticsRepository)({
            record: answers =>
              Effect.sync(() => {
                statistics.push(...answers.map(answer => answer.mode))
              }),
          }),
        ),
      ),
    )

    return { statistics, layer }
  }

  const storedCard = ReviewHistoryRepository.use(reviewHistory =>
    reviewHistory.cards(userId, pathId, [questionId]),
  ).pipe(Effect.map(cards => cards.get(questionId)))

  it.effect('returns a late wrong exam answer for review after the study it missed', () =>
    Effect.gen(function* () {
      const { statistics, layer } = history()

      const card = yield* Effect.gen(function* () {
        const writtenEvidence = yield* WrittenEvidence

        yield* writtenEvidence.record(learner, [studied(later)])
        yield* writtenEvidence.recordExamAnswers(examBatch(StudyFixtures.openedAt))

        return yield* storedCard
      }).pipe(Effect.provide(layer))

      expect(card).toMatchObject({ reps: 2, lapses: 1, lastReviewAt: Option.some(later) })
      expect(statistics).toEqual(['study', 'exam'])
    }),
  )

  it.effect('answers with the card each question had stored before the answer', () =>
    Effect.gen(function* () {
      const { layer } = history()

      const [first, stored, second] = yield* Effect.gen(function* () {
        const writtenEvidence = yield* WrittenEvidence
        const before = yield* writtenEvidence.record(learner, [studied(StudyFixtures.openedAt)])
        const rated = yield* storedCard

        const after = yield* writtenEvidence.record(learner, [
          {
            ...studied(later),
            source: EvidenceSource.StudySessionAnswer({
              sessionId: StudyFixtures.sessionId,
              position: StudyFixtures.sheetQuestion(2).position,
            }),
          },
        ])

        return [before, rated, after] as const
      }).pipe(Effect.provide(layer))

      expect(first.size).toBe(0)
      expect(second.get(questionId)).toEqual(stored)
    }),
  )

  it.effect('keeps the review state when the answered wording was replaced', () =>
    Effect.gen(function* () {
      const { statistics, layer } = history({ currentRevisionId: StudyFixtures.revisionIdOf(2) })

      const card = yield* Effect.gen(function* () {
        const writtenEvidence = yield* WrittenEvidence

        yield* writtenEvidence.record(learner, [studied(StudyFixtures.openedAt)])

        return yield* storedCard
      }).pipe(Effect.provide(layer))

      expect(card).toBeUndefined()
      expect(statistics).toEqual(['study'])
    }),
  )

  it.effect('reads and writes nothing without answers', () =>
    Effect.gen(function* () {
      const { statistics, layer } = history()

      const previous = yield* WrittenEvidence.use(evidence => evidence.record(learner, [])).pipe(
        Effect.provide(layer),
      )

      expect([previous.size, statistics]).toEqual([0, []])
    }),
  )
})
