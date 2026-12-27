import { workKindChamberDataCheck } from '@inzpro/domain/modules/work-items/work-item'
import { workStatusDone, workStatusOpen } from '@inzpro/domain/modules/work-items/work-item'
import { Context, Effect, Layer, Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ChamberDataFinding } from '../../domain/ChamberDataCheck.js'
import * as ChamberDataCheckPolicy from '../../domain/ChamberDataCheckPolicy.js'
import { WorkItemCommand } from '../../domain/WorkItemDecider.js'
import { WorkItemEvent } from '../../domain/WorkItemEvent.js'
import { workKinds } from '../../domain/WorkItemKinds.js'
import { ChamberDataCheckRepository } from '../ports/ChamberDataCheckRepository.js'
import { WorkItemRepository } from '../ports/WorkItemRepository.js'
import { WorkItems } from '../WorkItems.js'

export class ChamberDataWork extends Context.Service<
  ChamberDataWork,
  {
    readonly reconcile: (
      findings: ReadonlyArray<ChamberDataFinding>,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/editorial-work/ChamberDataWork') {
  static readonly layer = Layer.effect(
    ChamberDataWork,
    Effect.gen(function* () {
      const chamberDataCheckRepository = yield* ChamberDataCheckRepository
      const workItemRepository = yield* WorkItemRepository
      const workItems = yield* WorkItems

      const open = Effect.fnUntraced(function* (finding: ChamberDataFinding) {
        const id = yield* workItemRepository.create({
          kind: workKindChamberDataCheck,
          title: Option.some(finding.chamberName),
          description: '',
          priority: workKinds.chamber_data_check.priority(),
          status: workStatusOpen,
          previousId: Option.none(),
          questionId: Option.none(),
        })

        yield* workItemRepository.save([
          WorkItemEvent.TargetAdded({
            itemId: id,
            target: { type: finding.chamberType, targetId: finding.chamberId },
          }),
        ])
        yield* chamberDataCheckRepository.add({
          itemId: id,
          reason: finding.reason,
          examSessionId: finding.examSessionId,
        })
      })

      return ChamberDataWork.of({
        reconcile: Effect.fn('EditorialWork.ChamberDataWork.reconcile')(
          function* (findings) {
            const current = yield* chamberDataCheckRepository.lockOpen

            const { toOpen, toClose } = ChamberDataCheckPolicy.reconcileChamberData(
              current,
              findings,
            )

            for (const finding of toOpen) {
              yield* open(finding)
            }

            for (const check of toClose) {
              const item = yield* workItems.lock(check.itemId)

              yield* workItems.apply(
                Option.none(),
                item,
                WorkItemCommand.Settle({ status: workStatusDone, reason: Option.none() }),
              )
            }
          },
          Effect.catchTags({
            WorkItemNotFound: cause =>
              Effect.fail(new InfrastructureError({ service: 'ChamberDataWork', cause })),
            WorkChangeRefused: cause =>
              Effect.fail(new InfrastructureError({ service: 'ChamberDataWork', cause })),
          }),
        ),
      })
    }),
  )
}
