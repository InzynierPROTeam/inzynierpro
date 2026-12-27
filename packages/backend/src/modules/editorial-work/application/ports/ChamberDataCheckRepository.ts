import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ChamberDataCheck } from '../../domain/ChamberDataCheck.js'

export class ChamberDataCheckRepository extends Context.Service<
  ChamberDataCheckRepository,
  {
    readonly lockOpen: Effect.Effect<ReadonlyArray<ChamberDataCheck>, InfrastructureError>
    readonly add: (
      check: Pick<ChamberDataCheck, 'itemId' | 'reason' | 'examSessionId'>,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/editorial-work/ChamberDataCheckRepository') {}
