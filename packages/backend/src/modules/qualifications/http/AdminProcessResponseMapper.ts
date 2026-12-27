import type { ManagedProcess as Response } from '@inzpro/api-contracts/modules/admin-process/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'
import { toResolvedRichContentResponse } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'

import type { ManagedProcess } from '../domain/ManagedProcess.js'

export const toProcessResponse = (
  { stages, dates, checklistItems }: ManagedProcess,
  addresses: ContentAssetAddresses,
): Response => ({
  stages: stages.map(stage => ({
    ...stage,
    description: toResolvedRichContentResponse(stage.description, addresses),
    checkedAt: dateTimeUtcToUtcIsoDateTime(stage.checkedAt),
  })),
  dates: dates.map(date => ({
    ...date,
    districtChamberId: Option.getOrNull(date.districtChamberId),
    startsAt: dateTimeUtcToUtcIsoDateTime(date.startsAt),
    endsAt: Option.getOrNull(Option.map(date.endsAt, dateTimeUtcToUtcIsoDateTime)),
    checkedAt: dateTimeUtcToUtcIsoDateTime(date.checkedAt),
  })),
  checklistItems: checklistItems.map(item => ({
    ...item,
    stageId: Option.getOrNull(item.stageId),
    checkedAt: dateTimeUtcToUtcIsoDateTime(item.checkedAt),
  })),
})
