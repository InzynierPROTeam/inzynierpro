import type { Uuid } from '@inzpro/domain/common/id'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { ChamberDataReason } from '@inzpro/domain/modules/work-items/chamber-data-check'
import type { ChamberWorkTargetType } from '@inzpro/domain/modules/work-items/work-item'
import type { DateTime, Option } from 'effect'

export type CheckedContacts = {
  readonly chamberType: ChamberWorkTargetType
  readonly chamberId: Uuid
  readonly shortName: string
  readonly oldestCheckedAt: DateTime.Utc
}

export type UpcomingSession = {
  readonly examSessionId: ExamSessionId
  readonly generalChamberId: GeneralChamberId
  readonly shortName: string
  readonly writtenAt: DateTime.Utc
  readonly isConfirmed: boolean
  readonly stageDates: number
  readonly unconfirmedStageDates: number
}

export type ChamberDataFacts = {
  readonly contacts: ReadonlyArray<CheckedContacts>
  readonly sessions: ReadonlyArray<UpcomingSession>
}

export type ChamberDataProblem = {
  readonly chamberType: ChamberWorkTargetType
  readonly chamberId: Uuid
  readonly chamberName: string
  readonly reason: ChamberDataReason
  readonly examSessionId: Option.Option<ExamSessionId>
}
