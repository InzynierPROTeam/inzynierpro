import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../../testing/EditingStubs.js'
import { OralCategoryRepository } from '../ports/OralCategoryRepository.js'
import * as EditOralCategoryCommand from './EditOralCategoryCommand.js'

const details = { name: 'Geotechnika', description: Option.none<string>() }

const world = ({ exists = true } = {}) => {
  const recorder = fix.makeRecorder()

  const layer = Layer.merge(
    recorder.staff(),
    Layer.mock(OralCategoryRepository, {
      lock: recorder.answers('lock', exists),
      edit: recorder.answers('edit', undefined),
    }),
  )

  return { recorder, layer }
}

const editing = EditOralCategoryCommand.execute({
  actorId: fix.actorId,
  categoryId: fix.categoryId,
  details,
})

describe('renaming and describing an oral category', () => {
  it.effect('saves the new details and logs it', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      yield* editing

      expect(recorder.calls.get('edit')).toEqual([fix.categoryId, details])
      expect(recorder.entries).toContain(`activity edit_oral_category ${fix.categoryId}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses a category that does not exist', () => {
    const { recorder, layer } = world({ exists: false })

    return Effect.gen(function* () {
      const refused = yield* Effect.flip(editing)

      expect(refused._tag).toBe('OralCategoryNotFound')
      expect(recorder.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
