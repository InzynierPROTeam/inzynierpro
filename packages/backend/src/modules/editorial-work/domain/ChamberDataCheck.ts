import type { Uuid } from '@inzpro/domain/common/id'
import type { ChamberDataReason } from '@inzpro/domain/modules/work-items/chamber-data-check'
import type { ChamberWorkTargetType, WorkItemId } from '@inzpro/domain/modules/work-items/work-item'

export type ChamberDataSubject = {
  readonly chamberType: ChamberWorkTargetType
  readonly chamberId: Uuid
  readonly reason: ChamberDataReason
}

export type ChamberDataFinding = ChamberDataSubject & { readonly title: string }

export type ChamberDataCheck = ChamberDataSubject & { readonly itemId: WorkItemId }
