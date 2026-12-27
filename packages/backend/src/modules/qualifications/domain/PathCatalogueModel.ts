import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { AssignmentCount } from '@inzpro/domain/modules/qualification-paths/catalogue'
import type { QualificationKindId } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { QualificationScopeId } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import type { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import type { Option } from 'effect'

type Named<Id> = { readonly id: Id; readonly code: string; readonly name: string }

export type CatalogueSpecialization = Named<SpecializationId> & {
  readonly description: Option.Option<string>
  readonly generalChamberId: GeneralChamberId
}

export type NewCatalogueEntry = { readonly code: string; readonly name: string }

export type NewSpecialization = NewCatalogueEntry & {
  readonly description: Option.Option<string>
  readonly generalChamberId: GeneralChamberId
}

export type NewCataloguePath = {
  readonly name: string
  readonly specializationId: SpecializationId
  readonly qualificationKindId: QualificationKindId
  readonly qualificationScopeId: QualificationScopeId
}

export type CataloguePath = NewCataloguePath & {
  readonly id: QualificationPathId
  readonly published: boolean
  readonly assignmentCount: AssignmentCount
}

export type PathCatalogue = {
  readonly specializations: ReadonlyArray<CatalogueSpecialization>
  readonly kinds: ReadonlyArray<Named<QualificationKindId>>
  readonly scopes: ReadonlyArray<Named<QualificationScopeId>>
  readonly paths: ReadonlyArray<CataloguePath>
}
