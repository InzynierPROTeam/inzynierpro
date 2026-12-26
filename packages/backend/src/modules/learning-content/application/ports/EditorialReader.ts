import type { Uuid } from '@inzpro/domain/common/id'
import type { OffsetPage } from '@inzpro/domain/common/pagination'
import { Context, type Effect } from 'effect'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  EditorialPreview,
  EditorialQuestion,
  EditorialSearch,
} from '../../domain/EditorialQuestion.js'

export class EditorialReader extends Context.Service<
  EditorialReader,
  {
    search: (
      filter: EditorialSearch & OffsetPageRequest<never>,
    ) => Effect.Effect<OffsetPage<EditorialQuestion>, InfrastructureError>
    previews: (
      ids: ReadonlyArray<Uuid>,
      targets: ReadonlyArray<Uuid>,
    ) => Effect.Effect<ReadonlyArray<EditorialPreview>, InfrastructureError>
  }
>()('backend/learning-content/EditorialReader') {}
