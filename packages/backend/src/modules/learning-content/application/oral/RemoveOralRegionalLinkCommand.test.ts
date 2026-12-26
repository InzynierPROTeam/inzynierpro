import { describe, expect, it } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { OralRegionalLinkId } from '@inzpro/domain/modules/learning-content/oral-question'
import { removeOralRegionalLinkOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../../testing/EditingStubs.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'
import { OralQuestionStructureRepository } from '../ports/OralQuestionStructureRepository.js'
import * as RemoveOralRegionalLinkCommand from './RemoveOralRegionalLinkCommand.js'

const world = (chamber: Option.Option<string> = Option.some('Izba')) => {
  const recorder = fix.makeRecorder()

  const layer = Layer.mergeAll(
    recorder.staff(),
    Layer.mock(OralQuestionRepository, {
      lockQuestion: recorder.answers('lockQuestion', Option.some(fix.oralQuestion)),
    }),
    Layer.mock(OralQuestionStructureRepository, {
      removeRegionalLink: recorder.answers('removeRegionalLink', chamber),
      addStructureChange: recorder.answers('addStructureChange', undefined),
    }),
  )

  return { recorder, layer }
}

const linkId = OralRegionalLinkId.make('52000000-0000-7000-8000-000000000001')

const remove = RemoveOralRegionalLinkCommand.execute({
  actorId: fix.actorId,
  questionId: fix.oralId,
  linkId,
})

describe('unlinking an oral question from a chamber', () => {
  it.effect('removes that link of that question and keeps the history', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      yield* remove

      expect(recorder.calls.get('removeRegionalLink')).toEqual([fix.oralId, linkId])
      expect(recorder.entries).toEqual([
        'begin',
        `require ${contentEditPermission}`,
        'lockQuestion',
        'removeRegionalLink',
        'addStructureChange',
        `activity ${removeOralRegionalLinkOperation} ${fix.oralId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('writes no history for a link that is already gone', () => {
    const { recorder, layer } = world(Option.none())

    return Effect.gen(function* () {
      yield* remove

      expect(recorder.calls.has('addStructureChange')).toBe(false)
    }).pipe(Effect.provide(layer))
  })
})
