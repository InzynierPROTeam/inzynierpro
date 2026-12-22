import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect } from 'effect'
import type {
  GeneralChamberContacts,
  DistrictChamberContacts,
} from '~backend/modules/exam-calendar/domain/ChamberContactModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export class ChamberContactsReader extends Context.Service<
  ChamberContactsReader,
  {
    readonly generalForPath: (
      pathId: QualificationPathId,
    ) => Effect.Effect<GeneralChamberContacts, InfrastructureError>
    readonly district: (
      id: DistrictChamberId,
    ) => Effect.Effect<DistrictChamberContacts, InfrastructureError>
  }
>()('api/modules/exam-calendar/ChamberContactsReader') {}
