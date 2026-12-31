import { describe, expect, it } from '@effect/vitest'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../../testing/EditingStubs.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'
import { OralQuestionStructureRepository } from '../ports/OralQuestionStructureRepository.js'
import { RegionalLinks } from './RegionalLinks.js'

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

  return { recorder, layer: RegionalLinks.layer.pipe(Layer.provideMerge(layer)) }
}

describe('regional links', () => {
  const add = RegionalLinks.use(service => service.add({ actorId: fix.actorId, link }))
  it.effect('keeps recollections distinct from official reports', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      const regionalLinks = yield* RegionalLinks

      const failure = yield* Effect.flip(
        regionalLinks.add({
          actorId: fix.actorId,
          link: {
            ...link,
            recalledSetId: Option.some(RecalledQuestionSetId.make(fix.actorId)),
            sourceKind: Option.some('official'),
          },
        }),
      )

      expect(failure._tag).toBe('InvalidOralStructure')
      expect(recorder.calls.has('addRegionalLink')).toBe(false)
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
