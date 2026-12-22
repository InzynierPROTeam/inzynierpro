import { Effect } from 'effect'

import { keepSharedApi } from './SharedApi.js'

await Effect.runPromise(keepSharedApi)
