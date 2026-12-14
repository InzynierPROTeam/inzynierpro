import { NodeRuntime } from '@effect/platform-node'
import { Layer } from 'effect'
import * as Http from '~api/http.js'
import * as EnvProvider from '~api/lib/env-provider.js'

Http.layer.pipe(Layer.provide(EnvProvider.layer), Layer.launch, NodeRuntime.runMain)
