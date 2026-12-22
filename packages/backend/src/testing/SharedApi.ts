import { layer } from '@effect/vitest'
import { Context, Effect, Layer, Scope } from 'effect'

import { BusinessClock } from './BusinessClock.js'
import * as TestApi from './TestApi.js'
import { TestMailbox } from './TestMailbox.js'

const memoMap = Layer.makeMemoMapUnsafe()

const workerScope = Scope.makeUnsafe()

export const keepSharedApi = Layer.buildWithMemoMap(TestApi.layer, memoMap, workerScope)

export const resetSharedApi = Effect.fnUntraced(function* (
  services: Context.Context<BusinessClock | TestMailbox>,
) {
  yield* Context.get(services, BusinessClock).reset
  yield* Context.get(services, TestMailbox).reset
})

export const integration = layer(TestApi.layer, {
  memoMap,
  excludeTestServices: true,
  timeout: '60 seconds',
})
