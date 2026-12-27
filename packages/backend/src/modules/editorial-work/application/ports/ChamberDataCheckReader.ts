import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Context, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ChamberDataSubject } from '../../domain/ChamberDataCheck.js'

export class ChamberDataCheckReader extends Context.Service<
  ChamberDataCheckReader,
  {
    readonly find: (
      itemId: WorkItemId,
    ) => Effect.Effect<Option.Option<ChamberDataSubject>, InfrastructureError>
  }
>()('backend/editorial-work/ChamberDataCheckReader') {}
