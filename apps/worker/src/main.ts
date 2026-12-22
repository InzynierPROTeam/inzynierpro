import { NodeRuntime } from '@effect/platform-node'
import { Layer } from 'effect'

import * as EnvProvider from './env.js'
import * as Worker from './worker.js'

Worker.layer.pipe(Layer.provide(EnvProvider.layer), Layer.launch, NodeRuntime.runMain)
