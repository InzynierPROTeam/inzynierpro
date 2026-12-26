import { describe, expect, it } from '@effect/vitest'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import {
  reviewStudySession,
  SessionQuestionPosition,
} from '@inzpro/domain/modules/learning/study-session'
import { DateTime, Effect, Layer, Option } from 'effect'
import { TestClock } from 'effect/testing'
import { LearningRewards, noRewards } from '~backend/modules/gamification/public.js'
import { DailyPlans, ReviewScheduler } from '~backend/modules/learning/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { makeJournal } from '~backend/testing/Journal.js'

import type { OralStudySession } from '../../domain/session/OralStudySession.js'
import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { AnswerStatisticsRepository } from '../ports/AnswerStatisticsRepository.js'
import { ReviewHistoryRepository } from '../ports/ReviewHistoryRepository.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'
import { StudyProgressRepository } from '../ports/StudyProgressRepository.js'
import { StudySessionRepository } from '../ports/StudySessionRepository.js'
import * as SubmitSelfAssessmentCommand from './SubmitSelfAssessmentCommand.js'

const { pathId, userId } = ApplicationFixtures

describe('SubmitSelfAssessmentCommand', () => {
  const run = ({
    found = Option.some(StudyFixtures.studySession()),
    oralRevisionId = StudyFixtures.revisionIdOf(1),
    rewardsFail = false,
  }: {
    readonly found?: Option.Option<OralStudySession>
    readonly oralRevisionId?: ReturnType<typeof StudyFixtures.revisionIdOf>
    readonly rewardsFail?: boolean
  } = {}) => {
    const journal = makeJournal()

    const layers = Layer.mergeAll(
      ApplicationFixtures.assignedPath,
      ApplicationFixtures.lockingLearner(journal),
      ApplicationFixtures.oralView(journal),
      ReviewScheduler.layer,
      Layer.mock(StudySessionRepository)({
        find: () => Effect.succeed(found),
        save: () => journal.note('save assessment'),
      }),
      Layer.mock(ReviewHistoryRepository)({
        addEvent: () => journal.note('add event'),
        contents: () => Effect.succeed([ApplicationFixtures.revisionContent()]),
        events: () => Effect.succeed([]),
      }),
      Layer.mock(AnswerStatisticsRepository)({
        recordAssessment: () => journal.note('record statistic'),
      }),
      Layer.mock(StudyMaterialReader)({
        learningRound: () => Effect.succeed(ApplicationFixtures.roundProgress()),
        category: () => Effect.succeedSome(ApplicationFixtures.categoryPool()),
      }),
      Layer.mock(StudyProgressRepository)({ cover: () => journal.note('cover question') }),
      Layer.mock(DailyPlans)({
        freeze: () => Effect.succeedNone,
        recordAnswer: () => Effect.succeed(false),
      }),
      Layer.mock(LearningRewards)({
        record: ({ answers }) =>
          rewardsFail
            ? Effect.fail(new InfrastructureError({ service: 'rewards', cause: 'unavailable' }))
            : Effect.as(journal.note(`reward ${answers.map(answer => answer._tag).join()}`), {
                earnedXp: LearningXp.make(3),
                rewards: noRewards,
              }),
      }),
    )

    const command = TestClock.setTime(DateTime.toEpochMillis(StudyFixtures.openedAt)).pipe(
      Effect.andThen(
        SubmitSelfAssessmentCommand.execute({
          userId,
          pathId,
          sessionId: StudyFixtures.sessionId,
          position: SessionQuestionPosition.make(1),
          oralRevisionId,
          selfAssessment: 'easy',
        }),
      ),
      Effect.provide(layers),
    )

    return { journal, command }
  }

  it.effect('records progress and reward before the assessment in one transaction', () =>
    Effect.gen(function* () {
      const { journal, command } = run()

      expect(yield* command).toEqual({
        awardedXp: LearningXp.make(3),
        rewards: noRewards,
        question: ApplicationFixtures.storedQuestion,
        session: ApplicationFixtures.storedSession(),
      })

      expect(journal.entries).toEqual([
        'begin',
        'lock user',
        'cover question',
        'reward OralSelfAssessment',
        'save assessment',
        'add event',
        'record statistic',
        'read question',
        'read session',
        'commit',
      ])
    }),
  )

  it.effect('leaves the coverage alone in a review', () =>
    Effect.gen(function* () {
      const { journal, command } = run({
        found: Option.some(StudyFixtures.studySession(undefined, { kind: reviewStudySession })),
      })

      yield* command

      expect(journal.entries).not.toContain('cover question')
    }),
  )

  it.effect('changes nothing when the same assessment is sent again', () =>
    Effect.gen(function* () {
      const { journal, command } = run({
        found: Option.some(StudyFixtures.studySession([StudyFixtures.assessed(1)])),
      })

      expect((yield* command).awardedXp).toBe(0)
      expect(journal.entries).toEqual([
        'begin',
        'lock user',
        'read question',
        'read session',
        'commit',
      ])
    }),
  )

  it.effect.each([
    {
      name: 'a session the learner does not have',
      tag: 'SessionQuestionNotFound',
      changes: { found: Option.none<OralStudySession>() },
    },
    {
      name: 'another assessment of an assessed question',
      tag: 'OralQuestionAlreadyAssessed',
      changes: {
        found: Option.some(StudyFixtures.studySession([StudyFixtures.assessed(1, 'hard')])),
      },
    },
    {
      name: 'a revision the session does not hold',
      tag: 'OralRevisionNotInSession',
      changes: { oralRevisionId: StudyFixtures.revisionIdOf(2) },
    },
    {
      name: 'a withdrawn question',
      tag: 'QuestionRevisionWithdrawn',
      changes: {
        found: Option.some(
          StudyFixtures.studySession([StudyFixtures.sheetQuestion(1, { isWithdrawn: true })]),
        ),
      },
    },
  ])('refuses $name and writes nothing', ({ tag, changes }) =>
    Effect.gen(function* () {
      const { journal, command } = run(changes)

      expect((yield* Effect.flip(command))._tag).toBe(tag)
      expect(journal.entries).toEqual(['begin', 'lock user', 'rollback'])
    }),
  )

  it.effect('rolls the whole assessment back when a later step fails', () =>
    Effect.gen(function* () {
      const { journal, command } = run({ rewardsFail: true })

      expect((yield* Effect.flip(command))._tag).toBe('InfrastructureError')
      expect(journal.entries.at(-1)).toBe('rollback')
    }),
  )
})
