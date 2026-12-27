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
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  QualificationKindCode,
  QualificationKindId,
} from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  QualificationScopeCode,
  QualificationScopeId,
} from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import {
  SpecializationCode,
  SpecializationId,
} from '@inzpro/domain/modules/qualification-paths/specialization'
import { ChecklistItemId } from '@inzpro/domain/modules/qualification-process/checklist'
import {
  ProcessStageCode,
  ProcessStageDateId,
  ProcessStageId,
  ProcessStagePhase,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import { ChamberUpdate } from '~backend/modules/qualifications/domain/ChamberUpdate.js'
import { jsonColumn, nullableJsonColumn } from '~backend/runtime/database/JsonColumn.js'
import * as Table from '~backend/runtime/database/Table.js'

class GeneralChamberRow extends Model.Class<GeneralChamberRow>(
  'backend/database/GeneralChamberRow',
)({
  id: Model.GeneratedByDb(GeneralChamberId),
  code: Schema.NonEmptyString,
  name: Schema.NonEmptyString,
  shortName: Schema.NonEmptyString,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class ExamSessionRow extends Model.Class<ExamSessionRow>('backend/database/ExamSessionRow')({
  id: Model.GeneratedByDb(ExamSessionId),
  generalChamberId: GeneralChamberId,
  name: Schema.NonEmptyString,
  writtenAt: DateTimeUtc,
  isConfirmed: Schema.Boolean,
  oralPlanningAt: DateTimeUtc,
  selectionClosesAt: DateTimeUtc,
  published: Schema.Boolean,
  sourceUrl: Schema.NonEmptyString,
  checkedAt: DateTimeUtc,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class DistrictChamberRow extends Model.Class<DistrictChamberRow>(
  'backend/database/DistrictChamberRow',
)({
  id: Model.GeneratedByDb(DistrictChamberId),
  generalChamberId: GeneralChamberId,
  code: DistrictChamberCode,
  name: Schema.NonEmptyString,
  shortName: Schema.NonEmptyString,
  sortOrder: Schema.Int,
  published: Schema.Boolean,
  sourceUrl: Schema.NonEmptyString,
  checkedAt: DateTimeUtc,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class ChamberOfficeRow extends Model.Class<ChamberOfficeRow>('backend/database/ChamberOfficeRow')({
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
  'backend/database/ChamberOfficePhoneRow',
)(officeContactFields) {}

class ChamberOfficeEmailRow extends Model.Class<ChamberOfficeEmailRow>(
  'backend/database/ChamberOfficeEmailRow',
)(officeContactFields) {}

class ChamberWebsiteRow extends Model.Class<ChamberWebsiteRow>(
  'backend/database/ChamberWebsiteRow',
)({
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

class ChamberUpdateProposalRow extends Model.Class<ChamberUpdateProposalRow>(
  'backend/database/ChamberUpdateProposalRow',
)({
  itemId: WorkItemId,
  authorId: Model.FieldOption(UserId),
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  change: jsonColumn(ChamberUpdate),
  before: nullableJsonColumn(ChamberUpdate),
}) {}

export const chamberUpdateProposals = Table.make(
  'chamber_update_proposals',
  ChamberUpdateProposalRow,
)

export const generalChambers = Table.make('general_chambers', GeneralChamberRow)

export const chamberOffices = Table.make('chamber_offices', ChamberOfficeRow)

export const chamberOfficePhones = Table.make('chamber_office_phones', ChamberOfficePhoneRow)

export const chamberOfficeEmails = Table.make('chamber_office_emails', ChamberOfficeEmailRow)

export const chamberWebsites = Table.make('chamber_websites', ChamberWebsiteRow)

export const examSessions = Table.make('exam_sessions', ExamSessionRow)

export const districtChambers = Table.make('district_chambers', DistrictChamberRow)

class SpecializationsRow extends Model.Class<SpecializationsRow>(
  'backend/database/SpecializationsRow',
)({
  id: Model.GeneratedByDb(SpecializationId),
  code: SpecializationCode,
  name: Schema.String,
  description: Model.FieldOption(Schema.String),
  generalChamberId: GeneralChamberId,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class QualificationKindsRow extends Model.Class<QualificationKindsRow>(
  'backend/database/QualificationKindsRow',
)({
  id: Model.GeneratedByDb(QualificationKindId),
  code: QualificationKindCode,
  name: Schema.String,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class QualificationScopesRow extends Model.Class<QualificationScopesRow>(
  'backend/database/QualificationScopesRow',
)({
  id: Model.GeneratedByDb(QualificationScopeId),
  code: QualificationScopeCode,
  name: Schema.String,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class QualificationPathsRow extends Model.Class<QualificationPathsRow>(
  'backend/database/QualificationPathsRow',
)({
  id: Model.GeneratedByDb(QualificationPathId),
  name: Schema.NonEmptyString,
  specializationId: SpecializationId,
  qualificationKindId: QualificationKindId,
  qualificationScopeId: QualificationScopeId,
  published: Schema.Boolean,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const specializations = Table.make('specializations', SpecializationsRow)

export const qualificationKinds = Table.make('qualification_kinds', QualificationKindsRow)

export const qualificationScopes = Table.make('qualification_scopes', QualificationScopesRow)

export const qualificationPaths = Table.make('qualification_paths', QualificationPathsRow)

class ProcessStageRow extends Model.Class<ProcessStageRow>('backend/database/ProcessStageRow')({
  id: Model.GeneratedByDb(ProcessStageId),
  generalChamberId: GeneralChamberId,
  code: ProcessStageCode,
  name: Schema.NonEmptyString,
  description: jsonColumn(RichContent),
  phase: ProcessStagePhase,
  sortOrder: Schema.Int,
  published: Schema.Boolean,
  sourceUrl: Schema.NonEmptyString,
  checkedAt: DateTimeUtc,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class ProcessStageDateRow extends Model.Class<ProcessStageDateRow>(
  'backend/database/ProcessStageDateRow',
)({
  id: Model.GeneratedByDb(ProcessStageDateId),
  stageId: ProcessStageId,
  examSessionId: ExamSessionId,
  districtChamberId: Model.FieldOption(DistrictChamberId),
  startsAt: DateTimeUtc,
  endsAt: Model.FieldOption(DateTimeUtc),
  isConfirmed: Schema.Boolean,
  changedAt: Model.FieldOption(DateTimeUtc),
  removedAt: Model.FieldOption(DateTimeUtc),
  sourceUrl: Schema.NonEmptyString,
  checkedAt: DateTimeUtc,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class ChecklistItemRow extends Model.Class<ChecklistItemRow>('backend/database/ChecklistItemRow')({
  id: Model.GeneratedByDb(ChecklistItemId),
  generalChamberId: GeneralChamberId,
  stageId: Model.FieldOption(ProcessStageId),
  text: Schema.NonEmptyString,
  sortOrder: Schema.Int,
  carriesOver: Schema.Boolean,
  published: Schema.Boolean,
  sourceUrl: Schema.NonEmptyString,
  checkedAt: DateTimeUtc,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

export const processStages = Table.make('process_stages', ProcessStageRow)

export const processStageDates = Table.make('process_stage_dates', ProcessStageDateRow)

export const checklistItems = Table.make('checklist_items', ChecklistItemRow)
