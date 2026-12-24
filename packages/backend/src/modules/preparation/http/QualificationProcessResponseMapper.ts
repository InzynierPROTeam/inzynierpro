import type {
  ProcessGuideResponse,
  ProcessGuideStage as ProcessGuideStageDto,
  QualificationChecklist as QualificationChecklistDto,
} from '@inzpro/api-contracts/modules/qualification-process/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { type AnyRichContent, imageAssetIds } from '@inzpro/rich-content/rich-content'
import { Option } from 'effect'
import * as SharedExamSessionResponseMapper from '~backend/modules/qualifications/http/SharedExamSessionResponseMapper.js'
import type { ContentAssetAddresses } from '~backend/runtime/storage/ContentAssetService.js'

import type { ProcessGuide, ProcessGuideStage } from '../domain/ProcessGuide.js'
import type { QualificationChecklist } from '../domain/QualificationChecklist.js'

const toDescriptionResponse = (content: AnyRichContent, addresses: ContentAssetAddresses) => ({
  content,
  assets: imageAssetIds(content).map(id => ({ id, url: addresses.get(id) ?? null })),
})

const toStageResponse = (
  stage: ProcessGuideStage,
  addresses: ContentAssetAddresses,
): ProcessGuideStageDto => ({
  id: stage.id,
  code: stage.code,
  name: stage.name,
  phase: stage.phase,
  description: toDescriptionResponse(stage.description, addresses),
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

export const guideContents = (guide: ProcessGuide) => guide.stages.map(stage => stage.description)

export const toProcessGuideResponse = (
  guide: ProcessGuide,
  addresses: ContentAssetAddresses,
): ProcessGuideResponse => ({
  examSession: SharedExamSessionResponseMapper.toResponse(guide.examSession),
  districtChamber: Option.getOrNull(guide.districtChamber),
  today: dateTimeUtcToUtcIsoDateTime(guide.today),
  currentPosition: guide.currentPosition,
  stages: guide.stages.map(stage => toStageResponse(stage, addresses)),
})

export const toChecklistResponse = (
  checklist: QualificationChecklist,
): QualificationChecklistDto => ({
  id: checklist.id,
  examSession: SharedExamSessionResponseMapper.toResponse(checklist.examSession),
  createdAt: dateTimeUtcToUtcIsoDateTime(checklist.createdAt),
  entries: checklist.entries.map(entry => ({
    id: entry.id,
    text: entry.text,
    stageId: Option.getOrNull(entry.stageId),
    carriesOver: entry.carriesOver,
    tickedAt: Option.getOrNull(Option.map(entry.tickedAt, dateTimeUtcToUtcIsoDateTime)),
  })),
})
