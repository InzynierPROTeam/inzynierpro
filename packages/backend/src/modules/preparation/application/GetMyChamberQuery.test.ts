import { describe, expect, it } from '@effect/vitest'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { Effect, Layer, Option } from 'effect'
import { ChamberContacts } from '~backend/modules/qualifications/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import { PathPermissionDenied } from '../domain/PreparationErrors.js'
import * as LearnerFixtures from '../testing/LearnerFixtures.js'
import * as GetMyChamberQuery from './GetMyChamberQuery.js'

const query = GetMyChamberQuery.execute({
  userId: LearnerFixtures.userId,
  pathId: LearnerFixtures.pathId,
})

const general = {
  id: GeneralChamberId.make(LearnerFixtures.uuid(6)),
  name: 'General',
  shortName: 'G',
  offices: [],
  websites: [],
}

const found = { generalChamber: general, districtChamber: Option.none() }

const contacts = Layer.mock(ChamberContacts)({
  forPath: (path, districtChamberId) =>
    path === LearnerFixtures.pathId && Option.isNone(districtChamberId)
      ? Effect.succeed(found)
      : Effect.die(path),
})

describe('GetMyChamberQuery', () => {
  it.effect('asks for the contacts of the chosen district chamber', () =>
    Effect.gen(function* () {
      expect(yield* query).toEqual(found)
    }).pipe(Effect.provide(Layer.merge(LearnerFixtures.openPath(makeJournal()), contacts))),
  )

  it.effect('refuses a path the learner cannot open', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(query)).toEqual(new PathPermissionDenied())
    }).pipe(Effect.provide(Layer.merge(LearnerFixtures.deniedPath, contacts))),
  )
})
