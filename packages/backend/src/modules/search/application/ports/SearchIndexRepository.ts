import type { Uuid } from '@inzpro/domain/common/id'
import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { entireIndex } from '../../domain/IndexTarget.js'
import type { IndexTarget } from '../../domain/IndexTarget.js'

export class SearchIndexRepository extends Context.Service<
  SearchIndexRepository,
  {
    readonly refresh: (
      input: { readonly target: IndexTarget; readonly id: Uuid } | typeof entireIndex,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/search/SearchIndexRepository') {}
