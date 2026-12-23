import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { EditionComparisonService } from '~backend/modules/learning-content/application/EditionComparisonService.js'
import { ReferenceDocumentReader } from '~backend/modules/learning-content/application/ReferenceDocumentReader.js'
import { requireEdition } from '~backend/modules/learning-content/application/SourceEditionQuery.js'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { InvalidWorkChange } from '../domain/Errors.js'
import { sameFragmentVersions, type ReferenceCheck } from '../domain/ReferenceCheckModel.js'
import { ReferenceCheckReader } from './ReferenceCheckReader.js'

type EditionComparison = Effect.Success<ReturnType<typeof EditionComparisonService.Service.compare>>

export const canResolveReferenceCheck = Effect.fn('WorkItems.canResolveReferenceCheck')(function* (
  check: ReferenceCheck,
  comparison: EditionComparison,
) {
  const referenceCheckReader = yield* ReferenceCheckReader

  if (!(yield* referenceCheckReader.isQuestionRevisionCurrent(check))) {
    return false
  }

  if (!comparison.published) {
    return false
  }

  const cited = new Set(
    yield* referenceCheckReader.essentialAddresses(comparison.documentId, check.revisionId),
  )

  const current = comparison.fragments.filter(
    fragment =>
      Option.exists(fragment.beforeAddress, address => cited.has(address)) ||
      Option.exists(fragment.afterAddress, address => cited.has(address)),
  )

  return (
    current.length > 0 &&
    current.length === check.fragments.length &&
    current.every(fragment => check.fragments.some(saved => sameFragmentVersions(saved, fragment)))
  )
})

export const getReferenceCheck = Effect.fn('WorkItems.getReferenceCheck')(function* (
  actor: UserId,
  id: WorkItemId,
) {
  yield* StaffAccess.use(staffAccess => staffAccess.require(actor, workItemsHandlePermission))

  const referenceCheckReader = yield* ReferenceCheckReader
  const check = yield* referenceCheckReader.find(id)

  if (Option.isNone(check)) {
    return yield* new InvalidWorkChange()
  }

  const { fromEditionId, toEditionId, fragments } = check.value
  const referenceDocumentReader = yield* ReferenceDocumentReader

  const [before, after, beforeUnits, afterUnits, decisions, verification, canResolve] =
    yield* Effect.all(
      [
        requireEdition(fromEditionId),
        requireEdition(toEditionId),
        referenceDocumentReader.editionSectionsAt(
          fromEditionId,
          fragments.flatMap(fragment => Option.toArray(fragment.beforeAddress)),
        ),
        referenceDocumentReader.editionSectionsAt(
          toEditionId,
          fragments.flatMap(fragment => Option.toArray(fragment.afterAddress)),
        ),
        referenceCheckReader.decisions(check.value),
        referenceCheckReader.verification(id),
        EditionComparisonService.use(service => service.compare(check.value)).pipe(
          Effect.flatMap(comparison => canResolveReferenceCheck(check.value, comparison)),
        ),
      ],
      { concurrency: 'unbounded' },
    )

  const beforeByAddress = new Map(beforeUnits.map(unit => [unit.address, unit]))
  const afterByAddress = new Map(afterUnits.map(unit => [unit.address, unit]))

  return {
    beforeLabel: before.label,
    afterLabel: after.label,
    verification,
    canResolve,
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
