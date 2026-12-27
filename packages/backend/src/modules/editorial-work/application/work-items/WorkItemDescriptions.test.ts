import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import { itemIdOf } from '../../testing/WorkItemSamples.js'
import { WorkItemReader } from '../ports/WorkItemReader.js'
import { WorkItemDescriptions } from './WorkItemDescriptions.js'

describe('WorkItemDescriptions', () => {
  it.effect('describes nothing for an item that does not exist', () =>
    Effect.gen(function* () {
      const workItemDescriptions = yield* WorkItemDescriptions

      expect(yield* workItemDescriptions.describe(itemIdOf(1))).toEqual(Option.none())
    }).pipe(
      Effect.provide(
        WorkItemDescriptions.layer.pipe(
          Layer.provide(Layer.mock(WorkItemReader)({ find: () => Effect.succeedNone })),
        ),
      ),
    ),
  )
})
