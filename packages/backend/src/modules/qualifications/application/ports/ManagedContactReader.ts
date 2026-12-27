import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ChamberOwner, ManagedChamberContacts } from '../../domain/ManagedContacts.js'

export class ManagedContactReader extends Context.Service<
  ManagedContactReader,
  {
    readonly contacts: (
      owner: ChamberOwner,
    ) => Effect.Effect<ManagedChamberContacts, InfrastructureError>
  }
>()('backend/qualifications/ManagedContactReader') {}
