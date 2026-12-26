import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../../testing/EditingStubs.js'
import { OralCategoryRepository } from '../ports/OralCategoryRepository.js'
import * as CreateOralCategoryCommand from './CreateOralCategoryCommand.js'

const details = { name: 'Prawo budowlane', description: Option.some('Ustawa i rozporządzenia.') }

const world = ({ refused = false } = {}) => {
  const recorder = fix.makeRecorder()

  const layer = Layer.merge(
    recorder.staff({ refused }),
    Layer.mock(OralCategoryRepository, {
      create: recorder.answers('create', { id: fix.categoryId }),
    }),
  )

  return { recorder, layer }
}

const creating = CreateOralCategoryCommand.execute({ actorId: fix.actorId, details })

describe('creating an oral category', () => {
  it.effect('saves it under the sources permission and logs it', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      expect(yield* creating).toEqual({ id: fix.categoryId })
      expect(recorder.calls.get('create')).toEqual([details])
      expect(recorder.entries).toContain('require sources:manage')
      expect(recorder.entries).toContain(`activity create_oral_category ${fix.categoryId}`)
    }).pipe(Effect.provide(layer))
  })

  it.effect('is refused to staff without the permission', () => {
    const { recorder, layer } = world({ refused: true })

    return Effect.gen(function* () {
      const refused = yield* Effect.flip(creating)

      expect(refused._tag).toBe('StaffPermissionMissing')
      expect(recorder.entries).not.toContain('create')
      expect(recorder.entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })
})
