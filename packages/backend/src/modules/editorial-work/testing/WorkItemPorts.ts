import { PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer, Option, Ref } from 'effect'
import { StaffAccess, StaffChanges, StaffPermissionMissing } from '~backend/modules/staff/public.js'
import type { Journal } from '~backend/testing/Journal.js'

import { type NewWorkItem, WorkItemRepository } from '../application/ports/WorkItemRepository.js'
import { WorkItems } from '../application/work-items/WorkItems.js'
import type { WorkItem } from '../domain/WorkItem.js'
import type { WorkItemEvent } from '../domain/WorkItemEvent.js'
import { idOf, itemIdOf } from './WorkItemSamples.js'

export const editor = UserId.make(idOf(1))
export const outsider = UserId.make(idOf(2))

export const createdId = itemIdOf(99)

export const pageOf = <A = never>(data: ReadonlyArray<A> = []) => ({
  data,
  meta: { total: data.length, page: PageNumber.make(1), limit: PageLimit.make(10), offset: 0 },
})

export const staffAccess = Layer.mock(StaffAccess)({
  require: (userId, permission) =>
    userId === editor ? Effect.void : Effect.fail(new StaffPermissionMissing({ permission })),
  accessOf: userId =>
    Effect.succeed({
      role: 'staff',
      permissions: userId === editor ? [workItemsHandlePermission] : [],
    }),
})

export const staffChanges = (journal: Journal) =>
  Layer.mock(StaffChanges)({
    perform: (_actorId, permission, operation, changeOf) =>
      journal.note(`check ${permission}`).pipe(
        Effect.andThen(operation),
        Effect.tap(result => {
          const change = changeOf(result)

          return journal.note(
            `activity ${change.operation} ${'resourceId' in change ? change.resourceId : ''}`,
          )
        }),
      ),
  })

export const makeStoredItems = (journal: Journal, items: ReadonlyArray<WorkItem> = []) => {
  const saved = Ref.makeUnsafe<ReadonlyArray<WorkItemEvent>>([])
  const created = Ref.makeUnsafe<ReadonlyArray<NewWorkItem>>([])
  const find = (id: WorkItem['id']) => Option.fromUndefinedOr(items.find(item => item.id === id))

  const methods = {
    lockTargetsOf: () => journal.note('lock targets'),
    lock: (id: WorkItem['id']) => journal.note('lock item').pipe(Effect.as(find(id))),
    create: (item: NewWorkItem) =>
      Ref.update(created, seen => [...seen, item]).pipe(Effect.as(createdId)),
    save: (events: ReadonlyArray<WorkItemEvent>) => Ref.update(saved, seen => [...seen, ...events]),
    addHistoryEvents: (
      actorId: Option.Option<UserId>,
      entries: ReadonlyArray<{ readonly kind: string }>,
    ) =>
      entries.length === 0
        ? Effect.void
        : journal.note(
            `history ${entries.map(entry => entry.kind).join()} by ${Option.getOrElse(actorId, () => 'system')}`,
          ),
  }

  return {
    saved: Ref.get(saved),
    created: Ref.get(created),
    methods,
    repository: Layer.mock(WorkItemRepository)(methods),
  }
}

export const workItemsOver = (repository: Layer.Layer<WorkItemRepository>) =>
  WorkItems.layer.pipe(Layer.provideMerge(repository), Layer.provideMerge(staffAccess))
