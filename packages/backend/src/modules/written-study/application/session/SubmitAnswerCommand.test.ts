import { describe, expect, it } from '@effect/vitest'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import {
  reviewStudySession,
  SessionQuestionPosition,
} from '@inzpro/domain/modules/learning/study-session'
import { DateTime, Effect, Layer, Option } from 'effect'
import { TestClock } from 'effect/testing'
import { AnswerFact, LearningRewards, noRewards } from '~backend/modules/gamification/public.js'
import { DailyPlans, type ReviewCard } from '~backend/modules/learning/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { makeJournal } from '~backend/testing/Journal.js'

import type { WrittenStudySession } from '../../domain/session/WrittenStudySession.js'
import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'
import { StudyProgressRepository } from '../ports/StudyProgressRepository.js'
import { StudySessionRepository } from '../ports/StudySessionRepository.js'
import { WrittenEvidence } from '../WrittenEvidence.js'
import * as SubmitAnswerCommand from './SubmitAnswerCommand.js'

const { pathId, userId } = ApplicationFixtures

describe('SubmitAnswerCommand', () => {
  const cardDueAt = (dueAt: DateTime.Utc): ReviewCard => ({
    dueAt,
    lastReviewAt: Option.none(),
    stability: 1,
    stabilityFast: 1,
    difficulty: 1,
    state: 2,
    scheduleStatus: 'review',
    reps: 1,
    lapses: 0,
    scheduledDays: 1,
    learningStep: 0,
  })

  const run = ({
    found = Option.some(StudyFixtures.studySession()),
    answerId = StudyFixtures.correctAnswerIdOf(1),
    dueAt = Option.none<DateTime.Utc>(),
    rewardsFail = false,
  }: {
    readonly found?: Option.Option<WrittenStudySession>
    readonly answerId?: ReturnType<typeof StudyFixtures.correctAnswerIdOf>
    readonly dueAt?: Option.Option<DateTime.Utc>
    readonly rewardsFail?: boolean
  } = {}) => {
    const journal = makeJournal()

    const layers = Layer.mergeAll(
      ApplicationFixtures.assignedPath,
      ApplicationFixtures.lockingLearner(journal),
      ApplicationFixtures.writtenView(journal),
      Layer.mock(StudySessionRepository)({
        find: () => Effect.succeed(found),
        save: () => journal.note('save answer'),
      }),
      Layer.mock(WrittenEvidence)({
        record: (_, [evidence]) =>
          Effect.as(
            journal.note('record evidence'),
            new Map(Option.toArray(dueAt).map(due => [evidence!.questionId, cardDueAt(due)])),
          ),
      }),
      Layer.mock(StudyMaterialReader)({
        learningRound: () => Effect.succeed(ApplicationFixtures.roundProgress()),
        document: () => Effect.succeedNone,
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
            : Effect.as(
                journal.note(
                  `reward ${answers.map(answer => (AnswerFact.$is('Written')(answer) && answer.isDueReview ? 'a due review' : answer._tag)).join()}`,
                ),
                { earnedXp: LearningXp.make(3), rewards: noRewards },
              ),
      }),
    )

    const command = TestClock.setTime(DateTime.toEpochMillis(StudyFixtures.openedAt)).pipe(
      Effect.andThen(
        SubmitAnswerCommand.execute({
          userId,
          pathId,
          sessionId: StudyFixtures.sessionId,
          position: SessionQuestionPosition.make(1),
          questionRevisionId: StudyFixtures.revisionIdOf(1),
          answerId,
        }),
      ),
      Effect.provide(layers),
    )

    return { journal, command }
  }

  it.effect('records the answer, progress and reward in one transaction', () =>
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
        'save answer',
        'record evidence',
        'cover question',
        'reward Written',
        'read question',
        'read session',
        'commit',
      ])
    }),
  )

  it.effect('reports a due review and leaves the coverage alone', () =>
    Effect.gen(function* () {
      const { journal, command } = run({
        found: Option.some(StudyFixtures.studySession(undefined, { kind: reviewStudySession })),
        dueAt: Option.some(StudyFixtures.openedAt),
      })

      yield* command

      expect(journal.entries).toContain('reward a due review')
      expect(journal.entries).not.toContain('cover question')
    }),
  )

  it.effect('reports no due review for a due card answered outside a review', () =>
    Effect.gen(function* () {
      const { journal, command } = run({ dueAt: Option.some(StudyFixtures.openedAt) })

      yield* command

      expect(journal.entries).toContain('reward Written')
    }),
  )

  it.effect('changes nothing when the same answer is sent again', () =>
    Effect.gen(function* () {
      const { journal, command } = run({
        found: Option.some(StudyFixtures.studySession([StudyFixtures.answered(1)])),
      })

      expect(yield* command).toEqual({
        awardedXp: LearningXp.make(0),
        rewards: noRewards,
        question: ApplicationFixtures.storedQuestion,
        session: ApplicationFixtures.storedSession(),
      })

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
      changes: { found: Option.none<WrittenStudySession>() },
    },
    {
      name: 'another answer to an answered question',
      tag: 'QuestionAlreadyAnswered',
      changes: {
        found: Option.some(StudyFixtures.studySession([StudyFixtures.answered(1)])),
        answerId: StudyFixtures.wrongAnswerIdOf(1),
      },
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

  it.effect('rolls the whole answer back when a later step fails', () =>
    Effect.gen(function* () {
      const { journal, command } = run({ rewardsFail: true })

      expect((yield* Effect.flip(command))._tag).toBe('InfrastructureError')
      expect(journal.entries.at(-1)).toBe('rollback')
    }),
  )
})
