import {
  type ChamberOwnerKind,
  generalChamberOwner,
} from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import {
  workTargetDistrictChamber,
  workTargetGeneralChamber,
} from '@inzpro/domain/modules/work-items/work-item'

export const chamberTargetOf = (kind: ChamberOwnerKind) =>
  kind === generalChamberOwner ? workTargetGeneralChamber : workTargetDistrictChamber
