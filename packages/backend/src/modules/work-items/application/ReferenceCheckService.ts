import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  workEventStatus,
  workKindReferenceCheck,
  workStatusDone,
  workStatusDismissed,
  workStatusInProgress,
  workStatusOpen,
} from '@inzpro/domain/modules/work-items/work-item'
import { Context, Effect, Layer, Option } from 'effect'
import type {
  EditionPair,
  FragmentVersionPair,
} from '~backend/modules/learning-content/domain/EditionImpactModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { allFragmentsDecided } from '../domain/ReferenceCheckModel.js'
import { workKinds } from '../domain/WorkItemRules.js'
import { ReferenceCheckReader } from './ReferenceCheckReader.js'
import { ReferenceCheckRepository } from './ReferenceCheckRepository.js'
import { WorkRepository } from './WorkRepository.js'

export class ReferenceCheckService extends Context.Service<
  ReferenceCheckService,
  {
    readonly registerChecks: (
      actor: UserId,
      documentId: ReferenceDocumentId,
      pair: EditionPair,
      fragments: ReadonlyArray<FragmentVersionPair>,
      published: boolean,
    ) => Effect.Effect<void, InfrastructureError>
  }
>()('api/modules/work-items/ReferenceCheckService') {
  static readonly layer = Layer.effect(
    ReferenceCheckService,
    Effect.gen(function* () {
      const referenceCheckRepository = yield* ReferenceCheckRepository
      const referenceCheckReader = yield* ReferenceCheckReader
      const workRepository = yield* WorkRepository

      return ReferenceCheckService.of({
        registerChecks: Effect.fn('ReferenceCheckService.registerChecks')(
          function* (actor, documentId, pair, fragments, published) {
            const addresses = [
              ...new Set(
                fragments.flatMap(fragment => [
                  ...Option.toArray(fragment.beforeAddress),
                  ...Option.toArray(fragment.afterAddress),
                ]),
              ),
            ]

            const affected = yield* referenceCheckReader.affected(documentId, addresses)

            const active = yield* referenceCheckRepository.lockActive(pair, [
              workStatusOpen,
              workStatusInProgress,
            ])

            const affectedRevisions = new Set(affected.map(row => row.revisionId))

            for (const item of active) {
              const work = yield* workRepository.lock(item.itemId)

              const hasFix = Option.exists(work, record =>
                Option.isSome(record.resolvingRevisionId),
              )

              const current = yield* referenceCheckReader.isQuestionRevisionCurrent(item)

              if (!hasFix && (!current || (published && !affectedRevisions.has(item.revisionId)))) {
                yield* workRepository.transition(item.itemId, workStatusDismissed)
                yield* workRepository.record(Option.some(actor), item.itemId, {
                  kind: workEventStatus,
                  value: workStatusDismissed,
                })
              }
            }

            const decisions = yield* referenceCheckReader.decisions(pair)

            for (const [, references] of Map.groupBy(affected, row => row.revisionId)) {
              const first = references[0]!

              const referenced = new Set(references.map(reference => reference.address))

              const impacted = fragments.filter(
                fragment =>
                  Option.exists(fragment.beforeAddress, address => referenced.has(address)) ||
                  Option.exists(fragment.afterAddress, address => referenced.has(address)),
              )

              const current = active.find(
                item =>
                  item.questionKind === first.questionKind && item.revisionId === first.revisionId,
              )

              if (current) {
                yield* referenceCheckRepository.updateFragments({ ...current, fragments: impacted })

                if (published && allFragmentsDecided(impacted, decisions)) {
                  yield* workRepository.transition(current.itemId, workStatusDone)
                  yield* workRepository.record(Option.some(actor), current.itemId, {
                    kind: workEventStatus,
                    value: workStatusDone,
                  })
                }

                continue
              }

              if (yield* referenceCheckReader.exists({ ...pair, ...first })) {
                continue
              }

              const resolved = published && allFragmentsDecided(impacted, decisions)
              const status = resolved ? workStatusDone : workStatusOpen

              const itemId = yield* workRepository.createReview({
                kind: workKindReferenceCheck,
                priority: workKinds[workKindReferenceCheck].priority(),
                status,
              })

              yield* workRepository.addReviewTarget(itemId, first.questionKind, first.questionId)
              yield* referenceCheckRepository.add({
                ...pair,
                itemId,
                questionKind: first.questionKind,
                questionId: first.questionId,
                revisionId: first.revisionId,
                fragments: impacted,
              })

              if (resolved) {
                yield* workRepository.record(Option.some(actor), itemId, {
                  kind: workEventStatus,
                  value: status,
                })
              }
            }
          },
        ),
      })
    }),
  )
}
