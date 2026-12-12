import type { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type {
  WorkItemId,
  WorkKind,
  WorkPriority,
  WorkStatus,
} from '@inzpro/domain/modules/work-items/work-item'
import { Context, type Effect, type Option } from 'effect'
import type { QuestionContentRevision } from '~api/modules/learning-content/domain/question-content-revision.model.js'
import type { SubmissionsWriteError } from '~api/modules/submissions/application/errors.js'
import type { SubmissionReference } from '~api/modules/submissions/domain/submission.model.js'

type Result<A> = Effect.Effect<A, SubmissionsWriteError>

type Target = { type: QuestionContentRevision['kind']; id: Uuid }

type Prior = { id: WorkItemId; status: WorkStatus }

type Intake = { kind: WorkKind; priority: WorkPriority }

export class IntakeRepository extends Context.Service<
  IntakeRepository,
  {
    identity: (revision: QuestionContentRevision) => Result<Target>
    lockIdentity: (target: Target) => Result<void>
    latest: (target: Target) => Result<Option.Option<Prior>>
    create: (input: Intake, previous: Option.Option<WorkItemId>) => Result<WorkItemId>
    target: (item: WorkItemId, target: Target) => Result<void>
    attach: (
      item: WorkItemId,
      source: SubmissionReference,
      author: UserId,
      path: Option.Option<QualificationPathId>,
    ) => Result<void>
  }
>()('api/modules/work-items/IntakeRepository') {}
