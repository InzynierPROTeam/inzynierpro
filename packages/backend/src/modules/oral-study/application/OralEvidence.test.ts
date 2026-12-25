import { describe, expect, it } from '@effect/vitest'
import { regularStudySession } from '@inzpro/domain/modules/learning/study-session'
import { UserExamGoalVersion } from '@inzpro/domain/modules/preparation/user-exam-goal'
import { DateTime, Effect, Layer, Option } from 'effect'
import { ReviewScheduler } from '~backend/modules/learning/public.js'

import * as OralReviewPolicy from '../domain/OralReviewPolicy.js'
import * as ApplicationFixtures from '../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../testing/StudyFixtures.js'
import { recordSelfAssessment, replayReviewState } from './OralEvidence.js'
import { AnswerStatisticsRepository } from './ports/AnswerStatisticsRepository.js'
import {
  type NewReviewState,
  ReviewHistoryRepository,
  type StoredReviewEvent,
} from './ports/ReviewHistoryRepository.js'

const { pathId, userId } = ApplicationFixtures

describe('OralEvidence', () => {
  const questionId = StudyFixtures.questionIdOf(1)
  const revisionId = StudyFixtures.revisionIdOf(1)

  const assessment: StoredReviewEvent = {
    questionId,
    substantiveRevisionId: revisionId,
    selfAssessment: Option.some('easy'),
    isCorrect: Option.none(),
    answeredAt: StudyFixtures.openedAt,
  }

  const quizAnswer: StoredReviewEvent = {
    ...assessment,
    selfAssessment: Option.none(),
    isCorrect: Option.some(false),
    answeredAt: DateTime.add(StudyFixtures.openedAt, { days: 2 }),
  }

  const history = ({
    events = [assessment],
    current = revisionId,
  }: {
    readonly events?: ReadonlyArray<StoredReviewEvent>
    readonly current?: typeof revisionId
  } = {}) => {
    const states: Array<NewReviewState> = []
    const writes: Array<string> = []

    const layer = Layer.mergeAll(
      ReviewScheduler.layer,
      Layer.mock(ReviewHistoryRepository)({
        contents: () => Effect.succeed([ApplicationFixtures.revisionContent(current)]),
        events: () => Effect.succeed(events),
        addEvent: (_, __, rulesVersion) =>
          Effect.sync(() => void writes.push(`event ${rulesVersion}`)),
        storeStates: stored => Effect.sync(() => void states.push(...stored)),
      }),
      Layer.mock(AnswerStatisticsRepository)({
        recordAssessment: ({ selfAssessment }) =>
          Effect.sync(() => void writes.push(`statistic ${selfAssessment}`)),
      }),
    )

    return { states, writes, layer }
  }

  const record = recordSelfAssessment(
    { userId, qualificationPathId: pathId, goalVersion: UserExamGoalVersion.make(1) },
    {
      questionId,
      oralRevisionId: revisionId,
      sessionId: StudyFixtures.sessionId,
      position: StudyFixtures.sheetQuestion(1).position,
      selfAssessment: 'easy',
      mode: regularStudySession,
      answeredAt: StudyFixtures.openedAt,
    },
  )

  it.effect('records the event, the review state and the statistic', () =>
    Effect.gen(function* () {
      const { states, writes, layer } = history()

      yield* record.pipe(Effect.provide(layer))

      expect(writes).toEqual([`event ${OralReviewPolicy.oralReviewRulesVersion}`, 'statistic easy'])
      expect(states).toMatchObject([
        { questionId, substantiveRevisionId: revisionId, card: { reps: 1 } },
      ])
    }),
  )

  it.effect('keeps the state when the content has changed since', () =>
    Effect.gen(function* () {
      const { states, writes, layer } = history({ current: StudyFixtures.revisionIdOf(2) })

      yield* record.pipe(Effect.provide(layer))

      expect(writes).toHaveLength(2)
      expect(states).toEqual([])
    }),
  )

  it.effect('replays quiz answers with the assessments of the current content only', () =>
    Effect.gen(function* () {
      const { states, layer } = history({
        events: [
          assessment,
          { ...assessment, substantiveRevisionId: StudyFixtures.revisionIdOf(2) },
          quizAnswer,
        ],
      })

      yield* replayReviewState(userId, pathId, questionId, revisionId).pipe(Effect.provide(layer))

      expect(states).toMatchObject([{ card: { reps: 2 } }])
    }),
  )

  it.effect('stores no state without any event', () =>
    Effect.gen(function* () {
      const { states, layer } = history({ events: [] })

      yield* replayReviewState(userId, pathId, questionId, revisionId).pipe(Effect.provide(layer))

      expect(states).toEqual([])
    }),
  )
})
