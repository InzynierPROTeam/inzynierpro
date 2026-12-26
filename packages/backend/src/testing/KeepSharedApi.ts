import { Effect } from 'effect'
import { beforeEach } from 'vitest'

import { keepSharedApi, resetSharedApi } from './SharedApi.js'

const services = await Effect.runPromise(keepSharedApi)

beforeEach(() => Effect.runPromise(resetSharedApi(services)))
