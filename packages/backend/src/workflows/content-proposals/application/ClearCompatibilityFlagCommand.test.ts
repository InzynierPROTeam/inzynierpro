import { describe, expect, it } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { clearCompatibilityFlagOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Layer } from 'effect'
import { ContentProposals } from '~backend/modules/learning-content/public.js'
import * as fix from '~backend/modules/learning-content/testing/EditingStubs.js'

import * as ClearCompatibilityFlagCommand from './ClearCompatibilityFlagCommand.js'

const clear = ClearCompatibilityFlagCommand.execute({
  actorId: fix.actorId,
  revisionId: fix.writtenDraftId,
})

const world = (cleared: boolean) => {
  const recorder = fix.makeRecorder()

  const layer = Layer.merge(
    recorder.staff(),
    Layer.mock(ContentProposals)({ clearFlag: recorder.answers('clearFlag', cleared) }),
  )

  return { recorder, layer }
}

describe('clearing a compatibility flag', () => {
  it.effect('records who checked the change', () => {
    const { recorder, layer } = world(true)

    return Effect.gen(function* () {
      yield* clear

      expect(recorder.entries).toEqual([
        'begin',
        `require ${contentEditPermission}`,
        'clearFlag',
        `activity ${clearCompatibilityFlagOperation} ${fix.writtenDraftId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses a draft that awaits no check', () => {
    const { layer } = world(false)

    return Effect.gen(function* () {
      const failure = yield* Effect.flip(clear)

      expect(failure._tag).toBe('CompatibilityFlagNotFound')
    }).pipe(Effect.provide(layer))
  })
})
