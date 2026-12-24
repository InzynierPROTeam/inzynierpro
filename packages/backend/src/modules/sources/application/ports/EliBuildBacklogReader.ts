import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class EliBuildBacklogReader extends Context.Service<
  EliBuildBacklogReader,
  {
    readonly isQueued: (id: EliBuildId) => Effect.Effect<boolean, InfrastructureError>
  }
>()('backend/sources/EliBuildBacklogReader') {}
