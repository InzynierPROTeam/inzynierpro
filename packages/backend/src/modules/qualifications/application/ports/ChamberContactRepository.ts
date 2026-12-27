import type {
  ChamberOfficeId,
  ChamberWebsiteId,
} from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { Context, type DateTime, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  ChamberOwner,
  ContactRecord,
  OfficeEntry,
  WebsiteEntry,
} from '../../domain/ManagedContacts.js'

export class ChamberContactRepository extends Context.Service<
  ChamberContactRepository,
  {
    readonly lockOwner: (owner: ChamberOwner) => Effect.Effect<boolean, InfrastructureError>
    readonly createOffice: (
      owner: ChamberOwner,
      entry: OfficeEntry,
      checkedAt: DateTime.Utc,
    ) => Effect.Effect<ChamberOfficeId, InfrastructureError>
    readonly saveOffice: (
      id: ChamberOfficeId,
      entry: OfficeEntry,
      checkedAt: DateTime.Utc,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly createWebsite: (
      owner: ChamberOwner,
      entry: WebsiteEntry,
      checkedAt: DateTime.Utc,
    ) => Effect.Effect<ChamberWebsiteId, InfrastructureError>
    readonly saveWebsite: (
      id: ChamberWebsiteId,
      entry: WebsiteEntry,
      checkedAt: DateTime.Utc,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly deleteRecord: (record: ContactRecord) => Effect.Effect<boolean, InfrastructureError>
    readonly checkRecord: (
      record: ContactRecord,
      checkedAt: DateTime.Utc,
    ) => Effect.Effect<boolean, InfrastructureError>
    readonly checkChamber: (
      owner: ChamberOwner,
      checkedAt: DateTime.Utc,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/qualifications/ChamberContactRepository') {}
