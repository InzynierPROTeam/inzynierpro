import { describe, expect, it } from '@effect/vitest'
import {
  DailyQuestionCount,
  noMaterialDailyPlan,
} from '@inzpro/domain/modules/daily-plan/daily-plan'
import { Effect, Layer } from 'effect'
import {
  DailyPlans,
  defaultDailyPlanSettings,
  StaleDailyPlanSettings,
} from '~backend/modules/learning/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'
import * as ChangeDailyPlanSettingsCommand from './ChangeDailyPlanSettingsCommand.js'

const { pathId, userId } = ApplicationFixtures

describe('ChangeDailyPlanSettingsCommand', () => {
  const run = (stale: boolean) => {
    const journal = makeJournal()

    const command = ChangeDailyPlanSettingsCommand.execute({
      userId,
      pathId,
      change: {
        preference: { mode: 'daily_count', dailyQuestionCount: DailyQuestionCount.make(20) },
        expectedVersion: defaultDailyPlanSettings.version,
      },
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          ApplicationFixtures.assignedPath,
          ApplicationFixtures.lockingLearner(journal),
          Layer.mock(StudyMaterialReader)({
            learningRound: () => Effect.succeed(ApplicationFixtures.roundProgress()),
          }),
          Layer.mock(DailyPlans)({
            changeSettings: () =>
              stale ? Effect.fail(new StaleDailyPlanSettings()) : journal.note('change'),
            open: () =>
              Effect.as(journal.note('open'), {
                status: noMaterialDailyPlan,
                settings: defaultDailyPlanSettings,
              }),
          }),
        ),
      ),
    )

    return { journal, command }
  }

  it.effect('changes the settings and answers with the reopened plan', () =>
    Effect.gen(function* () {
      const { journal, command } = run(false)

      yield* command

      expect(journal.entries).toEqual(['begin', 'lock user', 'change', 'open', 'commit'])
    }),
  )

  it.effect('rolls back a change made against an older version', () =>
    Effect.gen(function* () {
      const { journal, command } = run(true)

      expect((yield* Effect.flip(command))._tag).toBe('StaleDailyPlanSettings')
      expect(journal.entries).toEqual(['begin', 'lock user', 'rollback'])
    }),
  )
})
