import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  ManagedDistrictChamber,
  ManagedExamSession,
  ManagedGeneralChamber,
} from '../../domain/ManagedChambers.js'

export class ManagedChamberReader extends Context.Service<
  ManagedChamberReader,
  {
    readonly generalChambers: Effect.Effect<
      ReadonlyArray<ManagedGeneralChamber>,
      InfrastructureError
    >
    readonly districtChambers: Effect.Effect<
      ReadonlyArray<ManagedDistrictChamber>,
      InfrastructureError
    >
    readonly sessions: Effect.Effect<ReadonlyArray<ManagedExamSession>, InfrastructureError>
  }
>()('backend/qualifications/ManagedChamberReader') {}
