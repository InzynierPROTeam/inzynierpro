import { describe, expect, it } from '@effect/vitest'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { Effect, Layer, Option } from 'effect'
import {
  DistrictChamberNotSelectable,
  ExamSelection,
} from '~backend/modules/qualifications/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as LearnerFixtures from '../testing/LearnerFixtures.js'
import { AssignmentRepository } from './ports/AssignmentRepository.js'
import { DistrictChamberUnavailable } from './PreparationApplicationErrors.js'
import * as SetDistrictChamberCommand from './SetDistrictChamberCommand.js'

const chamber = Option.some(DistrictChamberId.make(LearnerFixtures.uuid(9)))

const setUp = (districtChamberId: Option.Option<DistrictChamberId>, selectable = true) => {
  const journal = makeJournal()

  const layer = Layer.mergeAll(
    LearnerFixtures.lockingLearner(journal),
    LearnerFixtures.openPath(journal),
    Layer.mock(ExamSelection)({
      lockEligibleDistrictChamber: () =>
        selectable ? journal.note('lock chamber') : Effect.fail(new DistrictChamberNotSelectable()),
    }),
    Layer.mock(AssignmentRepository)({ setDistrictChamber: () => journal.note('set chamber') }),
  )

  const execute = SetDistrictChamberCommand.execute({
    userId: LearnerFixtures.userId,
    pathId: LearnerFixtures.pathId,
    districtChamberId,
  }).pipe(Effect.provide(layer))

  return { journal, execute }
}

describe('SetDistrictChamberCommand', () => {
  it.effect.each([
    { choice: 'the current one', chosen: Option.none(), writes: [] },
    { choice: 'another one', chosen: chamber, writes: ['lock chamber', 'set chamber'] },
  ])('writes only a change: $choice', ({ chosen, writes }) => {
    const { journal, execute } = setUp(chosen)

    return Effect.gen(function* () {
      yield* execute
      expect(journal.entries).toEqual(['begin', 'lock user', 'read path', ...writes, 'commit'])
    })
  })

  it.effect('refuses a chamber that cannot be chosen', () => {
    const { journal, execute } = setUp(chamber, false)

    return Effect.gen(function* () {
      expect(yield* Effect.flip(execute)).toEqual(new DistrictChamberUnavailable())
      expect(journal.entries).not.toContain('set chamber')
    })
  })
})
