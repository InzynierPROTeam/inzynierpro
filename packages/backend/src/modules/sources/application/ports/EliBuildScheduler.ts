import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class EliBuildScheduler extends Context.Service<
  EliBuildScheduler,
  {
    readonly offer: (id: EliBuildId) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/sources/EliBuildScheduler') {}
