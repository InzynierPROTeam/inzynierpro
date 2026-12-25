import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import {
  editor,
  outsider,
  staffAccess,
} from '~backend/modules/editorial-work/testing/WorkItemPorts.js'
import { idOf, itemIdOf } from '~backend/modules/editorial-work/testing/WorkItemSamples.js'
import { SubmissionsForEditors } from '~backend/modules/submissions/public.js'

import * as GetOriginalQuery from './GetOriginalQuery.js'

const layer = (original: Option.Option<string>) =>
  Layer.mergeAll(
    staffAccess,
    Layer.mock(SubmissionsForEditors)({ original: () => Effect.succeed(original) }),
  )

const get = (actorId = editor) =>
  GetOriginalQuery.execute({ actorId, itemId: itemIdOf(1), redactionId: idOf(70) })

describe('GetOriginalQuery', () => {
  it.effect('shows the hidden text to someone who handles work', () =>
    Effect.gen(function* () {
      expect(yield* get()).toEqual({ original: 'Jan Kowalski' })
    }).pipe(Effect.provide(layer(Option.some('Jan Kowalski')))),
  )

  it.effect('shows it to nobody else', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(get(outsider))).toHaveProperty('_tag', 'StaffPermissionMissing')
    }).pipe(Effect.provide(layer(Option.some('Jan Kowalski')))),
  )

  it.effect('reports a redaction the item does not have', () =>
    Effect.gen(function* () {
      expect(yield* Effect.flip(get())).toHaveProperty('_tag', 'WorkItemNotFound')
    }).pipe(Effect.provide(layer(Option.none()))),
  )
})
