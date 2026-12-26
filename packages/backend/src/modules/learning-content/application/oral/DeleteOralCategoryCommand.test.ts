import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import * as fix from '../../testing/EditingStubs.js'
import { OralCategoryRepository } from '../ports/OralCategoryRepository.js'
import * as DeleteOralCategoryCommand from './DeleteOralCategoryCommand.js'

const world = ({ exists = true, used = false } = {}) => {
  const recorder = fix.makeRecorder()

  const layer = Layer.merge(
    recorder.staff(),
    Layer.mock(OralCategoryRepository, {
      lock: recorder.answers('lock', exists),
      isUsed: recorder.answers('isUsed', used),
      remove: recorder.answers('remove', undefined),
    }),
  )

  return { recorder, layer }
}

const deleting = DeleteOralCategoryCommand.execute({
  actorId: fix.actorId,
  categoryId: fix.categoryId,
})

describe('deleting an oral category', () => {
  it.effect('removes a category without questions and logs it', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      yield* deleting

      expect(recorder.calls.get('remove')).toEqual([fix.categoryId])
      expect(recorder.entries).toContain(`activity delete_oral_category ${fix.categoryId}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect.each([
    { situation: 'a category with questions', given: { used: true }, tag: 'OralCategoryInUse' },
    {
      situation: 'a category that does not exist',
      given: { exists: false },
      tag: 'OralCategoryNotFound',
    },
  ])('refuses $situation', ({ given, tag }) => {
    const { recorder, layer } = world(given)

    return Effect.gen(function* () {
      const refused = yield* Effect.flip(deleting)

      expect(refused._tag).toBe(tag)
      expect(recorder.entries).not.toContain('remove')
      expect(recorder.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
