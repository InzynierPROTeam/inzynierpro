import { describe, expect, it } from '@effect/vitest'
import {
  firstCompletedTopicBadge,
  firstDailyPlanBadge,
} from '@inzpro/domain/modules/learning-xp/badge'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { Effect, Layer, Option } from 'effect'
import { LearningAchievement } from '~backend/modules/learning-xp/public.js'
import {
  DailyPlans,
  LearningRoundNumber,
  type LearningRoundProgress,
} from '~backend/modules/learning/public.js'
import { StreakActivityService } from '~backend/modules/streak/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as ApplicationFixtures from '../testing/ApplicationFixtures.js'
import * as StudyFixtures from '../testing/StudyFixtures.js'
import { StudyMaterialReader } from './ports/StudyMaterialReader.js'
import { StudyProgressRepository } from './ports/StudyProgressRepository.js'
import { advanceStudyProgress } from './StudyProgress.js'

const { pathId, userId, roundProgress } = ApplicationFixtures

describe('StudyProgress', () => {
  const completedRound = (round: number) =>
    LearningAchievement.CompletedRound({
      part: writtenExamAccess,
      round: LearningRoundNumber.make(round),
    })

  const advance = ({
    rounds,
    covered = 0,
    planMet = false,
  }: {
    readonly rounds: ReadonlyArray<LearningRoundProgress>
    readonly covered?: number
    readonly planMet?: boolean
  }) => {
    const journal = makeJournal()
    const pending = [...rounds]

    const effect = advanceStudyProgress({
      userId,
      pathId,
      documentId: Option.some(StudyFixtures.documentId),
      questionId: StudyFixtures.questionIdOf(1),
      questionRevisionId: StudyFixtures.revisionIdOf(1),
      examAt: StudyFixtures.openedAt,
      answeredAt: StudyFixtures.openedAt,
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          Layer.mock(StudyMaterialReader)({
            learningRound: () => Effect.sync(() => pending.shift()!),
            document: () => Effect.succeedSome(ApplicationFixtures.documentPool(4, covered)),
          }),
          Layer.mock(StudyProgressRepository)({
            cover: (_, __, ___, ____, round) => journal.note(`cover in round ${round}`),
            storeRound: (_, __, round) => journal.note(`store round ${round}`),
          }),
          Layer.mock(StreakActivityService)({
            grantStreakBridges: () => journal.note('grant streak bridges'),
          }),
          Layer.mock(DailyPlans)({
            freeze: () => Effect.as(journal.note('freeze plan'), Option.none()),
            recordAnswer: () => Effect.succeed(planMet),
          }),
        ),
      ),
    )

    return { journal, effect }
  }

  it.effect('freezes the day plan before the question counts as covered', () =>
    Effect.gen(function* () {
      const { journal, effect } = advance({
        rounds: [roundProgress(1), roundProgress(1), roundProgress(2)],
      })

      expect(yield* effect).toEqual({ achievements: [], badges: [] })
      expect(journal.entries).toEqual(['freeze plan', 'cover in round 1'])
    }),
  )

  it.effect('closes the round the answer completes', () =>
    Effect.gen(function* () {
      const { journal, effect } = advance({
        rounds: [roundProgress(3), roundProgress(3), roundProgress(4)],
      })

      expect((yield* effect).achievements).toEqual([completedRound(1)])

      expect(journal.entries).toEqual([
        'freeze plan',
        'cover in round 1',
        'grant streak bridges',
        'store round 2',
      ])
    }),
  )

  it.effect('closes a round a withdrawal completed before counting the answer', () =>
    Effect.gen(function* () {
      const { journal, effect } = advance({
        rounds: [roundProgress(3, 3), roundProgress(0, 3, 2), roundProgress(1, 3, 2)],
      })

      expect((yield* effect).achievements).toEqual([completedRound(1)])

      expect(journal.entries).toEqual([
        'grant streak bridges',
        'store round 2',
        'freeze plan',
        'cover in round 2',
      ])
    }),
  )

  it.effect('earns the daily plan and finished document badges', () =>
    Effect.gen(function* () {
      const { effect } = advance({
        rounds: [roundProgress(1), roundProgress(1), roundProgress(2)],
        covered: 4,
        planMet: true,
      })

      expect((yield* effect).badges).toEqual([firstDailyPlanBadge, firstCompletedTopicBadge])
    }),
  )
})
