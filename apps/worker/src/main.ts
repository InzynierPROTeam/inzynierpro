import { NodeRuntime } from '@effect/platform-node'
import { Layer } from 'effect'

import * as Worker from './worker.js'

Worker.layer.pipe(Layer.launch, NodeRuntime.runMain)
