import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import { decideNoReferenceImpactOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { type WorkItemId, workStatusDone } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import {
  allFragmentsDecided,
  type FragmentAddresses,
  isActiveWork,
  ReferenceCheckRecords,
  ReferenceChecks,
  sameFragmentVersions,
  WorkChangeRefused,
  WorkItemCommand,
  WorkItemNotFound,
  WorkItems,
} from '~backend/modules/editorial-work/public.js'
import { EditionComparisons } from '~backend/modules/sources/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { canResolveReferenceCheck } from './ReferenceCheckResolution.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
  readonly fragment: FragmentAddresses
  readonly reasoning: typeof VerificationReasoning.Type
}

export const execute = Effect.fn('SourceEditorial.DecideNoReferenceImpactCommand.execute')(
  function* ({ actorId, itemId, fragment, reasoning }: Input) {
    const transaction = yield* Transaction
    const staffChanges = yield* StaffChanges
    const referenceCheckRecords = yield* ReferenceCheckRecords
    const referenceChecks = yield* ReferenceChecks
    const workItems = yield* WorkItems
    const editionComparisons = yield* EditionComparisons

    const decide = Effect.gen(function* () {
      const found = yield* referenceCheckRecords.find(itemId)

      if (
        Option.isNone(found) ||
        !found.value.fragments.some(unit => sameFragmentVersions(unit, fragment))
      ) {
        return yield* new WorkItemNotFound()
      }

      const check = found.value
      const comparison = yield* editionComparisons.compare(check)

      if (!(yield* canResolveReferenceCheck(check, comparison))) {
        return yield* new WorkChangeRefused({ reason: 'reference_unresolvable' })
      }

      const active = yield* referenceChecks.lockActive(check)

      if (!active.some(other => other.itemId === itemId)) {
        return yield* new WorkChangeRefused({ reason: 'item_closed' })
      }

      const previous = yield* referenceCheckRecords.decisions(check)

      if (previous.some(decision => sameFragmentVersions(decision, fragment))) {
        return yield* new WorkChangeRefused({ reason: 'fragment_already_decided' })
      }

      yield* referenceChecks.addDecision(check, fragment, actorId, reasoning)

      const decisions = yield* referenceCheckRecords.decisions(check)

      for (const other of active) {
        if (!allFragmentsDecided(other.fragments, decisions)) {
          continue
        }

        const item = yield* workItems.lock(other.itemId)

        if (
          item.hasPublishedFix ||
          !isActiveWork(item.status) ||
          (other.itemId !== itemId && !(yield* canResolveReferenceCheck(other, comparison)))
        ) {
          continue
        }

        yield* workItems.apply(
          Option.some(actorId),
          item,
          WorkItemCommand.Settle({ status: workStatusDone, reason: Option.some(reasoning) }),
        )
      }
    })

    yield* transaction.run(
      staffChanges.perform(actorId, workItemsHandlePermission, decide, () => ({
        operation: decideNoReferenceImpactOperation,
        resourceId: itemId,
      })),
    )
  },
)
