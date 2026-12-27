import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ManagedOralCategory } from '../../domain/ManagedOralCategory.js'

export class OralCategoryReader extends Context.Service<
  OralCategoryReader,
  { readonly categories: Effect.Effect<ReadonlyArray<ManagedOralCategory>, InfrastructureError> }
>()('backend/learning-content/OralCategoryReader') {}
