import type {
  ProcessGuideResponse,
  ProcessGuideStage as ProcessGuideStageDto,
  QualificationChecklist as QualificationChecklistDto,
} from '@inzpro/api-contracts/modules/qualification-process/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'
import { toExamSessionOptionDto } from '~api/modules/exam-calendar/http/mappers.js'
import type { ContentAssetAddresses } from '~api/modules/learning-content/application/content-asset-addresses.service.js'
import { toResolvedRichContentDto } from '~api/modules/learning-content/http/mappers.js'
import type { QualificationChecklist } from '~api/modules/qualification-process/domain/checklist.model.js'
import type {
  ProcessGuide,
  ProcessGuideStage,
} from '~api/modules/qualification-process/domain/process-stage.model.js'

const toProcessGuideStageDto = (
  stage: ProcessGuideStage,
  addresses: ContentAssetAddresses,
): ProcessGuideStageDto => ({
  id: stage.id,
  code: stage.code,
  name: stage.name,
  phase: stage.phase,
  description: toResolvedRichContentDto(stage.description, addresses),
  sourceUrl: stage.sourceUrl,
  checkedAt: dateTimeUtcToUtcIsoDateTime(stage.checkedAt),
  date: Option.getOrNull(
    Option.map(stage.date, date => ({
      scope: date.scope,
      startsAt: dateTimeUtcToUtcIsoDateTime(date.startsAt),
      endsAt: Option.getOrNull(Option.map(date.endsAt, dateTimeUtcToUtcIsoDateTime)),
      isConfirmed: date.isConfirmed,
      timing: date.timing,
      source: Option.getOrNull(
        Option.map(date.source, source => ({
          url: source.url,
          checkedAt: dateTimeUtcToUtcIsoDateTime(source.checkedAt),
        })),
      ),
    })),
  ),
})

export const processGuideContents = (guide: ProcessGuide) =>
  guide.stages.map(stage => stage.description)

export const toProcessGuideDto = (
  guide: ProcessGuide,
  addresses: ContentAssetAddresses,
): ProcessGuideResponse => ({
  examSession: toExamSessionOptionDto(guide.examSession),
  districtChamber: Option.getOrNull(guide.districtChamber),
  today: dateTimeUtcToUtcIsoDateTime(guide.today),
  currentPosition: guide.currentPosition,
  stages: guide.stages.map(stage => toProcessGuideStageDto(stage, addresses)),
})

export const toQualificationChecklistDto = (
  checklist: QualificationChecklist,
): QualificationChecklistDto => ({
  id: checklist.id,
  examSession: toExamSessionOptionDto(checklist.examSession),
  createdAt: dateTimeUtcToUtcIsoDateTime(checklist.createdAt),
  entries: checklist.entries.map(entry => ({
    id: entry.id,
    text: entry.text,
    stageId: Option.getOrNull(entry.stageId),
    carriesOver: entry.carriesOver,
    tickedAt: Option.getOrNull(Option.map(entry.tickedAt, dateTimeUtcToUtcIsoDateTime)),
  })),
})
