import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { PathCatalogue } from '../../domain/PathCatalogueModel.js'

export class PathCatalogueReader extends Context.Service<
  PathCatalogueReader,
  { readonly catalogue: Effect.Effect<PathCatalogue, InfrastructureError> }
>()('backend/qualifications/PathCatalogueReader') {}
