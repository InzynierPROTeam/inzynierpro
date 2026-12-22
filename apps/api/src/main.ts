import { NodeRuntime } from '@effect/platform-node'
import { Layer } from 'effect'

import * as Server from './server.js'

Server.layer.pipe(Layer.launch, NodeRuntime.runMain)
