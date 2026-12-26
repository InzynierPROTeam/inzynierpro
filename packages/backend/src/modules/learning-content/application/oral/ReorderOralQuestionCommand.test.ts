import { describe, expect, it } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { OralCategoryPosition } from '@inzpro/domain/modules/learning-content/oral-question'
import { reorderOralQuestionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../../testing/EditingStubs.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'
import { OralQuestionStructureRepository } from '../ports/OralQuestionStructureRepository.js'
import * as ReorderOralQuestionCommand from './ReorderOralQuestionCommand.js'

const neighbor = { ...fix.oralQuestion, id: fix.neighborId, position: OralCategoryPosition.make(2) }

const world = () => {
  const recorder = fix.makeRecorder()

  const layer = Layer.mergeAll(
    recorder.staff(),
    Layer.mock(OralQuestionRepository, {
      lockQuestion: id =>
        recorder
          .note('lockQuestion')
          .pipe(Effect.as(Option.some(id === fix.neighborId ? neighbor : fix.oralQuestion))),
    }),
    Layer.mock(OralQuestionStructureRepository, {
      lockQuestionCategory: recorder.answers('lockQuestionCategory', true),
      moveQuestion: recorder.answers('moveQuestion', [
        {
          id: fix.oralId,
          previousPosition: fix.oralQuestion.position,
          position: neighbor.position,
        },
        {
          id: fix.neighborId,
          previousPosition: neighbor.position,
          position: fix.oralQuestion.position,
        },
      ]),
      addStructureChange: recorder.answers('addStructureChange', undefined),
    }),
  )

  return { recorder, layer }
}

const reorder = (neighborId: typeof fix.oralId) =>
  ReorderOralQuestionCommand.execute({
    actorId: fix.actorId,
    questionId: fix.oralId,
    neighborId,
    direction: 'after',
  })

describe('reordering oral questions', () => {
  it.effect('records the move of every question it shifted', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      yield* reorder(fix.neighborId)

      expect(recorder.entries).toEqual([
        'begin',
        `require ${contentEditPermission}`,
        'lockQuestionCategory',
        'lockQuestion',
        'lockQuestion',
        'moveQuestion',
        'addStructureChange',
        'addStructureChange',
        `activity ${reorderOralQuestionOperation} ${fix.neighborId}`,
        `activity ${reorderOralQuestionOperation} ${fix.oralId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses a question as its own neighbour', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      const refused = yield* Effect.flip(reorder(fix.oralId))

      expect(refused._tag).toBe('InvalidOralStructure')
      expect(recorder.calls.has('moveQuestion')).toBe(false)
    }).pipe(Effect.provide(layer))
  })
})
