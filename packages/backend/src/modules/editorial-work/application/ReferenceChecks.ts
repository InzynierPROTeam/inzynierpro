import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  type WorkItemId,
  type WorkStatus,
  workKindReferenceCheck,
  workStatusDismissed,
  workStatusDone,
  workStatusInProgress,
  workStatusOpen,
} from '@inzpro/domain/modules/work-items/work-item'
import { Array as Arr, Context, Effect, Layer, Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  AffectedQuestion,
  CheckedEditions,
  FragmentAddresses,
  ReferenceCheck,
} from '../domain/ReferenceCheck.js'
import * as ReferenceCheckPolicy from '../domain/ReferenceCheckPolicy.js'
import { WorkItemCommand } from '../domain/WorkItemDecider.js'
import type { WorkChangeRefused } from '../domain/WorkItemErrors.js'
import { WorkItemEvent } from '../domain/WorkItemEvent.js'
import { workKinds } from '../domain/WorkItemKinds.js'
import type { WorkItemNotFound } from './EditorialWorkApplicationErrors.js'
import { ReferenceCheckReader } from './ports/ReferenceCheckReader.js'
import { ReferenceCheckRepository } from './ports/ReferenceCheckRepository.js'
import { WorkItemRepository } from './ports/WorkItemRepository.js'
import { WorkItems } from './WorkItems.js'

type Registration = {
  readonly actorId: UserId
  readonly documentId: ReferenceDocumentId
  readonly editions: CheckedEditions
  readonly fragments: ReadonlyArray<FragmentAddresses>
  readonly isPublished: boolean
}

const activeStatuses: ReadonlyArray<WorkStatus> = [workStatusOpen, workStatusInProgress]

export class ReferenceChecks extends Context.Service<
  ReferenceChecks,
  {
    readonly register: (registration: Registration) => Effect.Effect<void, InfrastructureError>
    readonly discardForEdition: (
      actorId: UserId,
      editionId: DocumentEditionId,
    ) => Effect.Effect<void, InfrastructureError>
    readonly lockActive: (
      editions: CheckedEditions,
    ) => Effect.Effect<ReadonlyArray<ReferenceCheck>, InfrastructureError>
    readonly addDecision: (
      check: ReferenceCheck,
      fragment: FragmentAddresses,
      authorId: UserId,
      reasoning: typeof VerificationReasoning.Type,
    ) => Effect.Effect<void, InfrastructureError>
    readonly addVerification: (
      id: WorkItemId,
      authorId: UserId,
      reasoning: typeof VerificationReasoning.Type,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('backend/editorial-work/ReferenceChecks') {
  static readonly layer = Layer.effect(
    ReferenceChecks,
    Effect.gen(function* () {
      const referenceCheckReader = yield* ReferenceCheckReader
      const referenceCheckRepository = yield* ReferenceCheckRepository
      const workItemRepository = yield* WorkItemRepository
      const workItems = yield* WorkItems

      const settle = Effect.fnUntraced(function* (
        actorId: UserId,
        id: WorkItemId,
        status: typeof workStatusDone | typeof workStatusDismissed,
        reason: Option.Option<string> = Option.none(),
      ) {
        const item = yield* workItems.lock(id)

        yield* workItems.apply(
          Option.some(actorId),
          item,
          WorkItemCommand.Settle({ status, reason }),
        )
      })

      const open = Effect.fnUntraced(function* (
        check: CheckedEditions & AffectedQuestion,
        fragments: ReadonlyArray<FragmentAddresses>,
      ) {
        const id = yield* workItemRepository.create({
          kind: workKindReferenceCheck,
          title: Option.none(),
          description: '',
          priority: workKinds.reference_check.priority(),
          status: workStatusOpen,
          previousId: Option.none(),
          questionId: Option.none(),
        })

        yield* workItemRepository.save([
          WorkItemEvent.TargetAdded({
            itemId: id,
            target: { type: check.questionKind, targetId: check.questionId },
          }),
        ])
        yield* referenceCheckRepository.add({ ...check, itemId: id, fragments })

        return id
      })

      const register = Effect.fnUntraced(function* ({
        actorId,
        documentId,
        editions,
        fragments,
        isPublished,
      }: Registration) {
        const affected = yield* referenceCheckReader.affected(
          documentId,
          ReferenceCheckPolicy.addressesOf(fragments),
        )

        const active = yield* referenceCheckRepository.lockActive(editions, activeStatuses)
        const affectedRevisions = new Set(affected.map(reference => reference.revisionId))

        for (const check of active) {
          const item = yield* workItems.lock(check.itemId)
          const isCurrent = yield* referenceCheckReader.isRevisionCurrent(check)

          const outdated = ReferenceCheckPolicy.isOutdatedCheck({
            hasPublishedOwnFix: item.hasPublishedOwnFix,
            isCurrent,
            isPublished,
            isAffected: affectedRevisions.has(check.revisionId),
          })

          if (outdated) {
            yield* settle(actorId, check.itemId, workStatusDismissed)
          }
        }

        const decisions = yield* referenceCheckReader.decisions(editions)

        for (const references of Object.values(
          Arr.groupBy(affected, reference => reference.revisionId),
        )) {
          const { questionKind, questionId, revisionId } = references[0]
          const question = { questionKind, questionId, revisionId }

          const impacted = ReferenceCheckPolicy.citedFragments(
            fragments,
            references.map(reference => reference.address),
          )

          const isDecided =
            isPublished && ReferenceCheckPolicy.allFragmentsDecided(impacted, decisions)

          const reason = Option.some(ReferenceCheckPolicy.reasoningOf(impacted, decisions))

          const existing = Arr.findFirst(
            active,
            check => check.questionKind === questionKind && check.revisionId === revisionId,
          )

          if (Option.isSome(existing)) {
            yield* referenceCheckRepository.updateFragments({
              ...existing.value,
              fragments: impacted,
            })

            if (isDecided) {
              yield* settle(actorId, existing.value.itemId, workStatusDone, reason)
            }

            continue
          }

          if (yield* referenceCheckReader.exists({ ...editions, ...question })) {
            continue
          }

          const id = yield* open({ ...editions, ...question }, impacted)

          if (isDecided) {
            yield* settle(actorId, id, workStatusDone, reason)
          }
        }
      })

      const discardForEdition = Effect.fnUntraced(function* (
        actorId: UserId,
        editionId: DocumentEditionId,
      ) {
        const active = yield* referenceCheckRepository.lockActiveOfEdition(
          editionId,
          activeStatuses,
        )

        for (const check of active) {
          yield* settle(actorId, check.itemId, workStatusDismissed)
        }

        yield* referenceCheckRepository.removeOfEdition(editionId)
      })

      const unexpectedRefusals = {
        WorkItemNotFound: (cause: WorkItemNotFound) =>
          Effect.fail(new InfrastructureError({ service: 'ReferenceChecks', cause })),
        WorkChangeRefused: (cause: WorkChangeRefused) =>
          Effect.fail(new InfrastructureError({ service: 'ReferenceChecks', cause })),
      }

      return ReferenceChecks.of({
        register: Effect.fn('EditorialWork.ReferenceChecks.register')(
          register,
          Effect.catchTags(unexpectedRefusals),
        ),
        discardForEdition: Effect.fn('EditorialWork.ReferenceChecks.discardForEdition')(
          discardForEdition,
          Effect.catchTags(unexpectedRefusals),
        ),
        lockActive: Effect.fn('EditorialWork.ReferenceChecks.lockActive')(editions =>
          referenceCheckRepository.lockActive(editions, activeStatuses),
        ),
        addDecision: Effect.fn('EditorialWork.ReferenceChecks.addDecision')(
          (check, fragment, authorId, reasoning) =>
            referenceCheckRepository.addDecision(check, fragment, authorId, reasoning),
        ),
        addVerification: Effect.fn('EditorialWork.ReferenceChecks.addVerification')(
          (id, authorId, reasoning) =>
            referenceCheckRepository.addVerification(id, authorId, reasoning),
        ),
      })
    }),
  )
}
