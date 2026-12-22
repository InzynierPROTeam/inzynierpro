import type {
  ChamberOfficeId,
  ChamberWebsiteId,
} from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { Context, type Effect, type Option } from 'effect'
import type {
  ChamberOffice,
  ChamberWebsite,
} from '~backend/modules/exam-calendar/domain/ChamberContactModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

export type ChamberContactPublication = {
  readonly generalChamberId: Option.Option<GeneralChamberId>
  readonly districtChamberId: Option.Option<DistrictChamberId>
  readonly sortOrder: number
  readonly published: boolean
}

export class ChamberContactsRepository extends Context.Service<
  ChamberContactsRepository,
  {
    readonly createOffice: (
      office: Omit<ChamberOffice, 'id'> & ChamberContactPublication,
    ) => Effect.Effect<ChamberOfficeId, InfrastructureError>
    readonly createWebsite: (
      website: Omit<ChamberWebsite, 'id'> & ChamberContactPublication,
    ) => Effect.Effect<ChamberWebsiteId, InfrastructureError>
  }
>()('api/modules/exam-calendar/ChamberContactsRepository') {}
