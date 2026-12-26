import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Array as Arr, Effect } from 'effect'
import { EditorialQuestions } from '~backend/modules/learning-content/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { mapOffsetPage } from '~backend/runtime/database/OffsetPagination.js'

import { type TargetFilter, WorkItemReader } from '../ports/WorkItemReader.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
  readonly filter: TargetFilter
}

export const execute = Effect.fn('EditorialWork.ListWorkTargetsQuery.execute')(function* ({
  actorId,
  itemId,
  filter,
}: Input) {
  const staffAccess = yield* StaffAccess
  const workItemReader = yield* WorkItemReader
  const editorialQuestions = yield* EditorialQuestions

  yield* staffAccess.require(actorId, workItemsHandlePermission)

  const targets = yield* workItemReader.targets(itemId, filter)

  const previews = yield* editorialQuestions.previews(
    [],
    targets.data.map(target => target.targetId),
  )

  return mapOffsetPage(targets, target => ({
    ...target,
    preview: Arr.findFirst(
      previews,
      preview => preview.current && preview.questionId === target.targetId,
    ),
  }))
})
