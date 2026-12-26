import { describe, expect, it } from '@effect/vitest'
import { noMaterialDailyPlan } from '@inzpro/domain/modules/daily-plan/daily-plan'
import { DateTime, Effect, Layer } from 'effect'
import {
  type DailyPlan,
  DailyPlans,
  defaultDailyPlanSettings,
} from '~backend/modules/learning/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as ApplicationFixtures from '../../testing/ApplicationFixtures.js'
import { StudyMaterialReader } from '../ports/StudyMaterialReader.js'
import * as OpenDailyPlanCommand from './OpenDailyPlanCommand.js'

const { pathId, userId } = ApplicationFixtures

describe('OpenDailyPlanCommand', () => {
  it.effect('opens the plan for the current round up to the written exam', () =>
    Effect.gen(function* () {
      const journal = makeJournal()
      const plan: DailyPlan = { status: noMaterialDailyPlan, settings: defaultDailyPlanSettings }

      const result = yield* OpenDailyPlanCommand.execute({ userId, pathId }).pipe(
        Effect.provide(
          Layer.mergeAll(
            ApplicationFixtures.assignedPath,
            ApplicationFixtures.lockingLearner(journal),
            Layer.mock(StudyMaterialReader)({
              learningRound: () => Effect.succeed(ApplicationFixtures.roundProgress()),
            }),
            Layer.mock(DailyPlans)({
              open: ({ examAt, progress }) =>
                Effect.as(
                  journal.note(
                    `open ${DateTime.formatIso(examAt)} ${progress.coveredQuestionCount}`,
                  ),
                  plan,
                ),
            }),
          ),
        ),
      )

      expect(result).toEqual(plan)
      expect(journal.entries).toEqual([
        'begin',
        'lock user',
        'open 2027-05-21T08:00:00.000Z 1',
        'commit',
      ])
    }),
  )
})
