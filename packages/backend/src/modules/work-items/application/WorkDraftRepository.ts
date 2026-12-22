import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Context, type Effect, type Option } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { RecallSource } from '../domain/WorkDraftModel.js'

type Write<A = void> = Effect.Effect<A, InfrastructureError>

type DraftEvent = { value: QuestionContentRevisionKind; relatedId: Uuid } & (
  | ({ kind: 'developed' } & Pick<RecallSource, 'sourceId' | 'position'>)
  | { kind: 'fix' }
)

export class WorkDraftRepository extends Context.Service<
  WorkDraftRepository,
  {
    lockCandidate: (source: RecallSource) => Write<boolean>
    lockIssueTarget: (
      itemId: WorkItemId,
      type: QuestionContentRevisionKind,
      targetId: Uuid,
    ) => Write<boolean>
    resolveDraft: (revisionId: Uuid) => Write<Option.Option<WorkItemId>>
    touch: (itemId: WorkItemId) => Write
    record: (actor: UserId, itemId: WorkItemId, event: DraftEvent) => Write
  }
>()('api/modules/work-items/WorkDraftRepository') {}
