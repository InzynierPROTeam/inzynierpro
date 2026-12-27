import { describe, expect, it } from '@effect/vitest'
import { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import { Effect, Layer } from 'effect'

import * as fix from '../../testing/EditingStubs.js'
import { OralCategoryRepository } from '../ports/OralCategoryRepository.js'
import * as ReorderPathOralCategoriesCommand from './ReorderPathOralCategoriesCommand.js'

const otherCategoryId = OralQuestionCategoryId.make(fix.actorId)

const world = () => {
  const recorder = fix.makeRecorder()

  const layer = Layer.merge(
    recorder.staff(),
    Layer.mock(OralCategoryRepository, {
      lockPath: recorder.answers('lockPath', undefined),
      pathCategoryIds: recorder.answers('pathCategoryIds', [fix.categoryId, otherCategoryId]),
      reorder: recorder.answers('reorder', undefined),
    }),
  )

  return { recorder, layer }
}

const reordering = (categoryIds: ReadonlyArray<OralQuestionCategoryId>) =>
  ReorderPathOralCategoriesCommand.execute({
    actorId: fix.actorId,
    pathId: fix.firstPathId,
    categoryIds,
  })

describe('ordering the categories of a path', () => {
  it.effect('saves the new order and logs it', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      yield* reordering([otherCategoryId, fix.categoryId])

      expect(recorder.calls.get('reorder')).toEqual([
        fix.firstPathId,
        [otherCategoryId, fix.categoryId],
      ])
      expect(recorder.entries).toContain(`activity reorder_path_oral_categories ${fix.firstPathId}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses an order leaving a category out', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      const refused = yield* Effect.flip(reordering([fix.categoryId]))

      expect(refused._tag).toBe('InvalidOralStructure')
      expect(recorder.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
