import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import {
  ChamberOfficeId,
  ChamberWebsiteId,
  ChamberWebsiteKind,
} from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import {
  DistrictChamberCode,
  DistrictChamberId,
} from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import * as Table from '~backend/database/Table.js'

class GeneralChamberRow extends Model.Class<GeneralChamberRow>('api/database/GeneralChamberRow')({
  id: Model.GeneratedByDb(GeneralChamberId),
  code: Schema.NonEmptyString,
  name: Schema.NonEmptyString,
  shortName: Schema.NonEmptyString,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class ExamSessionRow extends Model.Class<ExamSessionRow>('api/database/ExamSessionRow')({
  id: Model.GeneratedByDb(ExamSessionId),
  generalChamberId: GeneralChamberId,
  name: Schema.NonEmptyString,
  writtenAt: DateTimeUtc,
  isConfirmed: Schema.Boolean,
  oralPlanningAt: DateTimeUtc,
  selectionClosesAt: DateTimeUtc,
  published: Schema.Boolean,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class DistrictChamberRow extends Model.Class<DistrictChamberRow>('api/database/DistrictChamberRow')(
  {
    id: Model.GeneratedByDb(DistrictChamberId),
    generalChamberId: GeneralChamberId,
    code: DistrictChamberCode,
    name: Schema.NonEmptyString,
    shortName: Schema.NonEmptyString,
    sortOrder: Schema.Int,
    published: Schema.Boolean,
    createdAt: Model.GeneratedByDb(DateTimeUtc),
    updatedAt: Model.GeneratedByDb(DateTimeUtc),
  },
) {}

class ChamberOfficeRow extends Model.Class<ChamberOfficeRow>('api/database/ChamberOfficeRow')({
  id: Model.GeneratedByDb(ChamberOfficeId),
  generalChamberId: Model.FieldOption(GeneralChamberId),
  districtChamberId: Model.FieldOption(DistrictChamberId),
  name: Schema.NonEmptyString,
  address: Schema.NonEmptyString,
  isPrimary: Schema.Boolean,
  openingHours: Model.FieldOption(Schema.NonEmptyString),
  sortOrder: Schema.Int,
  published: Schema.Boolean,
  sourceUrl: Schema.NonEmptyString,
  checkedAt: DateTimeUtc,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

const officeContactFields = {
  id: Model.GeneratedByDb(Uuid),
  officeId: ChamberOfficeId,
  value: Schema.NonEmptyString,
  label: Model.FieldOption(Schema.NonEmptyString),
  sortOrder: Schema.Int,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}

class ChamberOfficePhoneRow extends Model.Class<ChamberOfficePhoneRow>(
  'api/database/ChamberOfficePhoneRow',
)(officeContactFields) {}

class ChamberOfficeEmailRow extends Model.Class<ChamberOfficeEmailRow>(
  'api/database/ChamberOfficeEmailRow',
)(officeContactFields) {}

class ChamberWebsiteRow extends Model.Class<ChamberWebsiteRow>('api/database/ChamberWebsiteRow')({
  id: Model.GeneratedByDb(ChamberWebsiteId),
  generalChamberId: Model.FieldOption(GeneralChamberId),
  districtChamberId: Model.FieldOption(DistrictChamberId),
  url: Schema.NonEmptyString,
  label: Model.FieldOption(Schema.NonEmptyString),
  kind: ChamberWebsiteKind,
  sortOrder: Schema.Int,
  published: Schema.Boolean,
  sourceUrl: Schema.NonEmptyString,
  checkedAt: DateTimeUtc,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const generalChambers = Table.make('general_chambers', GeneralChamberRow)

export const chamberOffices = Table.make('chamber_offices', ChamberOfficeRow)

export const chamberOfficePhones = Table.make('chamber_office_phones', ChamberOfficePhoneRow)

export const chamberOfficeEmails = Table.make('chamber_office_emails', ChamberOfficeEmailRow)

export const chamberWebsites = Table.make('chamber_websites', ChamberWebsiteRow)

export const examSessions = Table.make('exam_sessions', ExamSessionRow)

export const districtChambers = Table.make('district_chambers', DistrictChamberRow)
