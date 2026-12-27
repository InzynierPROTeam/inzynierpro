import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { ExternalUrl } from '@inzpro/domain/common/external-url'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { ChecklistItemId } from '@inzpro/domain/modules/qualification-process/checklist'
import {
  maxChecklistItemTextLength,
  maxProcessSortOrder,
  maxProcessStageNameLength,
  ProcessStageCode,
  ProcessStageDateId,
  ProcessStageId,
  ProcessStagePhase,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { DateTime, Schema } from 'effect'

const text = (maximumLength: number) =>
  Schema.NonEmptyString.check(Schema.isTrimmed(), Schema.isMaxLength(maximumLength))

const sortOrder = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: maxProcessSortOrder }))

export const GeneralChamberParams = Schema.Struct({ generalChamberId: GeneralChamberId })

export const StageParams = Schema.Struct({ stageId: ProcessStageId })

export const StageDateParams = Schema.Struct({ dateId: ProcessStageDateId })

export const ChecklistItemParams = Schema.Struct({ itemId: ChecklistItemId })

const stageFields = {
  name: text(maxProcessStageNameLength),
  phase: ProcessStagePhase,
  description: RichContent,
  sortOrder,
  published: Schema.Boolean,
  sourceUrl: ExternalUrl,
}

export const ProcessStagePayload = Schema.Struct(stageFields)

export const NewProcessStagePayload = Schema.Struct({ ...stageFields, code: ProcessStageCode })

export const StageDatePayload = Schema.Struct({
  examSessionId: ExamSessionId,
  districtChamberId: Schema.NullOr(DistrictChamberId),
  startsAt: UtcIsoDateTime,
  endsAt: Schema.NullOr(UtcIsoDateTime),
  isConfirmed: Schema.Boolean,
  sourceUrl: ExternalUrl,
}).check(
  Schema.makeFilter(
    ({ startsAt, endsAt }) =>
      endsAt === null ||
      DateTime.isGreaterThan(DateTime.makeUnsafe(endsAt), DateTime.makeUnsafe(startsAt)),
    { message: 'A stage date cannot end before it starts.' },
  ),
)

export const ChecklistItemPayload = Schema.Struct({
  text: text(maxChecklistItemTextLength),
  stageId: Schema.NullOr(ProcessStageId),
  sortOrder,
  carriesOver: Schema.Boolean,
  published: Schema.Boolean,
  sourceUrl: ExternalUrl,
})
