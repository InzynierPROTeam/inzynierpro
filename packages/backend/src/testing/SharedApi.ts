import { layer } from '@effect/vitest'
import { Layer, Scope } from 'effect'

import * as TestApi from './TestApi.js'
import { TestDatabase } from './TestDatabase.js'

const sharedApi = TestApi.layer.pipe(Layer.provideMerge(TestDatabase.layer))

const memoMap = Layer.makeMemoMapUnsafe()

const workerScope = Scope.makeUnsafe()

export const keepSharedApi = Layer.buildWithMemoMap(sharedApi, memoMap, workerScope)

export const integration = layer(sharedApi, {
  memoMap,
  excludeTestServices: true,
  timeout: '60 seconds',
})
