import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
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
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import * as Table from '~backend/database/Table.js'

class SpecializationsRow extends Model.Class<SpecializationsRow>('api/database/SpecializationsRow')(
  {
    id: Model.GeneratedByDb(SpecializationId),
    code: SpecializationCode,
    name: Schema.String,
    description: Model.FieldOption(Schema.String),
    generalChamberId: GeneralChamberId,
    createdAt: Model.GeneratedByDb(DateTimeUtc),
    updatedAt: Model.GeneratedByDb(DateTimeUtc),
  },
) {}

class QualificationKindsRow extends Model.Class<QualificationKindsRow>(
  'api/database/QualificationKindsRow',
)({
  id: Model.GeneratedByDb(QualificationKindId),
  code: QualificationKindCode,
  name: Schema.String,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class QualificationScopesRow extends Model.Class<QualificationScopesRow>(
  'api/database/QualificationScopesRow',
)({
  id: Model.GeneratedByDb(QualificationScopeId),
  code: QualificationScopeCode,
  name: Schema.String,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class QualificationPathsRow extends Model.Class<QualificationPathsRow>(
  'api/database/QualificationPathsRow',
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
