import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { QualificationKindId } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { QualificationScopeId } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import type { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Context, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  NewCatalogueEntry,
  NewCataloguePath,
  NewSpecialization,
} from '../../domain/PathCatalogueModel.js'

type Found = Effect.Effect<boolean, InfrastructureError>

type Created<Id> = Effect.Effect<Option.Option<Id>, InfrastructureError>

export class PathCatalogueRepository extends Context.Service<
  PathCatalogueRepository,
  {
    readonly editSpecialization: (
      id: SpecializationId,
      details: { readonly name: string; readonly description: Option.Option<string> },
    ) => Found
    readonly editKind: (id: QualificationKindId, name: string) => Found
    readonly editScope: (id: QualificationScopeId, name: string) => Found
    readonly hasParts: (path: NewCataloguePath) => Found
    readonly hasChamber: (id: GeneralChamberId) => Found
    readonly createSpecialization: (entry: NewSpecialization) => Created<SpecializationId>
    readonly createKind: (entry: NewCatalogueEntry) => Created<QualificationKindId>
    readonly createScope: (entry: NewCatalogueEntry) => Created<QualificationScopeId>
    readonly createPath: (path: NewCataloguePath) => Created<QualificationPathId>
    readonly setPublished: (id: QualificationPathId, published: boolean) => Found
  }
>()('backend/qualifications/PathCatalogueRepository') {}
