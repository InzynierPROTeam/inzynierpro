import type { QualificationKindId } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { QualificationScopeId } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import type { SpecializationId } from '@inzpro/domain/modules/qualification-paths/specialization'
import { Context, type Effect, type Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { NewCataloguePath } from '../../domain/PathCatalogueModel.js'

type Found = Effect.Effect<boolean, InfrastructureError>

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
    readonly createPath: (
      path: NewCataloguePath,
    ) => Effect.Effect<Option.Option<QualificationPathId>, InfrastructureError>
    readonly setPublished: (id: QualificationPathId, published: boolean) => Found
  }
>()('backend/qualifications/PathCatalogueRepository') {}
