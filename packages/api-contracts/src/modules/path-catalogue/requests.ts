import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import {
  maxCatalogueDescriptionLength,
  maxCatalogueNameLength,
} from '@inzpro/domain/modules/qualification-paths/catalogue'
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

const name = Schema.NonEmptyString.check(
  Schema.isTrimmed(),
  Schema.isMaxLength(maxCatalogueNameLength),
)

export const SpecializationParams = Schema.Struct({ specializationId: SpecializationId })

export const KindParams = Schema.Struct({ kindId: QualificationKindId })

export const ScopeParams = Schema.Struct({ scopeId: QualificationScopeId })

export const CataloguePathParams = Schema.Struct({ pathId: QualificationPathId })

export const SpecializationPayload = Schema.Struct({
  name,
  description: Schema.NullOr(
    Schema.NonEmptyString.check(
      Schema.isTrimmed(),
      Schema.isMaxLength(maxCatalogueDescriptionLength),
    ),
  ),
})

export const CatalogueNamePayload = Schema.Struct({ name })

export const NewQualificationKindPayload = Schema.Struct({ code: QualificationKindCode, name })

export const NewQualificationScopePayload = Schema.Struct({ code: QualificationScopeCode, name })

export const NewSpecializationPayload = Schema.Struct({
  ...SpecializationPayload.fields,
  code: SpecializationCode,
  generalChamberId: GeneralChamberId,
})

export const CataloguePathPayload = Schema.Struct({
  name,
  specializationId: SpecializationId,
  qualificationKindId: QualificationKindId,
  qualificationScopeId: QualificationScopeId,
})

export const PathPublicationPayload = Schema.Struct({ published: Schema.Boolean })
