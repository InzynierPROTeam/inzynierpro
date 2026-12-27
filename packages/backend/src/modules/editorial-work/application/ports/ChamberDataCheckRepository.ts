import type { ChamberDataReason } from '@inzpro/domain/modules/work-items/chamber-data-check'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ChamberDataCheck } from '../../domain/ChamberDataCheck.js'

export class ChamberDataCheckRepository extends Context.Service<
  ChamberDataCheckRepository,
  {
    readonly lockOpen: Effect.Effect<ReadonlyArray<ChamberDataCheck>, InfrastructureError>
    readonly add: (
      itemId: WorkItemId,
      reason: ChamberDataReason,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/editorial-work/ChamberDataCheckRepository') {}
