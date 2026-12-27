import type { Uuid } from '@inzpro/domain/common/id'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { ChamberDataReason } from '@inzpro/domain/modules/work-items/chamber-data-check'
import type { ChamberWorkTargetType, WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import type { Option } from 'effect'

export type ChamberDataSubject = {
  readonly chamberType: ChamberWorkTargetType
  readonly chamberId: Uuid
  readonly reason: ChamberDataReason
  readonly examSessionId: Option.Option<ExamSessionId>
}

export type ChamberDataFinding = ChamberDataSubject & { readonly chamberName: string }

export type ChamberDataCheck = ChamberDataSubject & { readonly itemId: WorkItemId }
