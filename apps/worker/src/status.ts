import { NodeRuntime } from '@effect/platform-node'
import { workerEnv, workerStatus } from '@inzpro/backend/worker'
import { Effect } from 'effect'

workerEnv.pipe(Effect.flatMap(workerStatus), NodeRuntime.runMain)
