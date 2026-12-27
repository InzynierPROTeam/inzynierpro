import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { AssignmentCount } from '@inzpro/domain/modules/qualification-paths/catalogue'
import { QualificationKindId } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { QualificationScopeId } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Schema } from 'effect'

const named = <const Id extends Schema.Top>(id: Id) =>
  Schema.Struct({ id, code: Schema.NonEmptyString, name: Schema.NonEmptyString })

export const PathCatalogue = Schema.Struct({
  chambers: Schema.Array(Schema.Struct({ id: GeneralChamberId, shortName: Schema.NonEmptyString })),
  specializations: Schema.Array(
    Schema.Struct({
      id: SpecializationId,
      code: Schema.NonEmptyString,
      name: Schema.NonEmptyString,
      description: Schema.NullOr(Schema.NonEmptyString),
      generalChamberId: GeneralChamberId,
    }),
  ),
  kinds: Schema.Array(named(QualificationKindId)),
  scopes: Schema.Array(named(QualificationScopeId)),
  paths: Schema.Array(
    Schema.Struct({
      id: QualificationPathId,
      name: Schema.NonEmptyString,
      specializationId: SpecializationId,
      qualificationKindId: QualificationKindId,
      qualificationScopeId: QualificationScopeId,
      published: Schema.Boolean,
      assignmentCount: AssignmentCount,
    }),
  ),
})

export type PathCatalogue = typeof PathCatalogue.Type

export const CreatedPath = Schema.Struct({ id: QualificationPathId })

export const CreatedSpecialization = Schema.Struct({ id: SpecializationId })

export const CreatedQualificationKind = Schema.Struct({ id: QualificationKindId })

export const CreatedQualificationScope = Schema.Struct({ id: QualificationScopeId })
