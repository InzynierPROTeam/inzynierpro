import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { workKindTask, workPriorityNormal } from '@inzpro/domain/modules/work-items/work-item'
import {
  type WorkItemId,
  workKindContentProposal,
  workStatusOpen,
} from '@inzpro/domain/modules/work-items/work-item'
import { Context, DateTime, Effect, Layer, Option } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { WorkItemCommand } from '../../domain/WorkItemDecider.js'
import type { WorkChangeRefused } from '../../domain/WorkItemErrors.js'
import { WorkItemEvent } from '../../domain/WorkItemEvent.js'
import { historyOf } from '../../domain/WorkItemHistory.js'
import { workKinds } from '../../domain/WorkItemKinds.js'
import type { WorkItemNotFound } from '../EditorialWorkApplicationErrors.js'
import { CandidateRepository } from '../ports/CandidateRepository.js'
import { WorkItemRepository } from '../ports/WorkItemRepository.js'
import { WorkItems } from '../WorkItems.js'

export type Proposal = { readonly name: string; readonly description: string | null } & (
  | { readonly pathIds: ReadonlyArray<QualificationPathId> }
  | { readonly categoryId: OralQuestionCategoryId }
)

type ProposedRevision = {
  readonly itemId: Option.Option<WorkItemId>
  readonly type: QuestionContentRevisionKind
  readonly questionId: Uuid
  readonly revisionId: Uuid
}

export class ProposalWork extends Context.Service<
  ProposalWork,
  {
    readonly category: (
      actorId: UserId,
      input: Proposal,
    ) => Effect.Effect<{ readonly workItemId: WorkItemId }, InfrastructureError>
    readonly attach: (
      actorId: UserId,
      proposed: ProposedRevision,
    ) => Effect.Effect<WorkItemId, InfrastructureError | WorkItemNotFound | WorkChangeRefused>
  }
>()('backend/editorial-work/ProposalWork') {
  static readonly layer = Layer.effect(
    ProposalWork,
    Effect.gen(function* () {
      const workItemRepository = yield* WorkItemRepository
      const candidateRepository = yield* CandidateRepository
      const workItems = yield* WorkItems

      const open = Effect.fnUntraced(function* ({ type, questionId }: ProposedRevision) {
        const itemId = yield* workItemRepository.create({
          kind: workKindContentProposal,
          title: Option.none(),
          description: '',
          priority: workKinds.content_proposal.priority(),
          status: workStatusOpen,
          previousId: Option.none(),
          questionId: Option.none(),
        })

        yield* workItemRepository.save([
          WorkItemEvent.TargetAdded({ itemId, target: { type, targetId: questionId } }),
        ])

        return itemId
      })

      return ProposalWork.of({
        category: Effect.fn('EditorialWork.ProposalWork.category')(function* (actorId, input) {
          const workItemId = yield* workItemRepository.create({
            kind: workKindTask,
            title: Option.some(input.name),
            description: input.description ?? '',
            priority: workPriorityNormal,
            status: workStatusOpen,
            previousId: Option.none(),
            questionId: Option.none(),
          })

          yield* workItemRepository.addHistoryEvents(
            Option.some(actorId),
            historyOf(
              WorkItemEvent.StatusChanged({
                itemId: workItemId,
                status: workStatusOpen,
                reason: Option.none(),
              }),
            ),
          )
          yield* candidateRepository.saveProposal(workItemId, {
            roots:
              'pathIds' in input
                ? [
                    {
                      id: workItemId,
                      name: input.name,
                      kind: 'topic',
                      documentId: null,
                      documentTitle: null,
                      pathIds: input.pathIds,
                    },
                  ]
                : [],
            children:
              'categoryId' in input
                ? [{ id: workItemId, categoryId: input.categoryId, name: input.name }]
                : [],
            mappings: null,
          })

          return { workItemId }
        }),
        attach: Effect.fn('EditorialWork.ProposalWork.attach')(function* (actorId, proposed) {
          const itemId = Option.isSome(proposed.itemId)
            ? proposed.itemId.value
            : yield* open(proposed)

          const item = yield* workItems.lock(itemId)
          const { type, questionId, revisionId } = proposed

          yield* workItems.apply(
            Option.some(actorId),
            item,
            WorkItemCommand.LinkFix({
              type,
              questionId,
              revisionId,
              at: yield* DateTime.now,
            }),
          )

          return itemId
        }),
      })
    }),
  )
}
