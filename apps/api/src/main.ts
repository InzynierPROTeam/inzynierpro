import { NodeRuntime } from '@effect/platform-node'
import { Layer } from 'effect'

import * as EnvProvider from './env.js'
import * as Server from './server.js'

Server.layer.pipe(Layer.provide(EnvProvider.layer), Layer.launch, NodeRuntime.runMain)
