import type { ManagedChambers } from '@inzpro/api-contracts/modules/admin-chambers/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'

import type {
  ManagedDistrictChamber,
  ManagedExamSession,
  ManagedGeneralChamber,
} from '../domain/ManagedChambers.js'

export const toManagedChambersResponse = ({
  generalChambers,
  districtChambers,
  sessions,
}: {
  readonly generalChambers: ReadonlyArray<ManagedGeneralChamber>
  readonly districtChambers: ReadonlyArray<ManagedDistrictChamber>
  readonly sessions: ReadonlyArray<ManagedExamSession>
}): ManagedChambers => ({
  generalChambers,
  districtChambers: districtChambers.map(chamber => ({
    ...chamber,
    checkedAt: dateTimeUtcToUtcIsoDateTime(chamber.checkedAt),
  })),
  sessions: sessions.map(session => ({
    ...session,
    checkedAt: dateTimeUtcToUtcIsoDateTime(session.checkedAt),
    writtenAt: dateTimeUtcToUtcIsoDateTime(session.writtenAt),
    oralPlanningAt: dateTimeUtcToUtcIsoDateTime(session.oralPlanningAt),
    selectionClosesAt: dateTimeUtcToUtcIsoDateTime(session.selectionClosesAt),
  })),
})
