import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import {
  ReferenceCheckRecords,
  sameFragmentVersions,
  WorkItemNotFound,
} from '~backend/modules/editorial-work/public.js'
import { EditionComparisons, ReferenceDocuments } from '~backend/modules/sources/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { canResolveReferenceCheck } from './ReferenceCheckResolution.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
}

export const execute = Effect.fn('SourceEditorial.GetReferenceCheckQuery.execute')(function* ({
  actorId,
  itemId,
}: Input) {
  const staffAccess = yield* StaffAccess
  const referenceCheckRecords = yield* ReferenceCheckRecords
  const referenceDocuments = yield* ReferenceDocuments
  const editionComparisons = yield* EditionComparisons

  yield* staffAccess.require(actorId, workItemsHandlePermission)

  const found = yield* referenceCheckRecords.find(itemId)

  if (Option.isNone(found)) {
    return yield* new WorkItemNotFound()
  }

  const check = found.value
  const { fromEditionId, toEditionId, fragments } = check

  const [before, after, beforeUnits, afterUnits, decisions, verification, comparison] =
    yield* Effect.all(
      [
        referenceDocuments.requireEdition(fromEditionId),
        referenceDocuments.requireEdition(toEditionId),
        referenceDocuments.sectionsAt(
          fromEditionId,
          fragments.flatMap(fragment => Option.toArray(fragment.beforeAddress)),
        ),
        referenceDocuments.sectionsAt(
          toEditionId,
          fragments.flatMap(fragment => Option.toArray(fragment.afterAddress)),
        ),
        referenceCheckRecords.decisions(check),
        referenceCheckRecords.verification(itemId),
        editionComparisons.compare(check),
      ],
      { concurrency: 'unbounded' },
    )

  const beforeByAddress = new Map(beforeUnits.map(unit => [unit.address, unit]))
  const afterByAddress = new Map(afterUnits.map(unit => [unit.address, unit]))

  return {
    beforeLabel: before.label,
    afterLabel: after.label,
    verification,
    canResolve: yield* canResolveReferenceCheck(check, comparison),
    fragments: fragments.map(fragment => ({
      ...fragment,
      before: Option.flatMap(fragment.beforeAddress, address =>
        Option.fromUndefinedOr(beforeByAddress.get(address)),
      ),
      after: Option.flatMap(fragment.afterAddress, address =>
        Option.fromUndefinedOr(afterByAddress.get(address)),
      ),
      decision: Option.fromUndefinedOr(
        decisions.find(decision => sameFragmentVersions(decision, fragment)),
      ),
    })),
  }
})
