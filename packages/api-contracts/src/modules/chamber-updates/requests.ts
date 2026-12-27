import {
  ChamberOfficeId,
  ChamberWebsiteId,
  districtChamberOwner,
  generalChamberOwner,
} from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import {
  examSessionUpdate,
  officeUpdate,
  stageDateUpdate,
  websiteUpdate,
} from '@inzpro/domain/modules/exam-calendar/chamber-update'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { ProcessStageId } from '@inzpro/domain/modules/qualification-process/process-stage'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Schema } from 'effect'
import { ExamSessionPayload } from '~api-contracts/modules/admin-chambers/requests.js'
import { OfficePayload, WebsitePayload } from '~api-contracts/modules/admin-contacts/requests.js'
import { StageDatePayload } from '~api-contracts/modules/admin-process/requests.js'

export const ChamberUpdateParams = Schema.Struct({ itemId: WorkItemId })

export const UpdatedChamber = Schema.Union([
  Schema.Struct({ kind: Schema.Literal(generalChamberOwner), id: GeneralChamberId }),
  Schema.Struct({ kind: Schema.Literal(districtChamberOwner), id: DistrictChamberId }),
])

export type UpdatedChamber = typeof UpdatedChamber.Type

export const OfficeUpdate = Schema.Struct({
  kind: Schema.Literal(officeUpdate),
  owner: UpdatedChamber,
  officeId: Schema.NullOr(ChamberOfficeId),
  entry: OfficePayload,
})

export const WebsiteUpdate = Schema.Struct({
  kind: Schema.Literal(websiteUpdate),
  owner: UpdatedChamber,
  websiteId: Schema.NullOr(ChamberWebsiteId),
  entry: WebsitePayload,
})

export const StageDateUpdate = Schema.Struct({
  kind: Schema.Literal(stageDateUpdate),
  stageId: ProcessStageId,
  entry: StageDatePayload,
})

export const ExamSessionUpdate = Schema.Struct({
  kind: Schema.Literal(examSessionUpdate),
  sessionId: ExamSessionId,
  entry: ExamSessionPayload,
})

export const ChamberUpdate = Schema.Union([
  OfficeUpdate,
  WebsiteUpdate,
  StageDateUpdate,
  ExamSessionUpdate,
])

export type ChamberUpdate = typeof ChamberUpdate.Type
