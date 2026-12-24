import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  DistrictChamberContacts,
  GeneralChamberContacts,
} from '../../domain/ChamberContact.js'

export class ChamberContactReader extends Context.Service<
  ChamberContactReader,
  {
    readonly generalForPath: (
      pathId: QualificationPathId,
    ) => Effect.Effect<GeneralChamberContacts, InfrastructureError>
    readonly district: (
      id: DistrictChamberId,
    ) => Effect.Effect<DistrictChamberContacts, InfrastructureError>
  }
>()('backend/qualifications/ChamberContactReader') {}
