import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import {
  EditorialQuestions,
  type EditorialSearch,
} from '~backend/modules/learning-content/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'

type Input = {
  readonly actorId: UserId
  readonly filter: EditorialSearch & OffsetPageRequest<never>
}

export const execute = Effect.fn('EditorialWork.SearchCatalogueQuery.execute')(function* ({
  actorId,
  filter,
}: Input) {
  const staffAccess = yield* StaffAccess
  const editorialQuestions = yield* EditorialQuestions

  yield* staffAccess.require(actorId, workItemsHandlePermission)

  return yield* editorialQuestions.search(filter)
})
