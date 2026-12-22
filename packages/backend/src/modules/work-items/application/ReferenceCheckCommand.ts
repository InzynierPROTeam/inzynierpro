import {
  contentVerifyPermission,
  workItemsHandlePermission,
} from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import {
  confirmReferenceCheckOperation,
  decideNoReferenceImpactOperation,
} from '@inzpro/domain/modules/staff/staff-activity'
import {
  type WorkItemId,
  workEventStatus,
  workKindReferenceCheck,
  workStatusDone,
  workStatusInProgress,
  workStatusOpen,
} from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { EditionComparisonService } from '~backend/modules/learning-content/application/EditionComparisonService.js'
import type { FragmentVersionPair } from '~backend/modules/learning-content/domain/EditionImpactModel.js'
import { requirePermission } from '~backend/modules/staff/application/StaffAccessPolicy.js'
import { StaffAccountService } from '~backend/modules/staff/application/StaffAccountService.js'
import { StaffActivityService } from '~backend/modules/staff/application/StaffActivityService.js'

import { InvalidWorkChange } from '../domain/Errors.js'
import { allFragmentsDecided, sameFragmentVersions } from '../domain/ReferenceCheckModel.js'
import { isActiveWork } from '../domain/WorkItemRules.js'
import { canResolveReferenceCheck } from './ReferenceCheckQuery.js'
import { ReferenceCheckReader } from './ReferenceCheckReader.js'
import { ReferenceCheckRepository } from './ReferenceCheckRepository.js'
import { WorkRepository } from './WorkRepository.js'

export const decideNoReferenceImpact = Effect.fn('WorkItems.decideNoReferenceImpact')(function* (
  actor: UserId,
  id: WorkItemId,
  fragment: FragmentVersionPair,
  reasoning: typeof VerificationReasoning.Type,
) {
  const transaction = yield* Transaction
  const staffAccountService = yield* StaffAccountService
  const referenceCheckReader = yield* ReferenceCheckReader
  const referenceCheckRepository = yield* ReferenceCheckRepository
  const workRepository = yield* WorkRepository

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* staffAccountService.lockManagement
      yield* requirePermission(actor, workItemsHandlePermission)

      const check = yield* referenceCheckReader.find(id)

      if (
        Option.isNone(check) ||
        !check.value.fragments.some(unit => sameFragmentVersions(unit, fragment))
      ) {
        return yield* new InvalidWorkChange()
      }

      const comparison = yield* EditionComparisonService.use(service =>
        service.compare(check.value),
      )

      if (!(yield* canResolveReferenceCheck(check.value, comparison))) {
        return yield* new InvalidWorkChange()
      }

      const active = yield* referenceCheckRepository.lockActive(check.value, [
        workStatusOpen,
        workStatusInProgress,
      ])

      if (!active.some(item => item.itemId === id)) {
        return yield* new InvalidWorkChange()
      }

      const previous = yield* referenceCheckReader.decisions(check.value)

      if (previous.some(decision => sameFragmentVersions(decision, fragment))) {
        return yield* new InvalidWorkChange()
      }

      yield* referenceCheckRepository.addDecision(check.value, fragment, actor, reasoning)

      const decisions = yield* referenceCheckReader.decisions(check.value)

      for (const item of active) {
        if (!allFragmentsDecided(item.fragments, decisions)) {
          continue
        }

        const work = yield* workRepository.lock(item.itemId)

        if (
          Option.exists(work, record => Option.isSome(record.resolvingRevisionId)) ||
          (item.itemId !== id && !(yield* canResolveReferenceCheck(item, comparison)))
        ) {
          continue
        }

        yield* workRepository.transition(item.itemId, workStatusDone)

        yield* workRepository.record(Option.some(actor), item.itemId, {
          kind: workEventStatus,
          value: workStatusDone,
        })
      }

      yield* StaffActivityService.use(service =>
        service.record({
          actorId: actor,
          operation: decideNoReferenceImpactOperation,
          resourceId: id,
        }),
      )

      return { id }
    }),
  )
})

export const confirmReferenceCheck = Effect.fn('WorkItems.confirmReferenceCheck')(function* (
  actor: UserId,
  id: WorkItemId,
  reasoning: typeof VerificationReasoning.Type,
) {
  const transaction = yield* Transaction
  const staffAccountService = yield* StaffAccountService
  const referenceCheckReader = yield* ReferenceCheckReader
  const referenceCheckRepository = yield* ReferenceCheckRepository
  const workRepository = yield* WorkRepository

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* staffAccountService.lockManagement
      yield* requirePermission(actor, workItemsHandlePermission)
      yield* requirePermission(actor, contentVerifyPermission)

      const item = yield* workRepository.lock(id)
      const check = yield* referenceCheckReader.find(id)

      if (
        Option.isNone(item) ||
        item.value.kind !== workKindReferenceCheck ||
        !isActiveWork(item.value.status) ||
        Option.isNone(check)
      ) {
        return yield* new InvalidWorkChange()
      }

      const comparison = yield* EditionComparisonService.use(service =>
        service.compare(check.value),
      )

      if (!(yield* canResolveReferenceCheck(check.value, comparison))) {
        return yield* new InvalidWorkChange()
      }

      yield* referenceCheckRepository.addVerification(id, actor, reasoning)
      yield* workRepository.transition(id, workStatusDone)
      yield* workRepository.record(Option.some(actor), id, {
        kind: workEventStatus,
        value: workStatusDone,
      })

      yield* StaffActivityService.use(service =>
        service.record({
          actorId: actor,
          operation: confirmReferenceCheckOperation,
          resourceId: id,
        }),
      )

      return { id }
    }),
  )
})
