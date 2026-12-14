import { NodeRuntime } from '@effect/platform-node'
import { Layer } from 'effect'
import * as EnvProvider from '~api/lib/env-provider.js'
import * as Worker from '~api/worker/worker.js'

Worker.layer.pipe(Layer.provide(EnvProvider.layer), Layer.launch, NodeRuntime.runMain)
