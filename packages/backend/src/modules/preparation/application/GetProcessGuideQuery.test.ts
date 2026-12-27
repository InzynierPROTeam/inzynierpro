import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { OfficialProcess } from '~backend/modules/qualifications/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import { PathPermissionDenied } from '../domain/PreparationErrors.js'
import * as LearnerFixtures from '../testing/LearnerFixtures.js'
import * as GetProcessGuideQuery from './GetProcessGuideQuery.js'

const query = GetProcessGuideQuery.execute({
  userId: LearnerFixtures.userId,
  pathId: LearnerFixtures.pathId,
})

const official = Layer.mock(OfficialProcess)({
  scheduleFor: () => Effect.succeed({ stages: [], dates: [], removedDistrictDates: [] }),
})

describe('GetProcessGuideQuery', () => {
  it.effect('builds the guide for the session of the goal as of today', () =>
    Effect.gen(function* () {
      expect(yield* query).toMatchObject({
        stages: [],
        currentPosition: 0,
        examSession: {
          id: LearnerFixtures.learnerPath.goal.examSessionId,
          name: LearnerFixtures.learnerPath.goal.sessionName,
        },
        districtChamber: Option.none(),
      })
    }).pipe(Effect.provide(Layer.merge(LearnerFixtures.openPath(makeJournal()), official))),
  )

  it.effect('refuses a path the learner cannot open', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(query)).toEqual(new PathPermissionDenied())
    }).pipe(Effect.provide(Layer.merge(LearnerFixtures.deniedPath, official))),
  )
})
