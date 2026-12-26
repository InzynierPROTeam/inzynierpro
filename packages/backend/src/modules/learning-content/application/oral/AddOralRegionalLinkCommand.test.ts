import { describe, expect, it } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { addOralRegionalLinkOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../../testing/EditingStubs.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'
import { OralQuestionStructureRepository } from '../ports/OralQuestionStructureRepository.js'
import * as AddOralRegionalLinkCommand from './AddOralRegionalLinkCommand.js'

const link = {
  questionId: fix.oralId,
  districtChamberId: DistrictChamberId.make('51000000-0000-7000-8000-000000000001'),
  sourceKind: Option.none(),
  recalledSetId: Option.none(),
}

const world = (context = { chamberName: 'Izba', validSource: true, alreadyLinked: false }) => {
  const recorder = fix.makeRecorder()

  const layer = Layer.mergeAll(
    recorder.staff(),
    Layer.mock(OralQuestionRepository, {
      lockQuestion: recorder.answers('lockQuestion', Option.some(fix.oralQuestion)),
    }),
    Layer.mock(OralQuestionStructureRepository, {
      regionalLinkContext: recorder.answers('regionalLinkContext', Option.some(context)),
      addRegionalLink: recorder.answers('addRegionalLink', undefined),
      addStructureChange: recorder.answers('addStructureChange', undefined),
    }),
  )

  return { recorder, layer }
}

const add = AddOralRegionalLinkCommand.execute({ actorId: fix.actorId, link })

describe('linking an oral question to a chamber', () => {
  it.effect('adds the link and names the chamber in the history', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      yield* add

      expect(recorder.calls.get('addStructureChange')).toMatchObject([{ label: 'Izba' }])
      expect(recorder.entries).toEqual([
        'begin',
        `require ${contentEditPermission}`,
        'lockQuestion',
        'regionalLinkContext',
        'addRegionalLink',
        'addStructureChange',
        `activity ${addOralRegionalLinkOperation} ${fix.oralId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect.each([
    { chamberName: 'Izba', validSource: false, alreadyLinked: false },
    { chamberName: 'Izba', validSource: true, alreadyLinked: true },
  ])('refuses a link that is invalid or already there', context => {
    const { recorder, layer } = world(context)

    return Effect.gen(function* () {
      const refused = yield* Effect.flip(add)

      expect(refused._tag).toBe('InvalidOralStructure')
      expect(recorder.calls.has('addRegionalLink')).toBe(false)
    }).pipe(Effect.provide(layer))
  })
})
