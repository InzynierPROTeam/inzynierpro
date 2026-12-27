import type { WorkItem as WorkItemDto } from '@inzpro/api-contracts/modules/work-items/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'

import type { WorkHistoryEntry } from '../application/ports/WorkItemReader.js'
import type { ChamberDataSubject } from '../domain/ChamberDataCheck.js'
import type { QuestionTarget, WorkItemView } from '../domain/WorkItem.js'
import * as SharedPreviewResponseMapper from './SharedPreviewResponseMapper.js'
import type { WithPreview } from './SharedPreviewResponseMapper.js'

export const toResponse = (item: WorkItemView): WorkItemDto => ({
  ...item,
  title: Option.getOrNull(item.title),
  chamberDataReason: Option.getOrNull(item.chamberDataReason),
  assigneeName: Option.getOrNull(item.assigneeName),
  assigneeId: Option.getOrNull(item.assigneeId),
  previousId: Option.getOrNull(item.previousId),
  resolvingRevisionId: Option.getOrNull(item.resolvingRevisionId),
  mergedInto: Option.getOrNull(item.mergedInto),
  createdAt: dateTimeUtcToUtcIsoDateTime(item.createdAt),
  updatedAt: dateTimeUtcToUtcIsoDateTime(item.updatedAt),
})

export const toChamberDataCheckResponse = (check: ChamberDataSubject) => ({
  ...check,
  examSessionId: Option.getOrNull(check.examSessionId),
})

export const toHistoryEntryResponse = (entry: WorkHistoryEntry) => ({
  ...entry,
  actor: Option.getOrNull(entry.actor),
  value: Option.getOrNull(entry.value),
  sourceId: Option.getOrNull(entry.sourceId),
  relatedId: Option.getOrNull(entry.relatedId),
  assignee: Option.getOrNull(entry.assignee),
  position: Option.getOrNull(entry.position),
  reason: Option.getOrNull(entry.reason),
  createdAt: dateTimeUtcToUtcIsoDateTime(entry.createdAt),
})

export const toWorkTargetResponse = (
  { preview, ...target }: QuestionTarget & WithPreview,
  addresses: ContentAssetAddresses,
) => {
  const current = Option.getOrNull(preview)

  return {
    ...target,
    ...SharedPreviewResponseMapper.toPreviewResponse(current, addresses),
    revisionId: current?.revisionId ?? null,
  }
}
