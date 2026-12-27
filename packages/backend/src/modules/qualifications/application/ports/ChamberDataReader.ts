import { Context, type DateTime, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ChamberDataFacts } from '../../domain/ChamberData.js'

export class ChamberDataReader extends Context.Service<
  ChamberDataReader,
  {
    readonly facts: (now: DateTime.Utc) => Effect.Effect<ChamberDataFacts, InfrastructureError>
  }
>()('backend/qualifications/ChamberDataReader') {}
