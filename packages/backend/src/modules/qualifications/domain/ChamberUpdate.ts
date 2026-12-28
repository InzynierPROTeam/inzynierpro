import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import {
  ChamberOfficeId,
  ChamberWebsiteId,
  ChamberWebsiteKind,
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
import { Schema } from 'effect'

export const UpdatedChamber = Schema.Union([
  Schema.Struct({ kind: Schema.Literal(generalChamberOwner), id: GeneralChamberId }),
  Schema.Struct({ kind: Schema.Literal(districtChamberOwner), id: DistrictChamberId }),
])

const OfficeContact = Schema.Struct({
  value: Schema.String,
  label: Schema.OptionFromNullOr(Schema.String),
})

export const OfficeUpdate = Schema.Struct({
  kind: Schema.Literal(officeUpdate),
  owner: UpdatedChamber,
  officeId: Schema.OptionFromNullOr(ChamberOfficeId),
  entry: Schema.Struct({
    name: Schema.String,
    address: Schema.String,
    isPrimary: Schema.Boolean,
    openingHours: Schema.OptionFromNullOr(Schema.String),
    sortOrder: Schema.Int,
    published: Schema.Boolean,
    sourceUrl: Schema.String,
    phones: Schema.Array(OfficeContact),
    emails: Schema.Array(OfficeContact),
  }),
})

export const WebsiteUpdate = Schema.Struct({
  kind: Schema.Literal(websiteUpdate),
  owner: UpdatedChamber,
  websiteId: Schema.OptionFromNullOr(ChamberWebsiteId),
  entry: Schema.Struct({
    url: Schema.String,
    label: Schema.OptionFromNullOr(Schema.String),
    kind: ChamberWebsiteKind,
    sortOrder: Schema.Int,
    published: Schema.Boolean,
    sourceUrl: Schema.String,
  }),
})

export const StageDateUpdate = Schema.Struct({
  kind: Schema.Literal(stageDateUpdate),
  stageId: ProcessStageId,
  entry: Schema.Struct({
    examSessionId: ExamSessionId,
    districtChamberId: Schema.OptionFromNullOr(DistrictChamberId),
    startsAt: DateTimeUtc,
    endsAt: Schema.OptionFromNullOr(DateTimeUtc),
    isConfirmed: Schema.Boolean,
    sourceUrl: Schema.String,
  }),
})

export const ExamSessionUpdate = Schema.Struct({
  kind: Schema.Literal(examSessionUpdate),
  sessionId: ExamSessionId,
  entry: Schema.Struct({
    name: Schema.String,
    writtenAt: DateTimeUtc,
    isConfirmed: Schema.Boolean,
    oralPlanningAt: DateTimeUtc,
    selectionClosesAt: DateTimeUtc,
    published: Schema.Boolean,
    sourceUrl: Schema.String,
  }),
})

export const ChamberUpdate = Schema.Union([
  OfficeUpdate,
  WebsiteUpdate,
  StageDateUpdate,
  ExamSessionUpdate,
])

export type ChamberUpdate = typeof ChamberUpdate.Type

export const isSameChamberUpdate = Schema.toEquivalence(ChamberUpdate)
