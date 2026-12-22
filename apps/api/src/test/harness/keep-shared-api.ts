import { Effect } from 'effect'

import { keepSharedApi } from './shared-api.js'

await Effect.runPromise(keepSharedApi)
