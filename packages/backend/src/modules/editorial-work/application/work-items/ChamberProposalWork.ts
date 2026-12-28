import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  type ChamberWorkTargetType,
  type WorkItemId,
  workKindChamberUpdateProposal,
  workStatusOpen,
} from '@inzpro/domain/modules/work-items/work-item'
import { Context, Effect, Layer, Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { WorkItemCommand } from '../../domain/WorkItemDecider.js'
import { WorkChangeRefused } from '../../domain/WorkItemErrors.js'
import { WorkItemEvent } from '../../domain/WorkItemEvent.js'
import { isActiveWork, workKinds } from '../../domain/WorkItemKinds.js'
import { WorkItemNotFound } from '../EditorialWorkApplicationErrors.js'
import { WorkItemRepository } from '../ports/WorkItemRepository.js'
import { WorkItems } from '../WorkItems.js'

type ProposedChamber = {
  readonly type: ChamberWorkTargetType
  readonly id: Uuid
  readonly name: string
}

type Settlement = Extract<WorkItemCommand, { readonly _tag: 'Settle' }>['status']

export class ChamberProposalWork extends Context.Service<
  ChamberProposalWork,
  {
    readonly open: (chamber: ProposedChamber) => Effect.Effect<WorkItemId, InfrastructureError>
    readonly settle: (
      actorId: UserId,
      itemId: WorkItemId,
      status: Settlement,
    ) => Effect.Effect<void, InfrastructureError | WorkItemNotFound | WorkChangeRefused>
  }
>()('backend/editorial-work/ChamberProposalWork') {
  static readonly layer = Layer.effect(
    ChamberProposalWork,
    Effect.gen(function* () {
      const workItemRepository = yield* WorkItemRepository
      const workItems = yield* WorkItems

      return ChamberProposalWork.of({
        open: Effect.fn('EditorialWork.ChamberProposalWork.open')(function* ({ type, id, name }) {
          const itemId = yield* workItemRepository.create({
            kind: workKindChamberUpdateProposal,
            title: Option.some(name),
            description: '',
            priority: workKinds.chamber_update_proposal.priority(),
            status: workStatusOpen,
            previousId: Option.none(),
            questionId: Option.none(),
          })

          yield* workItemRepository.save([
            WorkItemEvent.TargetAdded({ itemId, target: { type, targetId: id } }),
          ])

          return itemId
        }),
        settle: Effect.fn('EditorialWork.ChamberProposalWork.settle')(
          function* (actorId, itemId, status) {
            const item = yield* workItems.lock(itemId)

            if (item.kind !== workKindChamberUpdateProposal) {
              return yield* new WorkItemNotFound()
            }

            if (!isActiveWork(item.status)) {
              return yield* new WorkChangeRefused({ reason: 'item_closed' })
            }

            yield* workItems.apply(
              Option.some(actorId),
              item,
              WorkItemCommand.Settle({ status, reason: Option.none() }),
            )
          },
        ),
      })
    }),
  )
}
