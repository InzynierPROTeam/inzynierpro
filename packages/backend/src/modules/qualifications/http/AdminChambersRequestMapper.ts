import type {
  ExamSessionPayload,
  NewDistrictChamberPayload,
} from '@inzpro/api-contracts/modules/admin-chambers/requests'
import { utcIsoDateTimeToDateTimeUtc } from '@inzpro/domain/common/date-time'

export const examSessionEntry = (payload: typeof ExamSessionPayload.Type) => ({
  name: payload.name,
  writtenAt: utcIsoDateTimeToDateTimeUtc(payload.writtenAt),
  isConfirmed: payload.isConfirmed,
  oralPlanningAt: utcIsoDateTimeToDateTimeUtc(payload.oralPlanningAt),
  selectionClosesAt: utcIsoDateTimeToDateTimeUtc(payload.selectionClosesAt),
  published: payload.published,
  sourceUrl: payload.sourceUrl,
})

export const newDistrictChamber = ({ code, ...entry }: typeof NewDistrictChamberPayload.Type) => ({
  code,
  entry,
})
