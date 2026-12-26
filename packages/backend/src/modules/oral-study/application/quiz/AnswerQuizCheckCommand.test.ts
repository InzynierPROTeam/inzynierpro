import { describe, expect, it } from '@effect/vitest'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { OralQuizCheckPosition } from '@inzpro/domain/modules/oral-study/oral-session-quiz'
import { Effect, Layer, Option } from 'effect'
import { LearningRewards, noRewards } from '~backend/modules/gamification/public.js'
import { ReviewScheduler } from '~backend/modules/learning/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { makeJournal } from '~backend/testing/Journal.js'

import type { QuizCheck } from '../../domain/quiz/SessionQuiz.js'
import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../../testing/StudyFixtures.js'
import { AnswerStatisticsRepository } from '../ports/AnswerStatisticsRepository.js'
import { ReviewHistoryRepository } from '../ports/ReviewHistoryRepository.js'
import { SessionQuizReader } from '../ports/SessionQuizReader.js'
import { SessionQuizRepository } from '../ports/SessionQuizRepository.js'
import * as AnswerQuizCheckCommand from './AnswerQuizCheckCommand.js'

const { pathId, userId, optionIdOf, quizCheck } = ApplicationFixtures

describe('AnswerQuizCheckCommand', () => {
  const stored = quizCheck({
    answer: Option.some({
      selectedOptionIds: [optionIdOf(1)],
      isCorrect: true,
      answeredAt: StudyFixtures.openedAt,
    }),
  })

  const run = ({
    found = Option.some(quizCheck()),
    selected = [optionIdOf(1)],
    answeredCount = 0,
    rewardsFail = false,
    checkCount = 3,
    hasIncorrectAnswer = false,
  }: {
    readonly checkCount?: number
    readonly hasIncorrectAnswer?: boolean
    readonly found?: Option.Option<QuizCheck>
    readonly selected?: ReadonlyArray<ReturnType<typeof optionIdOf>>
    readonly answeredCount?: number
    readonly rewardsFail?: boolean
  } = {}) => {
    const journal = makeJournal()

    const layers = Layer.mergeAll(
      ApplicationFixtures.assignedPath,
      ApplicationFixtures.lockingLearner(journal),
      ReviewScheduler.layer,
      Layer.mock(SessionQuizReader)({
        check: () => Effect.succeed(found),
        quiz: () =>
          Effect.succeedSome(
            ApplicationFixtures.sessionQuiz({
              answerableCount: ApplicationFixtures.count(checkCount),
              answeredCount: ApplicationFixtures.count(answeredCount),
            }),
          ),
        hasIncorrectAnswer: () => Effect.succeed(hasIncorrectAnswer),
      }),
      Layer.mock(SessionQuizRepository)({ recordAnswer: () => journal.note('record answer') }),
      Layer.mock(ReviewHistoryRepository)({
        contents: () => Effect.succeed([ApplicationFixtures.revisionContent()]),
        events: () => Effect.as(journal.note('read evidence'), []),
      }),
      Layer.mock(AnswerStatisticsRepository)({
        recordCheck: ({ isCorrect }) => journal.note(`record statistic ${isCorrect}`),
      }),
      Layer.mock(LearningRewards)({
        record: ({ achievements }) =>
          rewardsFail
            ? Effect.fail(new InfrastructureError({ service: 'rewards', cause: 'unavailable' }))
            : Effect.as(
                journal.note(`reward ${achievements.map(achievement => achievement._tag).join()}`),
                { earnedXp: LearningXp.make(2), rewards: noRewards },
              ),
      }),
    )

    const command = AnswerQuizCheckCommand.execute({
      userId,
      pathId,
      sessionId: StudyFixtures.sessionId,
      position: OralQuizCheckPosition.make(1),
      optionIds: selected,
    }).pipe(Effect.provide(layers))

    return { journal, command }
  }

  it.effect('rewards and stores the answer in one transaction', () =>
    Effect.gen(function* () {
      const { journal, command } = run()

      expect((yield* command).awardedXp).toBe(2)
      expect(journal.entries).toEqual([
        'begin',
        'lock user',
        'reward ',
        'record answer',
        'read evidence',
        'record statistic true',
        'commit',
      ])
    }),
  )

  it.effect('completes the quiz with the last answerable check', () =>
    Effect.gen(function* () {
      const { journal, command } = run({ answeredCount: 2, selected: [optionIdOf(2)] })

      yield* command

      expect(journal.entries).toContain('reward CompletedOralQuiz')
      expect(journal.entries).toContain('record statistic false')
    }),
  )

  it.effect.each([
    { hasIncorrectAnswer: false, reward: 'reward CompletedOralQuiz,PerfectOralQuiz' },
    { hasIncorrectAnswer: true, reward: 'reward CompletedOralQuiz' },
  ])(
    'calls a full quiz perfect only without an earlier wrong answer: $hasIncorrectAnswer',
    ({ hasIncorrectAnswer, reward }) =>
      Effect.gen(function* () {
        const { journal, command } = run({
          checkCount: 5,
          answeredCount: 4,
          hasIncorrectAnswer,
        })

        yield* command

        expect(journal.entries).toContain(reward)
      }),
  )

  it.effect('changes nothing when the same selection is sent again', () =>
    Effect.gen(function* () {
      const { journal, command } = run({ found: Option.some(stored) })

      expect((yield* command).awardedXp).toBe(0)
      expect(journal.entries).toEqual(['begin', 'lock user', 'commit'])
    }),
  )

  it.effect.each([
    {
      name: 'a check the learner does not have',
      tag: 'QuizCheckNotFound',
      changes: { found: Option.none<QuizCheck>() },
    },
    {
      name: 'another selection for an answered check',
      tag: 'QuizCheckAlreadyAnswered',
      changes: { found: Option.some(stored), selected: [optionIdOf(2)] },
    },
    {
      name: 'a part of the stored selection',
      tag: 'QuizCheckAlreadyAnswered',
      changes: {
        found: Option.some(
          quizCheck({
            format: 'multiple_choice',
            answer: Option.some({
              selectedOptionIds: [optionIdOf(1), optionIdOf(2)],
              isCorrect: false,
              answeredAt: StudyFixtures.openedAt,
            }),
          }),
        ),
        selected: [optionIdOf(1)],
      },
    },
    {
      name: 'a withdrawn check',
      tag: 'QuizCheckWithdrawn',
      changes: { found: Option.some(quizCheck({ isWithdrawn: true })) },
    },
    {
      name: 'two options in a single choice check',
      tag: 'QuizSelectionNotAllowed',
      changes: { selected: [optionIdOf(1), optionIdOf(2)] },
    },
  ])('refuses $name and writes nothing', ({ tag, changes }) =>
    Effect.gen(function* () {
      const { journal, command } = run(changes)

      expect((yield* Effect.flip(command))._tag).toBe(tag)
      expect(journal.entries).toEqual(['begin', 'lock user', 'rollback'])
    }),
  )

  it.effect('rolls the answer back when the reward fails', () =>
    Effect.gen(function* () {
      const { journal, command } = run({ rewardsFail: true })

      expect((yield* Effect.flip(command))._tag).toBe('InfrastructureError')
      expect(journal.entries).toEqual(['begin', 'lock user', 'rollback'])
    }),
  )
})
