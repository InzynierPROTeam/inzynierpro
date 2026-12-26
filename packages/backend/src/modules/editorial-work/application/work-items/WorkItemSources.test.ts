import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import { pageOf } from '../../testing/WorkItemPorts.js'
import { idOf, itemIdOf } from '../../testing/WorkItemSamples.js'
import { WorkItemReader } from '../ports/WorkItemReader.js'
import { WorkItemSources } from './WorkItemSources.js'

const answer = pageOf()

describe('WorkItemSources', () => {
  it.effect('reads the sources of an item and the assessments of its sets', () =>
    Effect.gen(function* () {
      const workItemSources = yield* WorkItemSources

      expect(yield* workItemSources.list(itemIdOf(1), {})).toEqual(answer)
      expect(yield* workItemSources.assessments([idOf(12)])).toEqual([])
    }).pipe(
      Effect.provide(
        WorkItemSources.layer.pipe(
          Layer.provide(
            Layer.mock(WorkItemReader)({
              sources: () => Effect.succeed(answer),
              assessments: () => Effect.succeed([]),
            }),
          ),
        ),
      ),
    ),
  )
})
