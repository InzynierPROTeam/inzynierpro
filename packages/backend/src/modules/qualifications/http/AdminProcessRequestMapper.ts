import type {
  ChecklistItemPayload,
  StageDatePayload,
} from '@inzpro/api-contracts/modules/admin-process/requests'
import { utcIsoDateTimeToDateTimeUtc } from '@inzpro/domain/common/date-time'
import type { ProcessStageId } from '@inzpro/domain/modules/qualification-process/process-stage'
import { Option } from 'effect'

import type {
  ChecklistItemEntry,
  StageDateEntry,
  StageDateScopeKey,
} from '../domain/ManagedProcess.js'

export const stageDateScope = (
  stageId: ProcessStageId,
  { examSessionId, districtChamberId }: typeof StageDatePayload.Type,
): StageDateScopeKey => ({
  stageId,
  examSessionId,
  districtChamberId: Option.fromNullOr(districtChamberId),
})

export const stageDateEntry = (payload: typeof StageDatePayload.Type): StageDateEntry => ({
  startsAt: utcIsoDateTimeToDateTimeUtc(payload.startsAt),
  endsAt: Option.map(Option.fromNullOr(payload.endsAt), utcIsoDateTimeToDateTimeUtc),
  isConfirmed: payload.isConfirmed,
  sourceUrl: payload.sourceUrl,
})

export const checklistItemEntry = (
  payload: typeof ChecklistItemPayload.Type,
): ChecklistItemEntry => ({ ...payload, stageId: Option.fromNullOr(payload.stageId) })
