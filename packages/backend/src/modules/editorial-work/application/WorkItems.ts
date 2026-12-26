import type { Uuid } from '@inzpro/domain/common/id'
import { hasPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Context, DateTime, Effect, Layer, Option } from 'effect'
import { StaffAccess } from '~backend/modules/staff/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { WorkItem } from '../domain/WorkItem.js'
import * as WorkItemDecider from '../domain/WorkItemDecider.js'
import { WorkItemCommand } from '../domain/WorkItemDecider.js'
import type { WorkChangeRefused } from '../domain/WorkItemErrors.js'
import { historyOf } from '../domain/WorkItemHistory.js'
import { isActiveWork } from '../domain/WorkItemKinds.js'
import { WorkItemNotFound } from './EditorialWorkApplicationErrors.js'
import { WorkItemRepository } from './ports/WorkItemRepository.js'

export class WorkItems extends Context.Service<
  WorkItems,
  {
    readonly lock: (
      id: WorkItemId,
    ) => Effect.Effect<WorkItem, InfrastructureError | WorkItemNotFound>
    readonly apply: <Tag extends WorkItemCommand['_tag']>(
      actorId: Option.Option<UserId>,
      item: WorkItem,
      command: Extract<WorkItemCommand, { readonly _tag: Tag }>,
    ) => Effect.Effect<WorkItem, InfrastructureError | WorkChangeRefused>
    readonly publishFix: (
      actorId: UserId,
      revisionId: Uuid,
    ) => Effect.Effect<Option.Option<WorkItemId>, InfrastructureError>
  }
>()('backend/editorial-work/WorkItems') {
  static readonly layer = Layer.effect(
    WorkItems,
    Effect.gen(function* () {
      const workItemRepository = yield* WorkItemRepository
      const staffAccess = yield* StaffAccess

      const lock = Effect.fn('EditorialWork.WorkItems.lock')(function* (id: WorkItemId) {
        yield* workItemRepository.lockTargetsOf(id)
        const item = yield* workItemRepository.lock(id)

        if (Option.isNone(item)) {
          return yield* new WorkItemNotFound()
        }

        return item.value
      })

      const apply = Effect.fn('EditorialWork.WorkItems.apply')(function* <
        Tag extends WorkItemCommand['_tag'],
      >(
        actorId: Option.Option<UserId>,
        item: WorkItem,
        command: Extract<WorkItemCommand, { readonly _tag: Tag }>,
      ) {
        const events = yield* WorkItemDecider.decide(item, command)

        yield* workItemRepository.save(events)
        yield* workItemRepository.addHistoryEvents(actorId, events.flatMap(historyOf))

        return events.reduce(WorkItemDecider.evolve, item)
      })

      return WorkItems.of({
        lock,
        apply,
        publishFix: Effect.fn('EditorialWork.WorkItems.publishFix')(
          function* (actorId, revisionId) {
            const id = yield* workItemRepository.findLatestFix(revisionId)

            if (Option.isNone(id)) {
              return Option.none()
            }

            const item = yield* lock(id.value)

            if (!isActiveWork(item.status)) {
              return Option.none()
            }

            const at = yield* DateTime.now

            yield* apply(Option.some(actorId), item, WorkItemCommand.PublishFix({ revisionId, at }))

            const access = yield* staffAccess.accessOf(actorId)

            return hasPermission(access, workItemsHandlePermission) ? id : Option.none()
          },
          Effect.catchTags({
            WorkItemNotFound: cause =>
              Effect.fail(new InfrastructureError({ service: 'WorkItems', cause })),
            WorkChangeRefused: cause =>
              Effect.fail(new InfrastructureError({ service: 'WorkItems', cause })),
          }),
        ),
      })
    }),
  )
}
