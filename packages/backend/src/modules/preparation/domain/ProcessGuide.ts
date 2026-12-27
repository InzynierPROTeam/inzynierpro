import type {
  ProcessGuidePosition,
  StageDateScope,
  StageDateTiming,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import type { DateTime, Option } from 'effect'
import type {
  DistrictChamber,
  ExamSessionOption,
  ProcessStage,
} from '~backend/modules/qualifications/public.js'

export type StageDateSource = {
  readonly url: string
  readonly checkedAt: DateTime.Utc
}

export type StageDate = {
  readonly scope: StageDateScope
  readonly startsAt: DateTime.Utc
  readonly endsAt: Option.Option<DateTime.Utc>
  readonly isConfirmed: boolean
  readonly isChanged: boolean
  readonly timing: StageDateTiming
  readonly source: Option.Option<StageDateSource>
}

export type ProcessGuideStage = ProcessStage & {
  readonly date: Option.Option<StageDate>
}

export type ProcessGuide = {
  readonly examSession: ExamSessionOption
  readonly districtChamber: Option.Option<DistrictChamber>
  readonly today: DateTime.Utc
  readonly currentPosition: ProcessGuidePosition
  readonly stages: ReadonlyArray<ProcessGuideStage>
}
